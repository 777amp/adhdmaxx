/** The library as one index record plus one record per app, so a change writes only the apps it touched. */
export type Records = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  multiGet: (keys: string[]) => Promise<readonly (readonly [string, string | null])[]>;
  multiSet: (pairs: [string, string][]) => Promise<unknown>;
  multiRemove: (keys: string[]) => Promise<unknown>;
};
type Shelved = { apps: { id: string }[] };

const record = (id: string) => `app:${id}`;

export function shelf<T extends Shelved>(records: Records) {
  /** What is stored now. Apps are compared by identity, so callers replace an app and never mutate it. */
  let held: T | undefined;

  const save = async (next: T) => {
    const before = new Map(held?.apps.map((a) => [a.id, a]));
    const changed = next.apps.filter((a) => before.get(a.id) !== a);
    // Apps first, then the index: an interrupted write never lists an app that was not saved.
    if (changed.length) await records.multiSet(changed.map((a) => [record(a.id), JSON.stringify(a)]));
    await records.setItem('library', JSON.stringify({ ...next, apps: next.apps.map((a) => a.id) }));
    held = next;
    for (const a of next.apps) before.delete(a.id);
    if (before.size) await records.multiRemove([...before.keys()].map(record));
  };

  const read = async (initial: T): Promise<T> => {
    if (held) return held;
    const raw = await records.getItem('library');
    if (raw === null) return initial;
    const index = JSON.parse(raw) as Omit<T, 'apps'> & { apps: (string | T['apps'][number])[] };
    // 0.63 and earlier kept every app inside the index.
    if (index.apps.some((a) => typeof a !== 'string')) {
      await save(index as unknown as T);
      return held!;
    }
    const found = new Map(index.apps.length ? await records.multiGet((index.apps as string[]).map(record)) : []);
    const apps = (index.apps as string[]).map((id) => {
      const text = found.get(record(id));
      // Failing keeps the index as it is; skipping the app would drop it on the next write.
      if (!text) throw new Error(`Saved app ${id} could not be read`);
      return JSON.parse(text) as T['apps'][number];
    });
    held = { ...index, apps } as unknown as T;
    return held;
  };

  return { read, save };
}
