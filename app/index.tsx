import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Share, View } from 'react-native';
import { copyApp, groups, newId, parseImport, visibleApps, WASM_SAMPLE, type MiniApp } from '../src/core';
import { decodeText, isZip, parseZip, ZIP_MAX, zipApp, type Pack } from '../src/pack';
import { load, remove, update, type Library } from '../src/store';
import { RELEASE } from '../src/testing';
import { Action, Item, space, State, useGrid } from '../src/ui';

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const all = groups(lib?.apps ?? []);
  const active = all.includes(group) ? group : '';
  const grid = useGrid(lib?.grid);
  const fail = (e: unknown) => setError(String(e));
  const refresh = useCallback(() => { load().then((l) => { setLib(l); setError(''); }, fail); }, []);
  useFocusEffect(refresh);
  // Once per release: show what to test.
  useEffect(() => {
    let unseen = false;
    update((l) => { unseen = l.seenTests !== RELEASE; return { ...l, seenTests: RELEASE }; })
      .then(() => { if (unseen) router.push('/testing'); }, fail);
  }, []);

  const add = async (pack: Pick<Pack, 'name' | 'code'> & Partial<Pack>) => {
    const id = newId();
    setLib(await update((l) => ({ ...l, apps: [...l.apps, { ...pack, id, storage: false }] })));
    router.push(`/edit/${id}`);
  };
  const importFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const file = picked.assets?.[0];
    if (!file) return;
    if ((file.size ?? 0) > ZIP_MAX) throw new Error('File is too large (limit 1 MB)');
    const bytes = await new File(file.uri).bytes();
    if (isZip(file.name, bytes)) return add(parseZip(bytes));
    // Checked before decoding, so other binaries get the file type message.
    if (!/\.(js|ts|json)$/i.test(file.name)) parseImport(file.name, '');
    await add(parseImport(file.name, decodeText(file.name, bytes)));
  };
  const importFailed = (e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e));
  const create = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Cancel', 'New script', 'Import file', 'WASM test'], cancelButtonIndex: 0 },
      (i) => {
        if (i === 1) add({ name: 'Untitled', code: "console.log('Hello');" }).catch(fail);
        if (i === 2) importFile().catch(importFailed);
        if (i === 3) add({ name: 'WASM test', code: WASM_SAMPLE }).catch(fail);
      },
    );
  const duplicate = (id: string) =>
    update((l) => ({ ...l, apps: copyApp(l.apps, id, newId()) })).then(setLib, fail);
  const confirmDelete = (app: MiniApp) =>
    Alert.alert(`Delete ${app.name}?`, 'Its stored data is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(app.id).then(refresh, fail) },
    ]);
  const pin = (id: string) =>
    update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)) })).then(setLib, fail);
  const exportZip = async (app: MiniApp) => {
    const out = new File(Paths.cache, `${app.name.replace(/[^\w .-]/g, '_') || 'app'}.zip`);
    out.create({ overwrite: true });
    out.write(zipApp(app));
    await Share.share({ url: out.uri });
  };
  const pickGroup = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Cancel', 'All', ...all], cancelButtonIndex: 0 }, (i) => {
      if (i) setGroup(i === 1 ? '' : all[i - 2]!);
    });
  const actions = (app: MiniApp) =>
    ActionSheetIOS.showActionSheetWithOptions(
      { title: app.name, options: ['Cancel', 'Edit', 'Duplicate', 'Share code', app.pinned ? 'Unpin' : 'Pin', 'Export .zip', 'Delete'], cancelButtonIndex: 0, destructiveButtonIndex: 6 },
      (i) => {
        if (i === 1) router.push(`/edit/${app.id}`);
        if (i === 2) duplicate(app.id);
        if (i === 3) Share.share({ title: app.name, message: app.code }).catch(fail);
        if (i === 4) pin(app.id);
        if (i === 5) exportZip(app).catch((e) => Alert.alert('Export failed', String(e)));
        if (i === 6) confirmDelete(app);
      },
    );

  return (
    <>
      <Stack.Screen options={{
        title: 'ADHDMaxx', headerLargeTitle: true,
        headerSearchBarOptions: {
          placeholder: 'Search', autoCapitalize: 'none',
          onChangeText: (e) => setQuery(e.nativeEvent.text), onCancelButtonPress: () => setQuery(''),
        },
        headerLeft: () => <Action title="Settings" icon="gearshape" onPress={() => router.push('/settings')} />,
        headerRight: () => <Action title="Add" icon="plus" onPress={create} />,
      }} />
      <FlatList
        key={grid ? 'grid' : 'list'}
        numColumns={grid ? 2 : 1}
        columnWrapperStyle={grid ? { gap: space.s } : undefined}
        contentContainerStyle={{ paddingHorizontal: space.m, gap: grid ? space.s : 0 }}
        keyboardDismissMode="on-drag"
        data={lib && visibleApps(lib.apps, query, !!lib.byName, active)}
        keyExtractor={(a) => a.id}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={error || all.length ? <View style={{ alignItems: 'flex-start' }}>
          {error ? <State error={error} retry={refresh} /> : null}
          {all.length ? <Action title={`Show: ${active || 'All'}`} onPress={pickGroup} /> : null}
        </View> : undefined}
        ListEmptyComponent={error ? undefined : <State loading={!lib} icon={lib ? (query ? 'magnifyingglass' : 'square.stack') : undefined} message={lib ? (query ? 'No matches' : 'No mini-apps. Tap + to add one.') : undefined} />}
        renderItem={({ item }) => (
          <Item title={item.name} pinned={item.pinned} grid={grid}
            onPress={() => router.push(`/run/${item.id}`)} onOptions={() => actions(item)} />
        )}
      />
    </>
  );
}
