/** Checks the size on disk before loading: a picker may not report one. */
export async function readCapped(file: { size: number | null; bytes(): Promise<Uint8Array> }, max: number, message: string): Promise<Uint8Array> {
  if ((file.size ?? 0) > max) throw new Error(message);
  const bytes = await file.bytes();
  if (bytes.length > max) throw new Error(message);
  return bytes;
}
