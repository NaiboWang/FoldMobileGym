import { describe, expect, it } from 'vitest';
import { samplesEn } from '../apps/Reddit/res/samples.en';
import { postPresentation } from '../apps/Reddit/utils/postPresentation';
import { buildRedditSearchIndex, searchReddit } from '../apps/Reddit/utils/search';
import type { RedditPost } from '../apps/Reddit/types';
import defaults from '../apps/Reddit/data/defaults.json';

const en = (s: string) => samplesEn.get(s) ?? s;
const source: RedditPost = { ...defaults.posts.my_post_1, author: defaults.user.username };

describe('Reddit post presentation and localized search', () => {
  it('finds both displayed and original text without modifying the indexed entity', () => {
    const index = buildRedditSearchIndex([source], {}, [], en);
    for (const q of ['整理房间', 'cleaning their room at midnight', 'organizing my wardrobe']) {
      const hits = searchReddit(index, q, 'posts');
      expect(hits).toHaveLength(1);
      expect(hits[0]).toMatchObject({ kind: 'posts', post: source });
      expect(hits[0].kind === 'posts' && hits[0].post).toBe(source);
    }
    expect(source.title).toContain('整理房间');
  });
  it('does not index a stale translation after a post is edited or copied', () => {
    const edited = { ...source, title: 'Original user title' };
    const other = { ...source, id: 'user-post' };
    const index = buildRedditSearchIndex([edited, other], {}, [], en);
    expect(searchReddit(index, 'cleaning their room', 'posts')).toEqual([]);
    expect(postPresentation(other, en).title).toBe(other.title);
    expect(postPresentation(edited, en).title).toBe('Original user title');
  });
  it('distinguishes empty threads from text, image-only and gallery posts', () => {
    const empty = { ...source, title: '', content: '', image: '', images: [] };
    expect(postPresentation(empty, en).removed).toBe(true);
    expect(postPresentation({ ...empty, content: 'Body' }, en).removed).toBe(false);
    const photo = { ...empty, image: 'simfs-image:one' };
    expect(postPresentation(photo, en)).toMatchObject({ removed: false, images: [photo.image] });
    expect(postPresentation({ ...photo, images: ['a', '', 'b'] }, en).images).toEqual(['a', 'b']);
  });
  it('keeps the discussion searchable even if its original body was removed', () => {
    const post = { ...source, title: '', content: '', commentsData: [{ id: 'reply', body: 'A surviving reply', author: 'reader' }] };
    expect(searchReddit(buildRedditSearchIndex([post], {}, [], en), 'surviving', 'comments')).toHaveLength(1);
  });
});
