/** Preserve a minimum tile width at compact widths and larger text sizes. */
export function launcherMetrics(width: number, layout: string, fontScale: number) {
  const list = layout === 'list' || layout === 'grouped' || fontScale > 1.3;
  if (list) return { columns: 1, side: 36, grid: false };
  const preferred = layout === 'compact' ? 5 : 4;
  const columns = Math.max(2, Math.min(preferred, Math.floor((width - 24 + 8) / (layout === 'compact' ? 64 : 76))));
  const available = (width - 24 - (columns - 1) * 8) / columns;
  return { columns, side: Math.min(layout === 'compact' ? 48 : 62, Math.max(44, Math.floor(available - 8))), grid: true };
}
