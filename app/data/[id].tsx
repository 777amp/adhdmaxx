import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, Share, Text } from 'react-native';
import { asText, expandFileSelection, exportName, level, quoteName, readWhole, zipFiles } from '../../src/data-browse';
import { dbCall, type Result } from '../../src/db';
import { sqlBridge } from '../../src/db-native';
import { clearState, fsCall, load, loadState, secrets, storageCall } from '../../src/store';
import { Action, color, confirmDestructive, font, Row, Section, space, State } from '../../src/ui';

type Item = { type: 'folder' | 'file' | 'storage' | 'kv' | 'table' | 'state'; name: string };
type View = { files: string[]; keys: string[]; tables: string[]; kv: string[]; secrets: string[]; state: unknown; text: string };

/** Routes carry an index into this list, so keys and paths are never URL encoded. */
const picks: Item[] = [];
const SHOWN = 200;
const PREVIEW = 20_000;

const sql = (app: string, text: string, params: unknown[] = []) => dbCall(sqlBridge, app, 'sql.query', '', { sql: text, params }) as Promise<Result>;

async function read(app: string, item?: Item) {
  if (item?.type === 'storage') return storageCall(app, 'storage.get', item.name);
  if (item?.type === 'file') return readWhole((method, value) => fsCall(app, method, item.name, value));
  if (item?.type === 'kv') return dbCall(sqlBridge, app, 'kv.get', item.name);
  if (item?.type === 'table') return (await sql(app, `SELECT * FROM ${quoteName(item.name)}`)).rows;
  return loadState(app);
}

async function gather(app: string, item?: Item): Promise<View> {
  const view: View = { files: [], keys: [], tables: [], kv: [], secrets: [], state: null, text: '' };
  if (item && item.type !== 'folder') {
    // A preview reads only the start of a file, however large it is.
    const value =
      item.type === 'table'
        ? (await sql(app, `SELECT * FROM ${quoteName(item.name)} LIMIT 50`)).rows
        : item.type === 'file'
          ? await fsCall(app, 'fs.read', item.name, { offset: 0, length: PREVIEW + 1 })
          : await read(app, item);
    return { ...view, text: asText(value) };
  }
  view.files = (await fsCall(app, 'fs.list', '')) as string[];
  if (item) return view;
  view.keys = (await storageCall(app, 'storage.keys', '')) as string[];
  view.secrets = (await secrets(app, 'secrets.list', '')) as string[];
  view.state = await loadState(app);
  if (sqlBridge) {
    const names = (await sql(app, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")).rows.map((r) => String(r.name));
    view.tables = names.filter((n) => n !== '_kv' && !n.startsWith('sqlite_'));
    if (names.includes('_kv')) view.kv = (await dbCall(sqlBridge, app, 'kv.keys', '')) as string[];
  }
  return view;
}

async function drop(app: string, item: Item) {
  if (item.type === 'storage') await storageCall(app, 'storage.remove', item.name);
  else if (item.type === 'file') await fsCall(app, 'fs.remove', item.name);
  else if (item.type === 'kv') await dbCall(sqlBridge, app, 'kv.remove', item.name);
  else if (item.type === 'table') await sql(app, `DROP TABLE ${quoteName(item.name)}`);
  else if (item.type === 'state') await clearState(app);
  else for (const path of (await fsCall(app, 'fs.list', '')) as string[]) if (path.startsWith(`${item.name}/`)) await fsCall(app, 'fs.remove', path);
}

/** Everything the app saved. Secrets and permissions stay. */
async function dropAll(app: string) {
  for (const key of (await storageCall(app, 'storage.keys', '')) as string[]) await storageCall(app, 'storage.remove', key);
  for (const path of (await fsCall(app, 'fs.list', '')) as string[]) await fsCall(app, 'fs.remove', path);
  await sqlBridge?.remove(app);
  await clearState(app);
}

export default function Data() {
  const { id, at } = useLocalSearchParams<{ id: string; at?: string }>();
  const item = at === undefined ? undefined : picks[Number(at)];
  return <InstallationData key={JSON.stringify([id, at])} id={id} item={item} />;
}

function InstallationData({ id, item }: { id: string; item: Item | undefined }) {
  const folder = item?.type === 'folder' ? item.name : '';
  const [view, setView] = useState<View>();
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [all, setAll] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const fail = useCallback((e: unknown) => Alert.alert('Data', e instanceof Error ? e.message : String(e)), []);
  const refresh = useCallback(() => {
    load().then((l) => setName(l.apps.find((a) => a.id === id)?.name ?? ''), fail);
    gather(id, item).then(
      (v) => {
        setView(v);
        setError('');
      },
      (e) => setError(e instanceof Error ? e.message : String(e)),
    );
  }, [id, item, fail]);
  useFocusEffect(refresh);

  const open = (next: Item) => router.push({ pathname: '/data/[id]', params: { id, at: String(picks.push(next) - 1) } });
  const save = async (target: Item) => {
    const out = new File(Paths.cache, exportName(target.type === 'file' ? target.name.split('/').pop()! : `${target.name}.json`));
    out.create({ overwrite: true });
    const value = await read(id, target);
    out.write(target.type === 'file' ? asText(value) : (JSON.stringify(value, null, 2) ?? 'null'));
    await Share.share({ url: out.uri });
  };
  const copy = async (target: Item) => {
    // Read again so Copy contents includes everything omitted by the preview.
    await Clipboard.setStringAsync(asText(await read(id, target)));
  };
  const download = async (paths: string[]) => {
    const filesToDownload = expandFileSelection(paths, view?.files ?? []);
    if (!filesToDownload.length) return;
    if (filesToDownload.length === 1) {
      await save({ type: 'file', name: filesToDownload[0]! });
    } else {
      const contents: Record<string, string> = {};
      for (const path of filesToDownload) contents[path] = asText(await read(id, { type: 'file', name: path }));
      const out = new File(Paths.cache, `${exportName(`${name || 'app'}-files`)}.zip`);
      out.create({ overwrite: true });
      out.write(zipFiles(contents));
      await Share.share({ url: out.uri });
    }
    setSelected([]);
    setSelecting(false);
  };
  const toggle = (path: string) => setSelected((current) => (current.includes(path) ? current.filter((p) => p !== path) : [...current, path]));
  const remove = (target: Item) =>
    confirmDestructive(`Delete ${target.name}?`, 'This cannot be undone.', 'Delete', () => {
      drop(id, target).then(() => router.back(), fail);
    });
  const list = (title: string, type: Item['type'], names: string[]) =>
    names.length ? (
      <Section title={title}>
        {(all ? names : names.slice(0, SHOWN)).map((n) => (
          <Row key={n} label={n} icon={type === 'storage' ? 'key' : 'cylinder'} onPress={() => open({ type, name: n })} />
        ))}
      </Section>
    ) : null;

  const files = level(view?.files ?? [], folder);
  const downloadPaths = expandFileSelection(selected, view?.files ?? []);
  const hidden = view && !all && [view.keys, view.kv, view.tables, files.files].some((l) => l.length > SHOWN);
  const empty = view && ![view.files, view.keys, view.tables, view.kv, view.secrets].some((l) => l.length) && view.state === null;

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.m }}>
      <Stack.Screen options={{ title: item ? item.name.split('/').pop()! : name || 'Data' }} />
      {error ? <State error={error} retry={refresh} /> : !view ? <State loading /> : null}
      {view && item && item.type !== 'folder' ? (
        <>
          <Text selectable style={[font.code, { color: color.text }]}>
            {view.text.slice(0, PREVIEW)}
          </Text>
          {view.text.length > PREVIEW || item.type === 'table' ? (
            <Text style={[font.caption, { color: color.dim }]}>
              {item.type === 'table' ? 'First 50 rows. Export and Copy contents have all of them.' : 'Preview cut. Export and Copy contents have all of it.'}
            </Text>
          ) : null}
          <Action title="Copy contents" onPress={() => copy(item).catch(fail)} />
          <Action title={item.type === 'file' ? 'Download' : 'Export'} onPress={() => save(item).catch(fail)} />
          <Action title="Delete" danger onPress={() => remove(item)} />
        </>
      ) : null}
      {view && (!item || item.type === 'folder') ? (
        <>
          {!item && view.files.length ? <Action title={`Download all files (${view.files.length})`} onPress={() => download(view.files).catch(fail)} /> : null}
          {item?.type === 'folder' && view.files.some((path) => path.startsWith(`${folder}/`)) ? <Action title="Download folder" onPress={() => download([folder]).catch(fail)} /> : null}
          {view.files.length ? (
            <>
              <Action
                title={selecting ? 'Cancel selection' : 'Select files'}
                onPress={() => {
                  setSelecting((current) => !current);
                  setSelected([]);
                }}
              />
              {selecting && downloadPaths.length ? (
                <Action title={`Download ${downloadPaths.length} file${downloadPaths.length === 1 ? '' : 's'}`} onPress={() => download(selected).catch(fail)} />
              ) : null}
            </>
          ) : null}
          {files.folders.length || files.files.length ? (
            <Section title={folder || 'Files'} footer={selecting ? 'Tap files or folders to select them. Multiple files download as a ZIP.' : undefined}>
              {files.folders.map((f) => (
                <Row
                  key={f.path}
                  label={f.name}
                  icon="folder.fill"
                  tile="systemBlue"
                  value={String(f.count)}
                  selected={selecting ? selected.includes(f.path) : undefined}
                  onPress={() => (selecting ? toggle(f.path) : open({ type: 'folder', name: f.path }))}
                />
              ))}
              {(all ? files.files : files.files.slice(0, SHOWN)).map((f) => (
                <Row
                  key={f.path}
                  label={f.name}
                  icon="doc.fill"
                  selected={selecting ? selected.includes(f.path) : undefined}
                  onPress={() => (selecting ? toggle(f.path) : open({ type: 'file', name: f.path }))}
                />
              ))}
            </Section>
          ) : null}
          {item ? (
            <Action title="Delete folder" danger onPress={() => remove(item)} />
          ) : (
            <>
              {list('Storage', 'storage', view.keys)}
              {list('Database tables', 'table', view.tables)}
              {list('Key-value', 'kv', view.kv)}
              {view.state !== null ? (
                <Section title="Recovery">
                  <Row label="Saved run state" onPress={() => open({ type: 'state', name: 'Run state' })} />
                </Section>
              ) : null}
              {view.secrets.length ? (
                <Section title="Secrets" footer="Names only. Values stay in the keychain.">
                  {view.secrets.map((s) => (
                    <Row key={s} label={s}>
                      <Action
                        title="Delete"
                        danger
                        onPress={() => confirmDestructive(`Delete ${s}?`, 'This cannot be undone.', 'Delete', () => secrets(id, 'secrets.remove', s).then(refresh, fail))}
                      />
                    </Row>
                  ))}
                </Section>
              ) : null}
              {empty ? <State icon="externaldrive" message="Nothing saved yet." /> : null}
              {!empty ? (
                <Action
                  title="Delete all data"
                  danger
                  onPress={() => confirmDestructive(`Delete all data of ${name}?`, 'Storage, files and databases. Secrets and permissions stay.', 'Delete', () => dropAll(id).then(refresh, fail))}
                />
              ) : null}
            </>
          )}
          {hidden ? <Action title="Show all" onPress={() => setAll(true)} /> : null}
        </>
      ) : null}
    </ScrollView>
  );
}
