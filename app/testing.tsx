import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { load, remove, update } from '../src/store';
import { CHECKS, RELEASE, type Check } from '../src/testing';
import { Action, color, font, Icon, size, space } from '../src/ui';

const row = { flexDirection: 'row', gap: space.s, alignItems: 'flex-start' } as const;

export default function Testing() {
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  // Fixed ids, so opening a check again resets its app instead of adding another.
  const open = async (check: Check) => {
    const next = check.app;
    if (!next) return router.push('/reference');
    await update((l) => ({ ...l, apps: [...l.apps.filter((a) => a.id !== next.id), next] }));
    router.push(check.open === 'permissions' ? '/permissions' : check.open === 'edit' ? `/edit/${next.id}` : `/run/${next.id}`);
  };
  const clean = async () => {
    const apps = (await load()).apps.filter((a) => a.id.startsWith('test-') || a.name.startsWith('Test 0.'));
    for (const a of apps) await remove(a.id);
    Alert.alert(`Removed ${apps.length} test apps`);
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.m }}>
      <View style={{ gap: space.xs }}>
        <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '700', color: color.text }}>New in {RELEASE}</Text>
        <Text style={[font.body, { color: color.dim }]}>{CHECKS.length} quick checks. Find this later in Settings.</Text>
      </View>
      {CHECKS.map((check, i) => (
        <View key={check.title} style={{ backgroundColor: color.fill, borderRadius: size.radius, padding: space.m, gap: space.s }}>
          <Text accessibilityRole="header" style={[font.body, { fontWeight: '600', color: color.text }]}>{i + 1}. {check.title}</Text>
          {check.steps.map((step) => (
            <View key={step} style={row}>
              <Icon name="circle.fill" size={6} tint={color.dim} />
              <Text style={[font.body, { color: color.text, flex: 1 }]}>{step}</Text>
            </View>
          ))}
          <View style={[row, { borderTopWidth: 0.5, borderColor: color.line, paddingTop: space.s }]}>
            <Icon name="checkmark.circle.fill" size={18} />
            <Text style={[font.body, { color: color.dim, flex: 1 }]}>{check.pass}</Text>
          </View>
          {check.open ? (
            <Pressable accessibilityRole="button" onPress={() => open(check).catch(failed)}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, backgroundColor: color.tint, borderRadius: size.radius, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' })}>
              <Text style={[font.body, { fontWeight: '600', color: 'white' }]}>{check.open === 'run' ? 'Run' : check.open === 'edit' ? 'Open editor' : `Open ${check.open}`}</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <Action title="Remove test apps" danger onPress={() => clean().catch(failed)} />
    </ScrollView>
  );
}
