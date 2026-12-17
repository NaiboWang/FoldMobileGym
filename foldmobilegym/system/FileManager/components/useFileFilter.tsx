import React, { useLayoutEffect, useRef, useState } from 'react';
import type { FSNode } from '@/os/types';
import { useAppStrings } from '@/os/useAppStrings';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';

export function useFileFilter(scope = '') {
  const s = useAppStrings(strings, stringsEn);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('all');
  const panel = useRef<HTMLDivElement>(null);
  const options = { all: s.filter_all, directory: s.filter_folders, file: s.category_files,
    image: s.category_images, video: s.category_videos, audio: s.category_audio_alt };
  useLayoutEffect(() => {
    setKind('all');
    setOpen(false);
  }, [scope]);
  useLayoutEffect(() => {
    const scroller = panel.current?.closest('[data-scroll-container="main"]');
    if (scroller) scroller.scrollTop = 0;
  }, [open, kind]);

  const active = kind !== 'all';
  const matches = (node: FSNode) => !active || node.type === kind ||
    (node.type === 'file' && node.mimeType?.toLowerCase().startsWith(kind + '/') === true);
  return {
    active, kind, matches, toggle: () => setOpen(value => !value),
    panel: (open || active) && (
      <div ref={panel} role="group" aria-label={s.toolbar_filter} className="flex flex-wrap gap-2 px-4 py-2 shrink-0">
        {Object.entries(options).map(([key, label]) => (
          (open || key === kind || key === 'all') &&
          <button key={key} type="button" aria-pressed={kind === key}
            className={`rounded-full px-3 py-1 text-sm ${kind === key ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}
            onClick={() => { setKind(key); setOpen(false); }}>{label}</button>
        ))}
      </div>
    ),
  };
}
