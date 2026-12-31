export function detectCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 860 || window.matchMedia('(pointer: coarse)').matches;
}

export function getEffectiveDpr(): number {
  if (typeof window === 'undefined') return 1;
  // Cap at 2 for razor-sharp rendering without wasting GPU fill rate on 3x/4x screens.
  return Math.min(window.devicePixelRatio || 1, 2);
}
