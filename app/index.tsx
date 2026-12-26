import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Share } from 'react-native';
import { copyApp, visibleApps, type MiniApp } from '../src/core';
import { load, remove, update, type Library } from '../src/store';
import { Action, Item, State } from '../src/ui';

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const fail = (e: unknown) => setError(String(e));
  const refresh = useCallback(() => { load().then((l) => { setLib(l); setError(''); }, fail); }, []);
  useFocusEffect(refresh);

  const create = () => {
    const id = Date.now().toString(36);
    update((l) => ({ ...l, apps: [...l.apps, { id, name: 'Untitled', code: "console.log('Hello');", storage: false }] }))
      .then(() => router.push(`/edit/${id}`), fail);
  };
  const duplicate = (id: string) =>
    update((l) => ({ ...l, apps: copyApp(l.apps, id, Date.now().toString(36)) })).then(setLib, fail);
  const confirmDelete = (app: MiniApp) =>
    Alert.alert(`Delete ${app.name}?`, 'Its stored data is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(app.id).then(refresh, fail) },
    ]);
  const actions = (app: MiniApp) =>
    ActionSheetIOS.showActionSheetWithOptions(
      { title: app.name, options: ['Cancel', 'Edit', 'Duplicate', 'Share code', 'Delete'], cancelButtonIndex: 0, destructiveButtonIndex: 4 },
      (i) => {
        if (i === 1) router.push(`/edit/${app.id}`);
        if (i === 2) duplicate(app.id);
        if (i === 3) Share.share({ title: app.name, message: app.code }).catch(fail);
        if (i === 4) confirmDelete(app);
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
        headerLeft: () => <Action title="Settings" onPress={() => router.push('/settings')} />,
        headerRight: () => <Action title="New" onPress={create} />,
      }} />
      <FlatList
        key={lib?.grid ? 'grid' : 'list'}
        numColumns={lib?.grid ? 2 : 1}
        data={lib && visibleApps(lib.apps, query, !!lib.byName)}
        keyExtractor={(a) => a.id}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={error ? <State error={error} retry={refresh} /> : undefined}
        ListEmptyComponent={error ? undefined : <State loading={!lib} message={lib ? (query ? 'No matches' : 'No mini-apps') : undefined} />}
        renderItem={({ item }) => (
          <Item title={item.name} grid={lib?.grid}
            onPress={() => router.push(`/run/${item.id}`)} onLongPress={() => actions(item)} />
        )}
      />
    </>
  );
}
