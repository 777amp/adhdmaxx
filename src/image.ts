import { HostError } from './errors.ts';

/** The bridge resolves every input via the same per-app grant checks as PDFKit.
 * Only a numeric slot reaches native overlay steps. */
export function imagePlan(method: string, value: Record<string, unknown>) {
  const invalid = (message: string): never => {
    throw new HostError('invalid', message);
  };
  if (method === 'image.filters') return { files: [], steps: [] };
  const files: unknown[] = [value.input];
  if (method === 'image.inspect') return { files, steps: [] };
  if (method !== 'image.process') return invalid('Unknown image operation');
  const quality = value.quality ?? 0.9;
  if (typeof quality !== 'number' || !Number.isFinite(quality) || quality < 0 || quality > 1) return invalid('Expected quality 0–1');
  const metadata = value.metadata ?? 'strip';
  if (metadata !== 'strip' && metadata !== 'preserve' && metadata !== 'removeGPS') return invalid('Unknown metadata policy');
  const chain = value.steps ?? [];
  if (!Array.isArray(chain)) return invalid('Expected image steps');
  if (chain.length > 24) throw new HostError('limit', 'Use up to 24 image steps');
  const steps = chain.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return invalid('Expected an image step');
    const { op, input, slot: _, ...options } = item;
    if (op === 'overlay') {
      if (files.length >= 5) throw new HostError('limit', 'Use up to four overlays');
      files.push(input);
      return { op, ...options, slot: files.length - 1 };
    }
    if (!['resize', 'thumbnail', 'crop', 'rotate', 'flip', 'adjust', 'filter', 'watermark'].includes(op)) return invalid('Unknown image step');
    return { op, ...options };
  });
  return { files, steps, quality, metadata };
}
