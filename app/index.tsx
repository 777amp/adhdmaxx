import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Share } from 'react-native';
import { copyApp, IMPORT_MAX, newId, parseImport, visibleApps, type MiniApp } from '../src/core';
import { load, remove, update, type Library } from '../src/store';
import { Action, Item, space, State, useGrid } from '../src/ui';

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const grid = useGrid(lib?.grid);
  const fail = (e: unknown) => setError(String(e));
  const refresh = useCallback(() => { load().then((l) => { setLib(l); setError(''); }, fail); }, []);
  useFocusEffect(refresh);

  const add = async (name: string, code: string) => {
    const id = newId();
    setLib(await update((l) => ({ ...l, apps: [...l.apps, { id, name, code, storage: false }] })));
    router.push(`/edit/${id}`);
  };
  const importFile = async () => {
    const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    const file = picked.assets?.[0];
    if (!file) return;
    if ((file.size ?? 0) > IMPORT_MAX) throw new Error('File is too large');
    const app = parseImport(file.name, await new File(file.uri).text());
    await add(app.name, app.code);
  };
  const importFailed = (e: unknown) => Alert.alert('Import failed', e instanceof Error ? e.message : String(e));
  const create = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Cancel', 'New script', 'Import file'], cancelButtonIndex: 0 },
      (i) => {
        if (i === 1) add('Untitled', "console.log('Hello');").catch(fail);
        if (i === 2) importFile().catch(importFailed);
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
  const actions = (app: MiniApp) =>
    ActionSheetIOS.showActionSheetWithOptions(
      { title: app.name, options: ['Cancel', 'Edit', 'Duplicate', 'Share code', app.pinned ? 'Unpin' : 'Pin', 'Delete'], cancelButtonIndex: 0, destructiveButtonIndex: 5 },
      (i) => {
        if (i === 1) router.push(`/edit/${app.id}`);
        if (i === 2) duplicate(app.id);
        if (i === 3) Share.share({ title: app.name, message: app.code }).catch(fail);
        if (i === 4) pin(app.id);
        if (i === 5) confirmDelete(app);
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
        data={lib && visibleApps(lib.apps, query, !!lib.byName)}
        keyExtractor={(a) => a.id}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={error ? <State error={error} retry={refresh} /> : undefined}
        ListEmptyComponent={error ? undefined : <State loading={!lib} icon={lib ? (query ? 'magnifyingglass' : 'square.stack') : undefined} message={lib ? (query ? 'No matches' : 'No mini-apps. Tap + to add one.') : undefined} />}
        renderItem={({ item }) => (
          <Item title={item.name} pinned={item.pinned} grid={grid}
            onPress={() => router.push(`/run/${item.id}`)} onOptions={() => actions(item)} />
        )}
      />
    </>
  );
}
