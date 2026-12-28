/** Pure parts of the saved-data browser (P-L03). */

/** One level of `host.fs` paths: its folders with file counts, then its files. */
export function level(paths: string[], dir: string) {
  const prefix = dir ? `${dir}/` : '';
  const folders = new Map<string, number>();
  const files: string[] = [];
  for (const path of paths) {
    if (!path.startsWith(prefix)) continue;
    const [head, ...rest] = path.slice(prefix.length).split('/');
    if (rest.length) folders.set(head!, (folders.get(head!) ?? 0) + 1);
    else files.push(head!);
  }
  return { folders: [...folders].map(([name, count]) => ({ name, path: prefix + name, count })), files: files.map((name) => ({ name, path: prefix + name })) };
}

export const quoteName = (name: string) => `"${name.replace(/"/g, '""')}"`;

export const asText = (value: unknown) => (typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? 'null'));

export const exportName = (name: string) => name.replace(/[^\w.-]+/g, '_').slice(-100) || 'data';
