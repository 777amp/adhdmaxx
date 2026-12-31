/**
 * The library on disk: an index, `app:<id>` for what lists need, and `src:<id>` for code, files and the previous release.
 * Lists hold "light" apps. A light app never writes `src:`, so an unloaded app cannot overwrite its own code.
 */
export type Records = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  multiGet: (keys: string[]) => Promise<readonly (readonly [string, string | null])[]>;
  multiSet: (pairs: [string, string][]) => Promise<unknown>;
  multiRemove: (keys: string[]) => Promise<unknown>;
};
type Stored = { id: string; code: string; files?: Record<string, string>; previous?: { code: string; version?: string }; light?: boolean };
type Shelved = { apps: Stored[] };

const record = (id: string) => `app:${id}`;
const source = (id: string) => `src:${id}`;

function lighten<A extends Stored>(app: A): A {
  if (app.light) return app;
  const { files: _, previous, ...rest } = app;
  return { ...rest, code: '', light: true, ...(previous && { previous: { code: '', version: previous.version } }) } as unknown as A;
}

export function shelf<T extends Shelved>(
  records: Records,
  disk?: {
    save: (app: T['apps'][number]) => Promise<string>;
    read: (raw: string) => Promise<object>;
  },
) {
  type App = T['apps'][number];
  /** What is stored now. Apps are compared by identity, so callers replace an app and never mutate it. */
  let held: T | undefined;

  const save = async (next: T) => {
    const before = new Map(held?.apps.map((a) => [a.id, a]));
    const changed = next.apps.filter((a) => before.get(a.id) !== a);
    for (const a of changed)
      if (a.light && (!before.has(a.id) || a.code !== '' || a.files !== undefined || (a.previous && a.previous.code !== ''))) throw new Error(`App ${a.id} was changed before its code was loaded`);
    const full = changed.filter((a) => !a.light);
    // Code, then the app, then the index: an interrupted write never lists something that was not saved.
    if (full.length)
      await records.multiSet(
        await Promise.all(full.map(async (a): Promise<[string, string]> => [source(a.id), disk ? await disk.save(a) : JSON.stringify({ code: a.code, files: a.files, previous: a.previous })])),
      );
    if (changed.length) await records.multiSet(changed.map((a) => [record(a.id), JSON.stringify(lighten(a))]));
    await records.setItem('library', JSON.stringify({ ...next, apps: next.apps.map((a) => a.id) }));
    held = { ...next, apps: next.apps.map(lighten) };
    for (const a of next.apps) before.delete(a.id);
    if (before.size) await records.multiRemove([...before.keys()].flatMap((id) => [record(id), source(id)]));
  };

  const read = async (initial: T): Promise<T> => {
    if (held) return held;
    const raw = await records.getItem('library');
    if (raw === null) return initial;
    const index = JSON.parse(raw) as Omit<T, 'apps'> & { apps: (string | App)[] };
    let apps = index.apps as App[];
    // 0.63.3 and earlier kept every app inside the index.
    if (index.apps.every((a) => typeof a === 'string')) {
      const found = new Map(index.apps.length ? await records.multiGet((index.apps as string[]).map(record)) : []);
      apps = (index.apps as string[]).map((id) => {
        const text = found.get(record(id));
        // Failing keeps the index as it is; skipping the app would drop it on the next write.
        if (!text) throw new Error(`Saved app ${id} could not be read`);
        return JSON.parse(text) as App;
      });
      held = { ...index, apps: apps.filter((a) => a.light) } as unknown as T;
      if (apps.every((a) => a.light)) return held;
    }
    // Records that still carry their code (0.63.4 and earlier) are split once.
    await save({ ...index, apps } as unknown as T);
    return held!;
  };

  /** The app with its code, files and previous release. */
  const full = async (app: App): Promise<App> => {
    if (!app.light) return app;
    const [pair] = await records.multiGet([source(app.id)]);
    if (!pair?.[1]) throw new Error(`Saved code of app ${app.id} could not be read`);
    const { light: _, previous: __, ...meta } = app;
    return { ...meta, ...(disk ? await disk.read(pair[1]) : JSON.parse(pair[1])) } as App;
  };

  return { read, save, full };
}
