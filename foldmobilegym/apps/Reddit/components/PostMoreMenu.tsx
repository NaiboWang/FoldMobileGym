import React from 'react';
import { useAppStrings } from '@/os/useAppStrings';
import { useRedditGestures } from '../hooks/useRedditGestures';
import { useRedditStore } from '../state';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';
import {
  IcMore, IcMessage, IcMail, IcComment, IcBell, IcBookmark, IcLanguage, IcSettings, IcFlag, IcEyeOff, IcHelp, IcCopy, IcShare,
} from '../res/icons';

type Props = {
  postId: string;
  detail?: boolean;
  onClose: () => void;
};

export function PostMoreMenu({ postId, detail = false, onClose }: Props) {
  const s = useAppStrings(strings, stringsEn);
  const { bindTap } = useRedditGestures();
  const saved = useRedditStore((state) => state.user.savedPostIds.includes(postId));
  const toggleSave = useRedditStore((state) => state.toggleSave);

  return (
    <div data-reddit-sheet="post" role="dialog" aria-modal="true" aria-label="Post menu"
      className={detail ? "absolute inset-0 z-[550]" : "fixed inset-0 z-[250]"}>
      <div className="absolute inset-0 bg-black/40" aria-label="Close post menu" onClick={onClose} />
      <div
        className="absolute left-0 right-0 bottom-0 max-h-full overflow-y-auto bg-app-surface rounded-t-3xl px-4 pt-3 pb-8 shadow-[0_-12px_28px_rgba(0,0,0,0.18)]"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pb-3"><div className="w-10 h-1 rounded-full bg-gray-200" /></div>
        <div className="flex items-center justify-between px-2 pb-3">
          {[
            { bg: 'bg-gray-100', icon: <IcMessage className="w-6 h-6 text-blue-600" strokeWidth={2} /> },
            { bg: 'bg-gray-100', icon: <IcMail className="w-6 h-6 text-gray-700" strokeWidth={2} /> },
            { bg: 'bg-gray-100', icon: <IcComment className="w-6 h-6 text-green-600" strokeWidth={2} /> },
            { bg: 'bg-gray-100', icon: <IcMore className="w-6 h-6 text-gray-700" strokeWidth={2} /> },
          ].map((x, idx) => (
            <div key={idx} className={`w-14 h-14 rounded-full ${x.bg} flex items-center justify-center`} aria-hidden="true">{x.icon}</div>
          ))}
        </div>
        <div className="pt-2">
          {[
            { icon: IcBell, label: s.post_menu_follow_post },
            { icon: IcBookmark, label: saved ? s.post_menu_unsave : s.post_menu_save, save: true },
            { icon: IcLanguage, label: s.post_menu_translate },
            { icon: IcSettings, label: s.post_menu_translate_settings },
            { icon: IcFlag, label: s.post_menu_report },
            { icon: IcEyeOff, label: s.post_menu_show_less },
            { icon: IcHelp, label: s.post_menu_why_recommended },
            { icon: IcCopy, label: s.post_menu_copy_text },
            { icon: IcShare, label: s.post_menu_crosspost },
          ].map((item) => {
            const Icon = item.icon;
            if (item.save) return (
              <button key="save" type="button" className="flex items-center gap-4 py-3 w-full text-left"
                {...bindTap({ kind: 'action', id: detail ? 'postComments.post.save.toggle' : 'homeFeed.item.save.toggle' }, {
                  params: { postId },
                  onTrigger: () => { toggleSave(postId); onClose(); },
                })}>
                <Icon className="w-6 h-6 text-gray-800" strokeWidth={1.8} />
                <span className="text-[16px] text-app-text">{item.label}</span>
              </button>
            );
            return (
              <div key={item.label} className="flex items-center gap-4 py-3">
                <Icon className="w-6 h-6 text-gray-800" strokeWidth={1.8} />
                <span className="text-[16px] text-app-text">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
