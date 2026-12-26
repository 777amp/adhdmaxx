import Constants from 'expo-constants';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Pressable, ScrollView, Switch } from 'react-native';
import { API_VERSION } from '../src/core';
import { load, update } from '../src/store';
import { CHECKS } from '../src/testing';
import { applyTheme, Row, Section, space, State } from '../src/ui';

export default function Settings() {
  const [grid, setGrid] = useState<boolean>();
  const [byName, setByName] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  useEffect(() => { load().then((l) => { setGrid(l.grid); setByName(!!l.byName); setTheme(l.theme); }, fail); }, []);
  const change = (next: boolean) => {
    setGrid(next);
    update((l) => ({ ...l, grid: next })).catch(fail);
  };
  const sort = (next: boolean) => {
    setByName(next);
    update((l) => ({ ...l, byName: next })).catch(fail);
  };
  const pickTheme = () =>
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Appearance', options: ['Cancel', 'System', 'Light', 'Dark'], cancelButtonIndex: 0 }, (i) => {
      if (!i) return;
      const next = ([undefined, 'light', 'dark'] as const)[i - 1];
      setTheme(next);
      applyTheme(next);
      update((l) => ({ ...l, theme: next })).catch(fail);
    });
  const themeName = theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'System';

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      {error ? <State error={error} /> : null}
      {grid === undefined ? (error ? null : <State loading />) : (
        <Section title="Appearance">
          <Pressable accessibilityRole="button" accessibilityLabel={`Theme, ${themeName}`} onPress={pickTheme}>
            <Row label="Theme" value={themeName} />
          </Pressable>
          <Row label="Grid layout"><Switch accessibilityLabel="Grid layout" value={grid} onValueChange={change} /></Row>
          <Row label="Sort by name"><Switch accessibilityLabel="Sort by name" value={byName} onValueChange={sort} /></Row>
        </Section>
      )}
      <Section title="Privacy">
        <Pressable accessibilityRole="button" onPress={() => router.push('/permissions')}>
          <Row label="Permissions" />
        </Pressable>
      </Section>
      <Section title="Testing">
        <Pressable accessibilityRole="button" onPress={() => router.push('/testing')}>
          <Row label="What to test" value={`${CHECKS.length} checks`} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/reference')}>
          <Row label="SDK reference" />
        </Pressable>
      </Section>
      <Section title="About">
        <Row label="Version" value={Constants.expoConfig?.version ?? ''} />
        <Row label="Host API" value={String(API_VERSION)} />
      </Section>
    </ScrollView>
  );
}
