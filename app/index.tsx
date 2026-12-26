import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList } from 'react-native';
import { load, update, type Library } from '../src/store';
import { Action, Item, State } from '../src/ui';

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  const refresh = useCallback(() => { load().then((l) => { setLib(l); setError(''); }, fail); }, []);
  useFocusEffect(refresh);

  const create = () => {
    const id = Date.now().toString(36);
    update((l) => ({ ...l, apps: [...l.apps, { id, name: 'Untitled', code: "console.log('Hello');", storage: false }] }))
      .then(() => router.push(`/edit/${id}`), fail);
  };
  const toggle = () => update((l) => ({ ...l, grid: !l.grid })).then(setLib, fail);

  return (
    <>
      <Stack.Screen options={{
        title: 'ADHDMaxx', headerLargeTitle: true,
        headerLeft: () => <Action title={lib?.grid ? 'List' : 'Grid'} onPress={toggle} />,
        headerRight: () => <Action title="New" onPress={create} />,
      }} />
      <FlatList
        key={lib?.grid ? 'grid' : 'list'}
        numColumns={lib?.grid ? 2 : 1}
        data={lib?.apps}
        keyExtractor={(a) => a.id}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={error ? <State error={error} retry={refresh} /> : undefined}
        ListEmptyComponent={error ? undefined : <State loading={!lib} message={lib ? 'No mini-apps' : undefined} />}
        renderItem={({ item }) => (
          <Item title={item.name} grid={lib?.grid}
            onPress={() => router.push(`/run/${item.id}`)} onLongPress={() => router.push(`/edit/${item.id}`)} />
        )}
      />
    </>
  );
}
