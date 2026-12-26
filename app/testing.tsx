import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { Alert, ScrollView, Share, Text, View } from 'react-native';
import { zipApp } from '../src/pack';
import { load, remove, update } from '../src/store';
import { CHECKS, type Check } from '../src/testing';
import { Action, color, font, Section, space } from '../src/ui';

export default function Testing() {
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  // Fixed ids, so opening a check again resets its app instead of adding another.
  const open = async (check: Check, route: 'run' | 'edit') => {
    const next = { ...check.app!, storage: false };
    await update((l) => ({ ...l, apps: [...l.apps.filter((a) => a.id !== next.id), next] }));
    router.push(`/${route}/${next.id}`);
  };
  const saveZip = async (check: Check) => {
    const bytes = zipApp(check.app!);
    const out = new File(Paths.cache, check.zip === 'broken' ? 'test-broken.zip' : 'test-0.17.0.zip');
    out.create({ overwrite: true });
    out.write(check.zip === 'broken' ? bytes.slice(0, bytes.length / 2) : bytes);
    await Share.share({ url: out.uri });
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
          {check.zip
            ? <Action title="Save ZIP" onPress={() => saveZip(check).catch(failed)} />
            : <Action title={check.app!.id === 'test-wasm' ? 'Run' : 'Open editor'} onPress={() => open(check, check.app!.id === 'test-wasm' ? 'run' : 'edit').catch(failed)} />}
        </Section></View>
      ))}
      <Action title="Remove test apps" danger onPress={() => clean().catch(failed)} />
    </ScrollView>
  );
}
