import { router } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import { load, remove, update } from '../src/store';
import { CHECKS, type Check } from '../src/testing';
import { Action, color, font, Section, space } from '../src/ui';

export default function Testing() {
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  // Fixed ids, so opening a check again resets its app instead of adding another.
  const open = async (check: Check) => {
    const next = check.app;
    await update((l) => ({ ...l, apps: [...l.apps.filter((a) => a.id !== next.id), next] }));
    router.push(`/${check.open}/${next.id}`);
  };
  const clean = async () => {
    const apps = (await load()).apps.filter((a) => a.id.startsWith('test-') || a.name.startsWith('Test 0.'));
    for (const a of apps) await remove(a.id);
    Alert.alert(`Removed ${apps.length} test apps`);
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      {CHECKS.map((check) => (
        <View key={check.title}><Section title={check.title}>
          {check.steps.map((step) => <Text key={step} style={[font.body, { color: color.text, paddingTop: space.s }]}>{step}</Text>)}
          <Action title={check.open === 'run' ? 'Run' : 'Open editor'} onPress={() => open(check).catch(failed)} />
        </Section></View>
      ))}
      <Action title="Remove test apps" danger onPress={() => clean().catch(failed)} />
    </ScrollView>
  );
}
