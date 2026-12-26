import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, PlatformColor, Share, View } from 'react-native';
import { copyApp, fromTemplate, groups, newId, visibleApps, WASM_SAMPLE, type MiniApp } from '../src/core';
import { inspect, rollback, versionName } from '../src/install';
import { installPicked } from '../src/install-flow';
import { clearNotifications } from '../src/notify';
import { notifier } from '../src/system';
import { decodeText, ZIP_MAX, zipApp, type Pack } from '../src/pack';
import { load, remove, update, type Library } from '../src/store';
import { RELEASE } from '../src/testing';
import { Action, Item, Row, size, space, State, useGrid } from '../src/ui';
import { activeWorkspace, arrange, FILE_MAX, HOME, importWorkspace, members, moved, rows, saveWorkspace, workspaces, type Accent, type Workspace } from '../src/workspaces';

const ACCENT: Record<Accent, ReturnType<typeof PlatformColor>> = {
  blue: PlatformColor('systemBlue'), purple: PlatformColor('systemPurple'), pink: PlatformColor('systemPink'),
  orange: PlatformColor('systemOrange'), green: PlatformColor('systemGreen'),
};

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [reordering, setReordering] = useState(false);
  const ws = lib ? activeWorkspace(lib) : undefined;
  const inside = lib && ws ? members(lib.apps, ws) : [];
  const all = groups(inside);
  const active = all.includes(group) ? group : '';
  const layout = ws?.layout ?? 'list';
  // Very large text falls back to the list.
  const grid = useGrid(layout !== 'list');
  const shown = ws ? arrange(visibleApps(inside, query, false, active), ws) : [];
  const canReorder = !!ws && !ws.byName && !query && !active && shown.length > 1;
  const sorting = reordering && canReorder;
  const columns = !grid || sorting ? 1 : layout === 'compact' ? 3 : 2;
  const lines = rows(shown, columns, layout === 'dashboard' && !sorting ? ws?.wide : []);
  const fail = (e: unknown) => setError(String(e));
  const refresh = useCallback(() => { load().then((l) => { setLib(l); setError(''); }, fail); }, []);
  useFocusEffect(refresh);
  // Once per release: show what to test.
  useEffect(() => {
    let unseen = false;
    update((l) => { unseen = l.seenTests !== RELEASE; return { ...l, seenTests: RELEASE }; })
      .then(() => { if (unseen) router.push('/testing'); }, fail);
  }, []);

  /** A new app also joins the open workspace's collection. */
  const join = (l: Library, id: string) => {
    const w = activeWorkspace(l);
    return w.apps ? saveWorkspace(l, { ...w, apps: [...w.apps, id] }) : l;
  };
  /** Changes the open workspace. */
  const change = (patch: (w: Workspace) => Partial<Workspace>) =>
    update((l) => { const w = activeWorkspace(l); return saveWorkspace(l, { ...w, ...patch(w) }); }).then(setLib, fail);
  const open = (id: string) => update((l) => ({ ...l, active: id })).then((l) => { setLib(l); setGroup(''); setReordering(false); }, fail);
  const createWorkspace = () =>
    Alert.prompt('New workspace', undefined, (name) => {
      const id = newId();
      update((l) => ({ ...saveWorkspace(l, { id, name: name.trim(), apps: [], layout: 'list' }), active: id }))
        .then((l) => { setLib(l); router.push(`/workspace?id=${id}`); }, (e) => Alert.alert('Not created', e instanceof Error ? e.message : String(e)));
    });
  const pickWorkspace = () => {
    const list = workspaces(lib!);
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Workspaces', options: ['Cancel', ...list.map((w) => w.name), 'New workspace', 'Import workspace', 'Workspace settings'], cancelButtonIndex: 0 }, (i) => {
      if (!i) return;
      if (i <= list.length) open(list[i - 1]!.id);
      else if (i === list.length + 1) createWorkspace();
      else if (i === list.length + 2) importSpace().catch((e) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e)));
      else router.push(`/workspace?id=${ws!.id}`);
    });
  };
  const importSpace = async () => {
    const file = (await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true })).assets?.[0];
    if (!file) return;
    if ((file.size ?? 0) > FILE_MAX) throw new Error('Workspace file is too large');
    const text = decodeText(file.name, await new File(file.uri).bytes());
    let missing: string[] = [];
    setLib(await update((l) => { const r = importWorkspace(l, text, newId()); missing = r.missing; return r.lib; }));
    setGroup(''); setReordering(false);
    if (missing.length) Alert.alert('Some apps are not installed', missing.join(', '));
  };
  const add = async (pack: Pick<Pack, 'name' | 'code'> & Partial<Pack> & { devMode?: boolean }) => {
    const id = newId();
    setLib(await update((l) => join({ ...l, apps: [...l.apps, { ...pack, id, storage: false }] }, id)));
    router.push(`/edit/${id}`);
  };
  const importFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const file = picked.assets?.[0];
    if (!file) return;
    if ((file.size ?? 0) > ZIP_MAX) throw new Error('File is too large (limit 1 MB)');
    const done = await installPicked(inspect(file.name, await new File(file.uri).bytes()), join);
    if (!done) return;
    setLib(done.library);
    router.push(`/edit/${done.app.id}`);
  };
  const importFailed = (e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e));
  const pickTemplate = () => {
    const list = lib!.apps.filter((x) => x.template);
    if (!list.length) return Alert.alert('No templates yet', 'Hold a mini-app and choose Use as template.');
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Templates', options: ['Cancel', ...list.map((t) => t.name)], cancelButtonIndex: 0 }, (i) => {
      if (!i) return;
      const next = newId();
      update((l) => join({ ...l, apps: fromTemplate(l.apps, list[i - 1]!.id, next) }, next))
        .then((l) => { setLib(l); router.push(`/edit/${next}`); }, fail);
    });
  };
  const create = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Cancel', 'New script', 'From template', 'Import file', 'WASM test'], cancelButtonIndex: 0 },
      (i) => {
        if (i === 1) add({ name: 'Untitled', code: "console.log('Hello');", devMode: true }).catch(fail);
        if (i === 2) pickTemplate();
        if (i === 3) importFile().catch(importFailed);
        if (i === 4) add({ name: 'WASM test', code: WASM_SAMPLE, devMode: true }).catch(fail);
      },
    );
  const duplicate = (id: string) => {
    const next = newId();
    update((l) => join({ ...l, apps: copyApp(l.apps, id, next) }, next)).then(setLib, fail);
  };
  const confirmDelete = (app: MiniApp) =>
    Alert.alert(`Uninstall ${app.name}?`, 'Its stored data is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Uninstall', style: 'destructive', onPress: () => remove(app.id).then(refresh, fail) },
    ]);
  const pin = (id: string) =>
    update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)) })).then(setLib, fail);
  const replace = (id: string, next: (a: MiniApp) => MiniApp) =>
    update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? next(a) : a)) })).then(setLib, fail);
  const setActive = (app: MiniApp) => {
    replace(app.id, (a) => ({ ...a, disabled: !a.disabled }));
    if (!app.disabled) clearNotifications(notifier, app.id).catch(fail);
  };
  const exportZip = async (app: MiniApp) => {
    const out = new File(Paths.cache, `${app.name.replace(/[^\w .-]/g, '_') || 'app'}.zip`);
    out.create({ overwrite: true });
    out.write(zipApp({ ...app, packageId: app.packageId ?? app.id }));
    await Share.share({ url: out.uri });
  };
  const pickGroup = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Cancel', 'All', ...all], cancelButtonIndex: 0 }, (i) => {
      if (i) setGroup(i === 1 ? '' : all[i - 2]!);
    });
  const toggle = (list: string[] = [], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const actions = (app: MiniApp) => {
    const choices: [string, () => void][] = [
      ['Edit', () => router.push(`/edit/${app.id}`)],
      ['Duplicate', () => duplicate(app.id)],
      ['Share code', () => { Share.share({ title: app.name, message: app.code }).catch(fail); }],
      [app.pinned ? 'Unpin' : 'Pin', () => { pin(app.id); }],
      ['Export .zip', () => { exportZip(app).catch((e) => Alert.alert('Export failed', String(e))); }],
    ];
    if (layout === 'dashboard') choices.push([ws?.wide?.includes(app.id) ? 'Small tile' : 'Wide tile', () => { change((w) => ({ wide: toggle(w.wide, app.id) })); }]);
    if (ws?.apps) choices.push(['Remove from workspace', () => { change((w) => ({ apps: w.apps!.filter((x) => x !== app.id) })); }]);
    if (app.previous) choices.push([`Roll back to ${versionName(app.previous.version)}`, () => { replace(app.id, rollback); }]);
    choices.push([app.template ? 'Remove from templates' : 'Use as template', () => { replace(app.id, (a) => ({ ...a, template: !a.template })); }]);
    choices.push([app.disabled ? 'Activate' : 'Deactivate', () => setActive(app)]);
    choices.push(['Uninstall', () => confirmDelete(app)]);
    ActionSheetIOS.showActionSheetWithOptions(
      { title: app.name, options: ['Cancel', ...choices.map(([name]) => name)], cancelButtonIndex: 0, destructiveButtonIndex: choices.length },
      (i) => choices[i - 1]?.[1](),
    );
  };

  return (
    <>
      <Stack.Screen options={{
        title: ws && ws.id !== HOME ? ws.name : 'ADHDMaxx', headerLargeTitle: true,
        headerSearchBarOptions: {
          placeholder: 'Search', autoCapitalize: 'none',
          onChangeText: (e) => setQuery(e.nativeEvent.text), onCancelButtonPress: () => setQuery(''),
        },
        headerLeft: () => <Action title="Settings" icon="gearshape" onPress={() => router.push('/settings')} />,
        headerRight: () => <Action title="Add" icon="plus" onPress={create} />,
      }} />
      <FlatList
        contentContainerStyle={{ paddingHorizontal: space.m, gap: columns > 1 ? space.s : 0 }}
        keyboardDismissMode="on-drag"
        data={lines}
        keyExtractor={(row) => row[0]!.id}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={lib ? <View>
          {error ? <State error={error} retry={refresh} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
            <Action title={`Workspace: ${ws!.name}`} onPress={pickWorkspace} />
            {all.length ? <Action title={`Show: ${active || 'All'}`} onPress={pickGroup} /> : null}
            {canReorder ? <Action title={sorting ? 'Done' : 'Reorder'} onPress={() => setReordering((v) => !v)} /> : null}
          </View>
        </View> : error ? <State error={error} retry={refresh} /> : undefined}
        ListEmptyComponent={error ? undefined : <State loading={!lib} icon={lib ? (query ? 'magnifyingglass' : 'square.stack') : undefined} message={lib ? (query ? 'No matches' : ws?.apps ? 'Tap + to add a mini-app, or pick apps in Workspace settings.' : 'No mini-apps. Tap + to add one.') : undefined} />}
        renderItem={({ item: row }) => sorting ? (
          <Row label={row[0]!.name}>
            <View style={{ flexDirection: 'row', gap: space.s, minHeight: size.touch }}>
              <Action title={`Move ${row[0]!.name} up`} icon="arrow.up" onPress={() => { change(() => ({ order: moved(shown, row[0]!.id, -1) })); }} />
              <Action title={`Move ${row[0]!.name} down`} icon="arrow.down" onPress={() => { change(() => ({ order: moved(shown, row[0]!.id, 1) })); }} />
            </View>
          </Row>
        ) : (
          <View style={{ flexDirection: 'row', gap: space.s }}>
            {row.map((item) => (
              <Item key={item.id} title={item.name} pinned={item.pinned} off={item.disabled} grid={grid} tint={ACCENT[ws!.accent ?? 'blue']}
                onPress={() => router.push(`/run/${item.id}`)} onOptions={() => actions(item)} />
            ))}
            {/* Keeps a short last row the same width as the others. */}
            {Array.from({ length: layout === 'dashboard' && ws?.wide?.includes(row[0]!.id) ? 0 : columns - row.length }, (_, i) => <View key={i} style={{ flex: 1 }} />)}
          </View>
        )}
      />
    </>
  );
}
