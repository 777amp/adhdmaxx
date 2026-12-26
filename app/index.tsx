import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { load, update, type Library } from '../src/store';
import { Action, color, space } from '../src/ui';

export default function Home() {
  const [lib, setLib] = useState<Library>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  useFocusEffect(useCallback(() => { load().then(setLib, fail); }, []));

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
        ListHeaderComponent={error ? <Text style={{ color: color.danger, padding: space.m }}>{error}</Text> : undefined}
        ListEmptyComponent={lib ? <Text style={{ color: color.dim, padding: space.m }}>No mini-apps</Text> : error ? undefined : <ActivityIndicator />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" accessibilityHint="Runs the app. Hold to edit."
            onPress={() => router.push(`/run/${item.id}`)} onLongPress={() => router.push(`/edit/${item.id}`)}
            style={({ pressed }) => [
              { flex: 1, opacity: pressed ? 0.5 : 1, flexDirection: 'row', alignItems: 'center' },
              lib?.grid
                ? { maxWidth: '50%', minHeight: 96, padding: space.m, borderWidth: space.s / 2, borderColor: color.bg, backgroundColor: color.fill, borderRadius: 14 }
                : { minHeight: 52, marginLeft: space.m, borderBottomWidth: 0.5, borderColor: color.line },
            ]}>
            <View style={{ flex: 1 }}><Text style={{ color: color.text, fontSize: 17 }}>{item.name}</Text></View>
          </Pressable>
        )}
      />
    </>
  );
}
