import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { endHint, startHint } from '../src/hint';
import { load, remove, update } from '../src/store';
import { removeWorkspace, saveWorkspace, workspaces } from '../src/workspaces';
import { CHECKS, NEWS, RELEASE, type Check } from '../src/testing';
import { Action, color, confirmDestructive, Feature, font, Icon, PrimaryButton, size, space } from '../src/ui';

const row = { flexDirection: 'row', gap: space.s, alignItems: 'flex-start' } as const;

export default function Testing() {
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  // Fixed ids, so opening a check again resets its app instead of adding another.
  const open = async (check: Check) => {
    startHint(check);
    if (check.open === 'reference') return router.push('/reference');
    const added = [...(check.app ? [check.app] : []), ...(check.apps ?? [])];
    await update((l) => {
      const next = { ...l, apps: [...l.apps.filter((a) => !added.some((n) => n.id === a.id)), ...added] };
      return check.workspace ? { ...saveWorkspace(next, check.workspace), active: check.workspace.id } : next;
    });
    if (check.open === 'home') return router.dismissAll();
    if (check.open === 'settings') return router.push('/settings');
    router.push(check.open === 'permissions' ? '/permissions' : check.open === 'edit' ? `/edit/${check.app!.id}` : `/run/${check.app!.id}`);
  };
  const saveFile = async ({ file, text }: NonNullable<Check['saves']>[number]) => {
    const out = new File(Paths.cache, file);
    out.create({ overwrite: true });
    out.write(text);
    await Share.share({ url: out.uri });
  };
  const clean = async () => {
    endHint();
    const apps = (await load()).apps.filter((a) => a.id.startsWith('test-') || a.name.startsWith('Test 0.'));
    // Imported test workspaces have new ids, so match by name too.
    for (const a of apps) await remove(a.id);
    await update((l) =>
      workspaces(l)
        .filter((w) => w.id.startsWith('test-') || w.name.startsWith('Test 0.'))
        .reduce((next, w) => removeWorkspace(next, w.id), l),
    );
    Alert.alert(`Removed ${apps.length} test apps`);
  };

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.m }}>
      <View style={{ gap: space.xs }}>
        <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '700', color: color.text }}>
          What’s New in {RELEASE}
        </Text>
        <Text style={[font.body, { color: color.dim }]}>{CHECKS.length ? `Checks: ${CHECKS.length}. Find this later in Settings.` : 'Nothing to test in this update.'}</Text>
      </View>
      {NEWS.map((n) => (
        <Feature key={n.title} {...n} />
      ))}
      {CHECKS.map((check, i) => (
        <View key={check.title} style={{ backgroundColor: color.fill, borderRadius: size.radius, padding: space.m, gap: space.s }}>
          <Text accessibilityRole="header" style={[font.body, { fontWeight: '600', color: color.text }]}>
            {i + 1}. {check.title}
          </Text>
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
          {check.saves?.map((f) => (
            <Action key={f.file} title={`Save ${f.file}`} onPress={() => saveFile(f).catch(failed)} />
          ))}
          {check.open ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => open(check).catch(failed)}
              style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, backgroundColor: color.tint, borderRadius: size.radius, minHeight: size.touch, alignItems: 'center', justifyContent: 'center' })}
            >
              <Text style={[font.body, { fontWeight: '600', color: color.onTint }]}>
                {check.open === 'run' ? 'Run' : check.open === 'edit' ? 'Open editor' : check.open === 'home' ? 'Open launcher' : `Open ${check.open}`}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <PrimaryButton title="Continue" onPress={() => router.back()} />
      <Action title="Remove test apps" danger onPress={() => confirmDestructive('Remove test apps?', 'Also removes test workspaces and their data.', 'Remove', () => clean().catch(failed))} />
    </ScrollView>
  );
}
