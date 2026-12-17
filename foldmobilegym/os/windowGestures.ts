/** Coordinates are physical CSS pixels relative to the displayed device, not its native panel. */
export function classifyBottomGesture(dx: number, up: number, width: number, height: number, unfolded: boolean, coverFloating = false) {
  if (!unfolded) {
    // Keep a committed diagonal until the user pulls back toward the start.
    if (coverFloating && dx >= Math.min(30, width * 0.065) && up >= Math.min(40, height * 0.06)) return 'floating' as const;
    return up >= Math.min(80, height * 0.12) && dx >= Math.min(60, width * 0.13) && dx >= up * 0.38
      ? 'floating' as const : 'vertical' as const;
  }
  const diagonal = up >= Math.min(110, height * 0.16)
    && Math.abs(dx) >= Math.min(90, width * 0.18)
    && Math.abs(dx) >= up * 0.38;
  if (diagonal && dx > 0) return 'floating' as const;
  if (diagonal && dx < 0) return 'split' as const;
  return 'vertical' as const;
}

/** Start tracking either diagonal before release, ignoring small pointer jitter. */
export function previewBottomGesture(dx: number, up: number, width: number, height: number, unfolded: boolean, coverFloating = false) {
  const committed = classifyBottomGesture(dx, up, width, height, unfolded, coverFloating);
  if (committed !== 'vertical') return committed;
  const slop = Math.min(8, width * 0.02, height * 0.02);
  if (up <= slop || Math.abs(dx) <= slop || Math.abs(dx) < up * 0.38) return 'vertical' as const;
  if (dx > 0) return 'floating' as const;
  return unfolded ? 'split' as const : 'vertical' as const;
}

export type FloatingBounds = { x: number; y: number; width: number; height: number };
export const DEFAULT_FLOATING_BOUNDS: FloatingBounds = { x: 0.61, y: 0.08, width: 0.36, height: 0.56 };
export const COVER_FLOATING_BOUNDS: FloatingBounds = { x: 0.38, y: 0.09, width: 0.58, height: 0.45 };
export function clampFloatingBounds(bounds: FloatingBounds): FloatingBounds {
  const finite = (n: number, fallback: number) => Number.isFinite(n) ? n : fallback;
  const width = Math.max(0.32, Math.min(0.92, finite(bounds.width, DEFAULT_FLOATING_BOUNDS.width)));
  const height = Math.max(0.35, Math.min(0.88, finite(bounds.height, DEFAULT_FLOATING_BOUNDS.height)));
  return { width, height,
    x: Math.max(0, Math.min(1 - width, finite(bounds.x, DEFAULT_FLOATING_BOUNDS.x))),
    y: Math.max(0.04, Math.min(0.96 - height, finite(bounds.y, DEFAULT_FLOATING_BOUNDS.y))),
  };
}

/** Keep the app at its full layout size while the finger is down. */
export function floatingCardPresentation(dxRatio: number, upRatio: number) {
  const right = Math.max(0, dxRatio);
  const up = Math.max(0, upRatio);
  const progress = Math.min(1, (up + Math.min(right, up)) / 0.72);
  const shrink = 0.3 * progress;
  return {
    x: Math.min(right, shrink),
    y: Math.min(up * 0.18, shrink),
    scale: 1 - shrink,
    radius: 24 * progress,
  };
}

/** Reference-informed presentation, not a second app viewport or native-pixel claim.
 * The original app surface keeps its width/height; only its compositor transform changes.
 */
export function splitCardPresentation(dxRatio: number, upRatio: number, parked = false) {
  const safe = (value: number) => Number.isFinite(value) ? value : 0;
  const progress = parked ? 1 : Math.max(0, Math.min(1, Math.max(-safe(dxRatio) / 0.28, safe(upRatio) / 0.27)));
  // The held surface is smaller; after release it grows while sliding to its parked edge.
  const scale = parked ? 0.91 : 1 - 0.22 * progress;
  return {
    x: parked ? 0.048 - scale : Math.max(0.048 - scale, Math.min(0, safe(dxRatio))),
    y: (parked ? 0.04 : 0.025) * progress,
    scale,
    radius: 28 * progress,
  };
}
