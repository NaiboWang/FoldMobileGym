import { postPresentation } from '../utils/postPresentation';
import { useRedditSampleText } from '../hooks/useSampleText';
import { PostMoreMenu } from '../components/PostMoreMenu';
import React from 'react';
import '../reference.css';
import { useAppStrings } from '@/os/useAppStrings';
import { ClipboardService } from '@/os/ClipboardService';
import { RemotePostImage } from '../components/RemotePostImage';
import {
  IcClose,
  IcSearch,
  IcFilter,
  IcMoreVert,
  IcSend,
  IcReply,
  IcMedal,
  IcUpvote,
  IcDownvote,
  IcShare,
  IcBookmark,
  IcComment,
  IcLanguage,
  IcSettings,
  IcBell,
  IcCopy,
  IcExpandAll,
  IcUserBlock,
  IcFlag,
  IcDelete,
  IcEdit,
} from '../res/icons';
import { useLocation } from 'react-router-dom';
import { useRedditStore } from '../state';
import { useShallow } from 'zustand/react/shallow';
import { useRedditGestures } from '../hooks/useRedditGestures';
import { getUserAvatar } from '../utils/userIdentity';
import { useRedditComments } from '../hooks/useRedditComments';
import { useRedditPostById } from '../hooks/useRedditPosts';
import type { Comment } from '../types';
import { sortCommentsForPreference } from '../utils/commentSort';
import { copyCommentShare, copyPostShare } from '../utils/share';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';

type CommentItem = Comment;

function pickAvatar(usernameLike: string): string | undefined {
  return getUserAvatar(usernameLike);
}

function getPostIdFromPath(pathname: string): string | null {
  // /post/:postId
  const m = pathname.match(/^\/post\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function buildCommentKey(postId: string, commentId: string): string {
  return `${postId}:${commentId}`;
}

function normalizeUsername(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (s.startsWith('u/')) return s.slice(2);
  if (s.startsWith('/u/')) return s.slice(3);
  return s;
}

function parseCompactCount(raw: unknown): number | null {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return null;
  const n = Number(s.replace(/,/g, ''));
  if (Number.isFinite(n)) return n;
  const m = s.match(/^(\d+(?:\.\d+)?)([km])$/);
  if (!m) return null;
  const base = Number(m[1]);
  if (!Number.isFinite(base)) return null;
  const mult = m[2] === 'm' ? 1_000_000 : 1_000;
  return Math.round(base * mult);
}

function formatCompactCount(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    const v = Math.round((abs / 1_000_000) * 10) / 10;
    return `${sign}${v}m`;
  }
  if (abs >= 1_000) {
    const v = Math.round((abs / 1_000) * 10) / 10;
    return `${sign}${v}k`;
  }
  return `${n}`;
}

/* ── Multi-image carousel (comments) ── */
const CommentsImageCarousel: React.FC<{ images: string[] }> = ({ images }) => {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const rafRef = React.useRef(0);

  const handleScroll = React.useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = scrollRef.current;
      if (!el) return;
      const idx = Math.min(Math.round(el.scrollLeft / el.clientWidth), images.length - 1);
      setActiveIdx((prev) => (prev === idx ? prev : idx));
    });
  }, [images.length]);

  React.useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div className="mt-3 rounded-2xl overflow-hidden border border-gray-100 bg-black relative">
      <div
        ref={scrollRef}
        className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
        onScroll={handleScroll}
      >
        {images.map((src, idx) => (
          <div key={`${src}-${idx}`} className="w-full flex-shrink-0 snap-center">
            <RemotePostImage src={src} className="w-full h-auto object-cover" />
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
        {images.map((_, idx) => (
          <div
            key={idx}
            className={`w-1.5 h-1.5 rounded-full ${idx === activeIdx ? 'bg-app-surface' : 'bg-white/40'}`}
          />
        ))}
      </div>
      <div className="absolute top-2 right-3 bg-black/50 rounded-full px-2 py-0.5">
        <span className="text-[11px] text-white font-bold">{activeIdx + 1}/{images.length}</span>
      </div>
    </div>
  );
};

export const PostCommentsPage: React.FC = () => {
  const s = useAppStrings(strings, stringsEn);
  const sampleText = useRedditSampleText();
  const { joinedCommunityIds, commentsTable, commentVotes, postVotes, user, defaultCommentSort } = useRedditStore(useShallow((s) => ({
    joinedCommunityIds: s.user.joinedCommunityIds,
    commentsTable: s.comments,
    commentVotes: s.user.commentVotes,
    postVotes: s.user.postVotes,
    user: s.user,
    defaultCommentSort: s.settings.defaultCommentSort,
  })));
  const storeVotePost = useRedditStore((s) => s.votePost);
  const storeToggleJoin = useRedditStore((s) => s.toggleJoin);
  const storeVoteComment = useRedditStore((s) => s.voteComment);
  const storeAddComment = useRedditStore((s) => s.addComment);
  const storeDeleteOwnComment = useRedditStore((s) => s.deleteOwnComment);
  const { bindBack, bindTap, go, back } = useRedditGestures();
  const location = useLocation();
  const postId = getPostIdFromPath(location.pathname);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = React.useState('');
  const overlayParams = new URLSearchParams(location.search);
  const sheet = overlayParams.get('sheet');
  const sortSheetOpen = sheet === 'sort';
  const [sortOverride, setSortOverride] = React.useState<typeof defaultCommentSort | null>(null);
  const [shareNotice, setShareNotice] = React.useState<'link' | 'text' | null>(null);
  React.useEffect(() => {
    if (!shareNotice) return;
    const timeout = window.setTimeout(() => setShareNotice(null), 2500);
    return () => window.clearTimeout(timeout);
  }, [shareNotice]);
  const [selectedOwnCommentId, setSelectedOwnCommentId] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const post = useRedditPostById(postId);
  const view = post && postPresentation(post, sampleText);
  const allComments = useRedditComments(postId);
  const selectedComment = allComments.find(c => c.id === overlayParams.get('selectedComment'));
  const moreMenu = sheet === 'comment' && selectedComment ? { comment: selectedComment } : null;
  const confirmDelete = sheet === 'delete' && selectedComment ? { comment: selectedComment } : null;
  const postMenuOpen = sheet === 'post' && !!post;
  const overlayOpen = postMenuOpen || sortSheetOpen || !!moreMenu || !!confirmDelete;

  const displayPostUpvotes = React.useMemo(() => {
    const base = parseCompactCount(post?.upvotes);
    if (base === null) return String(post?.upvotes ?? '');
    const v = postId ? postVotes?.[postId] : undefined;
    const delta = v === 'up' ? 1 : v === 'down' ? -1 : 0;
    return formatCompactCount(base + delta);
  }, [post, postId, postVotes]);

  const communityIdForPost = React.useMemo(() => {
    const name = String(post?.subreddit ?? '').trim();
    return name || null;
  }, [post]);

  const isJoined = React.useMemo(() => {
    if (!communityIdForPost) return false;
    return Array.isArray(joinedCommunityIds) && joinedCommunityIds.includes(communityIdForPost);
  }, [communityIdForPost, joinedCommunityIds]);

  const displayPostCommentsCount = React.useMemo(() => {
    return String(allComments.length);
  }, [allComments.length]);

  const commentChildren = React.useMemo(() => {
    const m = new Map<string, CommentItem[]>();
    for (const c of allComments) {
      const key = c.parentId ? String(c.parentId) : '__root__';
      const arr = m.get(key) ?? [];
      arr.push(c);
      m.set(key, arr);
    }
    // Keep the user's selected order for both root comments and replies.
    for (const [k, arr] of m.entries()) {
      m.set(k, sortCommentsForPreference(arr, sortOverride ?? defaultCommentSort));
    }
    return m;
  }, [allComments, defaultCommentSort, sortOverride]);

  const rootComments = commentChildren.get('__root__') ?? [];

  const targetCommentId = React.useMemo(() => {
    const sp = new URLSearchParams(location.search);
    const id = sp.get('commentId');
    return id ? String(id) : null;
  }, [location.search]);

  const canSend = draft.trim().length > 0 && !!postId;

  // If opened with ?commentId=..., scroll to that comment after render.
  React.useEffect(() => {
    if (!targetCommentId) return;
    if (!scrollRef.current) return;
    if (!postId) return;
    if (allComments.length === 0) return;

    const escapeAttrValue = (v: string) => v.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    const run = () => {
      const root = scrollRef.current;
      if (!root) return;
      const el = root.querySelector(
        `[data-comment-id="${escapeAttrValue(targetCommentId)}"]`,
      ) as HTMLElement | null;
      if (!el) return;
      // Ensure comment is visible within the scroll container.
      el.scrollIntoView({ block: 'start', behavior: 'auto' });
    };

    // Two frames to ensure DOM + layout ready.
    const raf1 = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(run);
      return () => cancelAnimationFrame(raf2);
    });
    return () => cancelAnimationFrame(raf1);
  }, [allComments.length, postId, targetCommentId]);

  const isOwnUserComment = React.useCallback(
    (c: CommentItem): boolean => {
      // 仅认 runtime overlay 中作者为当前用户的评论：deleteOwnComment 的前置条件
      // 要求 commentId 在 user.commentIds 且 state.comments 有条目，fixture-only
      // 评论不满足，因此不该露出删除/编辑入口。
      const created = commentsTable[c.id];
      if (!created) return false;
      const me = String(user.username || 'Embarrassed_Fee8630');
      return String(created.author) === me;
    },
    [commentsTable, user.username],
  );

  const deleteOwnComment = React.useCallback(
    (c: CommentItem) => {
      if (!postId) return;
      if (!isOwnUserComment(c)) return;
      storeDeleteOwnComment(c.id);
    },
    [isOwnUserComment, postId, storeDeleteOwnComment],
  );

  const voteComment = React.useCallback(
    (commentId: string, dir: 'up' | 'down') => {
      if (!postId) return;
      storeVoteComment(buildCommentKey(postId, commentId), dir);
    },
    [postId, storeVoteComment],
  );

  const votePost = React.useCallback(
    (dir: 'up' | 'down') => {
      if (!postId) return;
      storeVotePost(postId, dir);
    },
    [postId, storeVotePost],
  );

  const getDisplayScore = React.useCallback(
    (comment: CommentItem): number => {
      if (!postId) return comment.score ?? 0;
      const key = buildCommentKey(postId, comment.id);
      const voted = commentVotes[key];
      const base = typeof comment.score === 'number' ? comment.score : 0;
      const delta = voted === 'up' ? 1 : voted === 'down' ? -1 : 0;
      return base + delta;
    },
    [postId, commentVotes],
  );

  const submit = React.useCallback(() => {
    if (!postId) return;
    const body = draft.trim();
    if (!body) return;

    storeAddComment(postId, body);

    setDraft('');
    // keep keyboard
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [draft, postId, storeAddComment]);

  const renderComment = (c: CommentItem, depth: number) => {
    const children = commentChildren.get(String(c.id)) ?? [];
    const voted = postId ? commentVotes[buildCommentKey(postId, c.id)] : undefined;
    const displayScore = getDisplayScore(c);
    const isOwn = isOwnUserComment(c);
    const isSelected = isOwn && selectedOwnCommentId === c.id;
    return (
      <div key={c.id} className="w-full">
        <div
          data-comment-id={c.id}
          className={`flex gap-3 py-4 border-b border-gray-100 ${depth > 0 ? 'pl-6' : ''} ${
            isSelected ? 'bg-gray-50' : ''
          }`}
          onClick={(e) => {
            // Only "select" own comments when tapping the content area, not action buttons.
            const el = e.target as HTMLElement | null;
            if (el?.closest?.('[data-comment-action]')) return;
            if (isOwn) setSelectedOwnCommentId(c.id);
          }}
        >
          <button
            type="button"
            aria-label={s.post_profile}
            {...bindTap('profile.user.open', { params: { username: normalizeUsername(c.author) } })}
            className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden flex-shrink-0"
          >
            <img
              src={pickAvatar(c.author)}
              className="w-full h-full object-cover"
              alt=""
              draggable={false}
              loading="lazy"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[13px] text-gray-600">
              <span
                className="font-bold text-app-text truncate cursor-pointer"
                {...bindTap('profile.user.open', { params: { username: normalizeUsername(c.author) } })}
              >
                {c.author}
              </span>
              <span className="text-gray-400">•</span>
              <span className="text-app-text-muted">{(displayScore === 1 ? s.comment_point : s.comment_points).replace('{{count}}', String(displayScore))}</span>
            </div>
            <div className="mt-1 text-[15px] text-app-text leading-relaxed whitespace-pre-wrap">
              {c.body.trim() ? c.body : s.post_removed}
            </div>
            {/* Action bar (right-bottom): ... / reply / medal / up-score-down */}
            <div
              className="mt-2 flex items-center justify-end gap-2 text-[13px] text-app-text-muted"
              data-comment-action
            >
              <button
                type="button"
                {...bindTap(
                  'postComments.item.more.open',
                  {
                    params: { postId: postId ?? '', selectedComment: c.id },
                    beforeTrigger: () => {
                      if (isOwn) setSelectedOwnCommentId(c.id);
                    },
                  },
                )}
                className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                aria-label={s.post_more}
              >
                <IcMoreVert className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
              </button>

              <button
                type="button"
                {...bindTap('comment.reply.open', { params: { postId: postId ?? '', commentId: c.id } })}
                className="h-9 px-2 rounded-full flex items-center justify-center gap-1.5 active:bg-gray-100"
                aria-label={s.comment_reply}
              >
                <IcReply className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
                <span className="text-[13px] font-semibold text-gray-600">{s.comment_reply}</span>
              </button>

              <button
                type="button"
                onClick={() => {}}
                className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                aria-label={s.post_award}
              >
                <IcMedal className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
              </button>

              <div className="flex items-center gap-1">
                {isSelected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {}}
                      className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                      aria-label={s.post_upvote}
                    >
                      <IcUpvote className="w-5 h-5 text-gray-400" strokeWidth={1.5} />
                    </button>
                    <span className="min-w-[28px] text-center text-app-text-muted font-semibold">{s.post_vote}</span>
                    <button
                      type="button"
                      onClick={() => {}}
                      className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                      aria-label={s.post_downvote}
                    >
                      <IcDownvote className="w-5 h-5 text-gray-400" strokeWidth={1.5} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      {...bindTap(
                        { kind: 'action', id: 'postComments.item.vote.select.up' },
                        { params: { postId: postId ?? '', commentId: c.id }, onTrigger: () => voteComment(c.id, 'up') },
                      )}
                      className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                      aria-label={s.post_upvote}
                    >
                      <IcUpvote
                        className={`w-5 h-5 ${voted === 'up' ? 'text-app-primary' : 'text-app-text-muted'}`}
                        strokeWidth={1.5}
                      />
                    </button>
                    <span className="min-w-[18px] text-center text-gray-700 font-semibold">
                      {displayScore}
                    </span>
                    <button
                      type="button"
                      {...bindTap(
                        { kind: 'action', id: 'postComments.item.vote.select.down' },
                        { params: { postId: postId ?? '', commentId: c.id }, onTrigger: () => voteComment(c.id, 'down') },
                      )}
                      className="w-9 h-9 rounded-full flex items-center justify-center active:bg-gray-100"
                      aria-label={s.post_downvote}
                    >
                      <IcDownvote
                        className={`w-5 h-5 ${voted === 'down' ? 'text-[#7193FF]' : 'text-app-text-muted'}`}
                        strokeWidth={1.5}
                      />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {children.length > 0 && (
          <div className="w-full">
            {children.map((child) => renderComment(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="reddit-reference-comments relative flex flex-col h-full bg-app-surface" data-status-bar-foreground="light" data-navigation-bar-foreground="dark">
      <div inert={overlayOpen} className="reddit-reference-comment-header flex items-center justify-between px-3 pt-10 pb-2 text-white">
        <button
          type="button"
          aria-label={s.post_close}
          className="w-10 h-10 rounded-full flex items-center justify-center active:bg-white/10"
          {...bindBack()}
        >
          <IcClose className="w-6 h-6" strokeWidth={2} />
        </button>
        <span className="reddit-reference-community">{post?.subreddit ?? ''}</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={s.post_search} disabled className="w-10 h-10 rounded-full flex items-center justify-center opacity-40">
            <IcSearch className="w-6 h-6" strokeWidth={2} />
          </button>
          <button
            type="button"
            aria-label={s.post_comments_sort}
            {...bindTap('postComments.sort.open', { params: { postId: postId ?? '' } })}
            className="w-10 h-10 rounded-full flex items-center justify-center active:bg-white/10"
          >
            <IcFilter className="w-6 h-6" strokeWidth={2} />
          </button>
          <button type="button" aria-label={s.post_more} disabled={!post}
            {...bindTap('postComments.postMenu.open', { params: { postId: postId ?? '' } })}
            className="w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-40">
            <IcMoreVert className="w-6 h-6" strokeWidth={2} />
          </button>

          {/* Avatar (visual) */}
          <div className="w-10 h-10 rounded-full bg-white/20 overflow-hidden">
            <img
              src={pickAvatar(`viewer:${postId ?? 'unknown'}`)}
              className="w-full h-full object-cover"
              alt=""
              draggable={false}
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          </div>
        </div>
      </div>

      <div
        inert={overlayOpen}
        className="flex-1 overflow-y-auto no-scrollbar bg-app-surface"
        data-scroll-container="main"
        data-scroll-direction="vertical"
        ref={scrollRef}
      >
        {/* Post content */}
        <div className="bg-app-surface border-b border-gray-100">
          <div className="px-4 pt-4 pb-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 relative">
                  <div className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-app-text-muted">r</div>
                  {post?.subredditIcon && (
                    <img
                      src={post.subredditIcon}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                      alt=""
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-[15px] text-app-text truncate">{post?.subreddit ?? 'r/unknown'}</span>
                  </div>
                  <div className="text-[13px] text-app-text-muted truncate">
                    <span>{post?.author ?? ''}</span>
                    <span className="mx-1">·</span>
                    <span>{post?.timeAgo ?? ''}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label={isJoined ? s.post_joined : s.post_join}
                disabled={!communityIdForPost}
                {...(communityIdForPost
                  ? bindTap(
                      { kind: 'action', id: 'postComments.community.join' } as any,
                      {
                        params: { communityId: communityIdForPost },
                        onTrigger: () => storeToggleJoin(communityIdForPost),
                      },
                    )
                  : {})}
                className={`h-9 px-4 rounded-full text-[14px] font-bold flex items-center justify-center ${
                  isJoined ? 'bg-gray-200 text-app-text' : 'bg-[#0B5CAD] text-white'
                } ${!communityIdForPost ? 'opacity-40' : 'active:opacity-90'}`}
              >
                {isJoined ? s.post_joined : s.post_join}
              </button>
            </div>

            <div className="mt-2 text-[20px] font-extrabold text-app-text leading-snug">
              {view ? (view.removed ? s.post_removed : view.title) : s.post_noun}
            </div>

            {view?.content && (
              <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-wrap break-words text-app-text">
                {view.content}
              </p>
            )}

            {(() => {
              const imgs = view?.images ?? [];
              if (imgs.length === 0) return null;
              if (imgs.length === 1) {
                return (
                  <div className="mt-3 rounded-2xl overflow-hidden border border-gray-100 bg-black">
                    <RemotePostImage src={imgs[0]} className="w-full h-auto object-cover" />
                  </div>
                );
              }
              return <CommentsImageCarousel images={imgs} />;
            })()}

            {/* Post action row */}
            <div className="mt-3">
              <div className="w-full flex items-center justify-around text-app-text-muted">
                <button
                  type="button"
                  aria-label={s.post_upvote}
                  {...bindTap(
                    { kind: 'action', id: 'postComments.post.vote.select.up' },
                    { params: { postId: postId ?? '' }, onTrigger: () => votePost('up') },
                  )}
                  className="flex items-center gap-1.5 active:opacity-70"
                >
                  <IcUpvote
                    className={`w-5 h-5 ${postId && postVotes?.[postId] === 'up' ? 'text-app-primary' : 'text-app-text-muted'}`}
                    strokeWidth={1.5}
                  />
                  <span className="text-[13px] font-semibold text-gray-700">{displayPostUpvotes}</span>
                </button>

                <button
                  type="button"
                  aria-label={s.post_downvote}
                  {...bindTap(
                    { kind: 'action', id: 'postComments.post.vote.select.down' },
                    { params: { postId: postId ?? '' }, onTrigger: () => votePost('down') },
                  )}
                  className="flex items-center justify-center active:opacity-70"
                >
                  <IcDownvote
                    className={`w-5 h-5 ${postId && postVotes?.[postId] === 'down' ? 'text-[#7193FF]' : 'text-app-text-muted'}`}
                    strokeWidth={1.5}
                  />
                </button>

                <button
                  type="button"
                  aria-label={s.search_tab_comments}
                  onClick={() => {}}
                  className="flex items-center gap-1.5 active:opacity-70"
                >
                  <IcComment className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
                  <span className="text-[13px] font-semibold text-gray-700">{displayPostCommentsCount}</span>
                </button>

                <button
                  type="button"
                  aria-label={s.post_award}
                  onClick={() => {}}
                  className="flex items-center justify-center active:opacity-70"
                >
                  <IcMedal className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  aria-label={s.post_share}
                  {...bindTap(
                    { kind: 'action', id: 'postComments.post.share' },
                    { params: { postId: postId ?? '' }, onTrigger: () => { if (post) setShareNotice(copyPostShare(post)); } },
                  )}
                  className="flex items-center gap-1.5 active:opacity-70"
                >
                  <IcShare className="w-5 h-5 text-app-text-muted" strokeWidth={2} />
                  {typeof post?.shares === 'number' && (
                    <span className="text-[13px] font-semibold text-gray-700">{post.shares}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Comments */}
        <div className="bg-app-surface">
          {rootComments.length === 0 ? (
            <div className="px-4 py-10 text-center text-app-text-muted text-sm">{s.comment_empty}</div>
          ) : (
            <div className="px-4 py-2">
              {rootComments.map((c) => renderComment(c, 0))}
            </div>
          )}
        </div>

        {/* Bottom spacing for input bar */}
        <div className="h-32" />
      </div>

      {/* Input bar (send comment / reply) */}
      <div inert={overlayOpen} className="border-t border-app-border bg-app-surface px-4 py-3" data-keep-keyboard="true">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-11 rounded-full bg-gray-100 flex items-center px-4">
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={s.comment_input}
              className="w-full bg-transparent outline-none text-[15px] text-app-text placeholder-gray-500"
            />
          </div>
          <button
            type="button"
            aria-label={s.post_send}
            onPointerDown={(e) => e.preventDefault()}
            {...bindTap(
              { kind: 'action', id: 'postComments.comment.submit' },
              {
                params: {
                  postId: postId ?? '',
                  parentId: '',
                  body: draft,
                },
                onTrigger: submit,
              },
            )}
            className={`w-11 h-11 rounded-full flex items-center justify-center ${
              canSend ? 'bg-[#0045AC] text-white' : 'bg-gray-200 text-gray-400'
            }`}
          >
            <IcSend className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Comment "more" bottom sheet */}
      {moreMenu && (
        <div
          data-reddit-sheet="comment"
          className="absolute inset-0 z-[500] bg-black/45 flex flex-col justify-end pt-10"
          role="dialog"
          aria-modal="true"
          onClick={() => back()}
        >
          {/* Comment preview card in shadow area */}
          <div className="px-4 pb-3" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
            <div className="bg-app-surface rounded-2xl px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.25)] text-[14px] text-gray-800 leading-relaxed line-clamp-4">
              {moreMenu.comment.body.trim() ? moreMenu.comment.body : s.post_removed}
            </div>
          </div>

          {/* Short white line between preview and sheet */}
          <div className="flex justify-center pb-2" aria-hidden="true">
            <div className="w-12 h-1 rounded-full bg-white/95" />
          </div>

          {/* sheet */}
          <div
            className="bg-app-surface rounded-t-3xl shadow-[0_-12px_28px_rgba(0,0,0,0.22)] pb-6 min-h-0 overflow-y-auto"
            data-scroll-container="commentMenu"
            data-scroll-direction="vertical"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="pt-2">
              {isOwnUserComment(moreMenu.comment) && (
                <MoreMenuItem
                  icon={<IcEdit className="w-5 h-5" strokeWidth={2} />}
                  label={s.comment_edit}
                  actionProps={bindTap('comment.edit.open', {
                    params: { postId: postId ?? '', commentId: moreMenu.comment.id },
                    onTrigger: () => {
                      setSelectedOwnCommentId(null);
                      go('comment.edit.open', { postId: postId ?? '', commentId: moreMenu.comment.id }, { mode: 'replace' });
                    },
                  })}
                />
              )}
              <MoreMenuItem
                icon={<IcShare className="w-5 h-5" strokeWidth={2} />}
                label={s.post_share}
                actionProps={bindTap(
                  { kind: 'action', id: 'postComments.item.share' },
                  { params: { postId: postId ?? '', commentId: moreMenu.comment.id }, onTrigger: () => {
                    setShareNotice(copyCommentShare(post ?? undefined, moreMenu.comment));
                    back();
                  } },
                )}
              />
              <MoreMenuItem icon={<IcShare className="w-5 h-5" strokeWidth={2} />} label={s.comment_share_post} />
              <MoreMenuItem icon={<IcBookmark className="w-5 h-5" strokeWidth={2} />} label={s.post_menu_save} />
              <MoreMenuItem icon={<IcLanguage className="w-5 h-5" strokeWidth={2} />} label={s.post_menu_translate} />
              <MoreMenuItem icon={<IcSettings className="w-5 h-5" strokeWidth={2} />} label={s.post_menu_translate_settings} />
              <MoreMenuItem icon={<IcBell className="w-5 h-5" strokeWidth={2} />} label={s.comment_follow} />
              <MoreMenuItem
                icon={<IcCopy className="w-5 h-5" strokeWidth={2} />}
                label={s.post_menu_copy_text}
                actionProps={bindTap(
                  { kind: 'action', id: 'postComments.item.copyText' },
                  { params: { postId: postId ?? '', commentId: moreMenu.comment.id }, onTrigger: () => {
                    ClipboardService.copyText(moreMenu.comment.body, 'Reddit');
                    setShareNotice('text');
                    back();
                  } },
                )}
              />
              <MoreMenuItem icon={<IcExpandAll className="w-5 h-5" strokeWidth={2} />} label={s.comment_collapse} />
              <MoreMenuItem icon={<IcUserBlock className="w-5 h-5" strokeWidth={2} />} label={s.comment_block} />
              <MoreMenuItem icon={<IcFlag className="w-5 h-5" strokeWidth={2} />} label={s.post_menu_report} />
              {isOwnUserComment(moreMenu.comment) && (
                <MoreMenuItem
                  icon={<IcDelete className="w-5 h-5" strokeWidth={2} />}
                  label={s.comment_delete_confirm}
                  actionProps={bindTap('postComments.item.delete.open', { params: { postId: postId ?? '' } })}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {postMenuOpen && postId && (
        <PostMoreMenu detail postId={postId} onClose={() => back()} />
      )}

      {sortSheetOpen && (
        <div data-reddit-sheet="sort" className="absolute inset-0 z-[550] bg-black/45 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={s.post_comments_sort} onClick={() => back()}>
          <div className="bg-app-surface rounded-t-3xl px-5 pt-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="text-lg font-bold text-app-text mb-3">{s.post_comments_sort}</div>
            <button type="button" {...bindTap({ kind: 'action', id: 'postComments.sort.select.best' }, { onTrigger: () => { setSortOverride('best'); back(); } })} className="w-full flex items-center justify-between py-3 text-left text-app-text active:bg-gray-50">
              <span>{s.settings_best}</span><span aria-hidden="true" className="text-app-primary">{(sortOverride ?? defaultCommentSort) === 'best' ? '✓' : ''}</span>
            </button>
            <button type="button" {...bindTap({ kind: 'action', id: 'postComments.sort.select.top' }, { onTrigger: () => { setSortOverride('top'); back(); } })} className="w-full flex items-center justify-between py-3 text-left text-app-text active:bg-gray-50">
              <span>{s.settings_sort_top}</span><span aria-hidden="true" className="text-app-primary">{(sortOverride ?? defaultCommentSort) === 'top' ? '✓' : ''}</span>
            </button>
            <button type="button" {...bindTap({ kind: 'action', id: 'postComments.sort.select.new' }, { onTrigger: () => { setSortOverride('new'); back(); } })} className="w-full flex items-center justify-between py-3 text-left text-app-text active:bg-gray-50">
              <span>{s.settings_sort_new}</span><span aria-hidden="true" className="text-app-primary">{(sortOverride ?? defaultCommentSort) === 'new' ? '✓' : ''}</span>
            </button>
            <button type="button" {...bindTap({ kind: 'action', id: 'postComments.sort.select.controversial' }, { onTrigger: () => { setSortOverride('controversial'); back(); } })} className="w-full flex items-center justify-between py-3 text-left text-app-text active:bg-gray-50">
              <span>{s.settings_sort_controversial}</span><span aria-hidden="true" className="text-app-primary">{(sortOverride ?? defaultCommentSort) === 'controversial' ? '✓' : ''}</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete confirm modal (own comments only) */}
      {confirmDelete && (
        <div data-reddit-sheet="delete" role="dialog" aria-modal="true" aria-label={s.comment_delete_title} className="absolute inset-0 z-[600] bg-black/35 flex items-center justify-center px-5">
          <div
            className="w-full max-w-[420px] bg-app-surface rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.30)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-5">
              <div className="text-[22px] font-extrabold text-app-text">{s.comment_delete_title}</div>
              <div className="mt-2 text-[14px] text-gray-600">
                {s.comment_delete_warning}
              </div>
            </div>
            <div className="px-5 pb-5 pt-5 flex gap-4">
              <button
                type="button"
                {...bindBack()}
                className="flex-1 h-12 rounded-full bg-gray-200 text-gray-400 font-bold"
              >
                {s.comment_delete_cancel}
              </button>
              <button
                type="button"
                {...bindTap({ kind: 'action', id: 'postComments.item.delete.submit' }, {
                  params: { postId: postId ?? '', commentId: confirmDelete.comment.id },
                  onTrigger: () => {
                    deleteOwnComment(confirmDelete.comment);
                    back();
                    setSelectedOwnCommentId(null);
                  },
                })}
                className="flex-1 h-12 rounded-full bg-[#E11D48] text-white font-bold"
              >
                {s.comment_delete_confirm}
              </button>
            </div>
          </div>
        </div>
      )}
      {shareNotice && (
        <div role="status" className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm text-white shadow-lg whitespace-nowrap z-[700]">
          {shareNotice === 'link' ? s.share_link_copied : s.share_text_copied}
        </div>
      )}
    </div>
  );
};

const MoreMenuItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  tone?: 'normal' | 'danger';
  onClick?: () => void;
  actionProps?: React.ButtonHTMLAttributes<HTMLButtonElement>;
}> = ({ icon, label, tone = 'normal', onClick, actionProps }) => {
  return (
    <button
      type="button"
      {...actionProps}
      onClick={actionProps?.onClick ?? onClick}
      disabled={!actionProps?.onClick && !onClick}
      className="w-full flex items-center gap-4 px-5 py-3 text-left active:bg-gray-50 disabled:opacity-40"
    >
      <div className={`w-6 h-6 flex items-center justify-center ${tone === 'danger' ? 'text-[#E11D48]' : 'text-gray-800'}`}>
        {icon}
      </div>
      <div className={`text-[16px] ${tone === 'danger' ? 'text-[#E11D48] font-semibold' : 'text-app-text'}`}>
        {label}
      </div>
    </button>
  );
};
