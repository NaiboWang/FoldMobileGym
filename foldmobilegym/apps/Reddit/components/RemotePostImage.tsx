import React, { useEffect, useRef, useState } from 'react';
import { useAppStrings } from '../../../os/useAppStrings';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';
import { isVirtualPostImage } from '../utils/postImage';
import { VirtualPostImage } from './VirtualPostImage';

interface Props {
  src: string;
  className?: string;
  alt?: string;
  /** Never render an interactive retry button inside a search-result button. */
  thumbnail?: boolean;
}

export const RemotePostImage: React.FC<Props> = (props) => {
  if (isVirtualPostImage(props.src)) {
    return <VirtualPostImage source={props.src} className={props.className} alt={props.alt} />;
  }
  // A recycled feed card must not carry the previous image's error or timer.
  return <NetworkImage key={props.src} {...props} />;
};

function NetworkImage({ src, className = '', alt = '', thumbnail = false }: Props) {
  const [state, setState] = useState<'loading' | 'slow' | 'loaded' | 'retrying' | 'failed'>(src ? 'loading' : 'failed');
  const [attempt, setAttempt] = useState(0);
  const imageRef = useRef<HTMLImageElement>(null);
  const labels = useAppStrings(strings, stringsEn);

  useEffect(() => {
    if (state === 'retrying') {
      const timer = window.setTimeout(() => {
        setAttempt(1);
        setState('loading');
      }, 900);
      return () => window.clearTimeout(timer);
    }
    const image = imageRef.current;
    if (state !== 'loading' || !image) return;
    let timer: number | undefined;
    function startTimer() {
      if (timer !== undefined) return;
      timer = window.setTimeout(() => {
        if (image && imageRef.current === image && !image.complete) setState('slow');
      }, 12000);
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) startTimer();
    }, { rootMargin: '100px' });
    if (observer) observer.observe(image);
    else startTimer();
    return () => {
      observer?.disconnect();
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [state, attempt]);

  return <>
    {/* A slow response is not an error. Keep the original request mounted until it settles. */}
    {state !== 'failed' && state !== 'retrying' && (
      <img ref={imageRef} key={attempt} src={src} alt={alt} loading="lazy" draggable={false} className={className}
        onLoad={event => { if (imageRef.current === event.currentTarget) setState('loaded'); }}
        onError={event => {
          if (imageRef.current !== event.currentTarget) return;
          setState(attempt === 0 && /^https?:\/\//i.test(src) ? 'retrying' : 'failed');
        }} />
    )}
    {!thumbnail && (state === 'failed' || state === 'slow' || state === 'retrying') && (
      <div className="w-full min-h-[180px] flex flex-col gap-3 items-center justify-center bg-gray-100 text-gray-500 text-sm"
        data-post-image-unavailable={state === 'failed' ? true : undefined} data-retry-attempt={attempt}>
        {state === 'failed'
          ? <span role="img" aria-label={labels.post_image_unavailable}>{labels.post_image_unavailable}</span>
          : <span role="status">{labels.post_image_loading}</span>}
        {src && state !== 'retrying' && (
          <button type="button" className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-gray-700 active:bg-gray-200"
            onClick={event => { event.stopPropagation(); setAttempt(value => value + 1); setState('loading'); }}>
            {labels.post_image_retry}
          </button>
        )}
      </div>
    )}
  </>;
}
