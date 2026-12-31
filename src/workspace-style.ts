/** Preserve a minimum tile width at compact widths and larger text sizes. */
export function launcherMetrics(width: number, layout: string, fontScale: number, iconSize?: 'small' | 'large', density?: 'roomy' | 'tight') {
  const list = layout === 'dense' || layout === 'list' || layout === 'grouped' || fontScale > 1.3;
  if (list) return { columns: 1, side: 36, grid: false };
  const preferred = density === 'roomy' ? 3 : density === 'tight' || layout === 'compact' ? 5 : 4;
  const columns = Math.max(2, Math.min(preferred, Math.floor((width - 24 + 8) / (preferred === 5 ? 64 : 76))));
  const available = (width - 24 - (columns - 1) * 8) / columns;
  const base = (layout === 'compact' ? 48 : 62) * (iconSize === 'small' ? 0.82 : iconSize === 'large' ? 1.15 : 1);
  return { columns, side: Math.round(Math.max(40, Math.min(base, available - 4))), grid: true };
}
