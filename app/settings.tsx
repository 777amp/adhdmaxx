import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { API_VERSION } from '../src/core';
import { load, update } from '../src/store';
import { color, font, size, space, State } from '../src/ui';

export default function Settings() {
  const [grid, setGrid] = useState<boolean>();
  const [byName, setByName] = useState(false);
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  useEffect(() => { load().then((l) => { setGrid(l.grid); setByName(!!l.byName); }, fail); }, []);
  const change = (next: boolean) => {
    setGrid(next);
    update((l) => ({ ...l, grid: next })).catch(fail);
  };
  const sort = (next: boolean) => {
    setByName(next);
    update((l) => ({ ...l, byName: next })).catch(fail);
  };
  const row = { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: size.row } as const;
  const text = [font.body, { color: color.text }];

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingHorizontal: space.m }}>
      <Stack.Screen options={{ title: 'Settings' }} />
      {error ? <State error={error} /> : null}
      {grid === undefined ? (error ? null : <State loading />) : (
        <>
          <View style={row}>
            <Text style={text}>Grid layout</Text>
            <Switch accessibilityLabel="Grid layout" value={grid} onValueChange={change} />
          </View>
          <View style={row}>
            <Text style={text}>Sort by name</Text>
            <Switch accessibilityLabel="Sort by name" value={byName} onValueChange={sort} />
          </View>
        </>
      )}
      <View style={row}><Text style={text}>Version</Text><Text style={[font.body, { color: color.dim }]}>{Constants.expoConfig?.version}</Text></View>
      <View style={row}><Text style={text}>Host API</Text><Text style={[font.body, { color: color.dim }]}>{API_VERSION}</Text></View>
    </ScrollView>
  );
}
