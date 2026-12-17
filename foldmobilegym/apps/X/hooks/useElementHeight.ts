import { useLayoutEffect, useState, type RefObject } from 'react';

export function useElementHeight(ref: RefObject<HTMLElement | null>, initial = 0): number {
  const [height, setHeight] = useState(initial);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      // The simulator scales the screen with a transform. List offsets use unscaled CSS pixels.
      // Inactive tabs are display:none, so keep the last measurement until visible again.
      const layoutHeight = el.offsetHeight;
      if (layoutHeight > 0) setHeight(layoutHeight);
    };

    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const resizeObserver = new ResizeObserver(update);
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, [ref]);

  return height;
}
