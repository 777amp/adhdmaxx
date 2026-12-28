import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { endHint, startHint } from '../src/hint';
import { byArea, report, toggleMark, type Mark, type Marks } from '../src/report';
import { load, loadMarks, loadTimings, remove, saveMarks, update } from '../src/store';
import { removeWorkspace, saveWorkspace, workspaces } from '../src/workspaces';
import { CHECKS, RELEASE, type Check } from '../src/testing';
import { Action, color, confirmDestructive, font, Icon, size, space } from '../src/ui';

const row = { flexDirection: 'row', gap: space.s, alignItems: 'flex-start' } as const;

export default function Testing() {
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  const [marks, setMarks] = useState<Marks>({});
  useEffect(() => {
    loadMarks(RELEASE)
      .then(setMarks)
      .catch((e) => Alert.alert('Could not load results', String(e)));
  }, []);
  const mark = (title: string, value: Mark) => {
    const next = toggleMark(marks, title, value);
    setMarks(next);
    saveMarks(RELEASE, next).catch(failed);
  };
  const exportReport = async () => Share.share({ message: report(RELEASE, `${Platform.OS} ${Platform.Version}`, CHECKS, marks, await loadTimings(RELEASE)) });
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
      {CHECKS.length ? null : <Text style={[font.body, { color: color.dim }]}>Nothing to test in this update.</Text>}
      {byArea(CHECKS).map((group) => (
        <View key={group.area} style={{ gap: space.s }}>
          <Text accessibilityRole="header" style={[font.caption, { color: color.dim, fontWeight: '600', paddingHorizontal: space.m }]}>
            {group.area}
          </Text>
          {group.checks.map(({ check, number }) => (
            <View key={check.title} style={{ gap: space.s }}>
              {check.after ? (
                <View style={[row, { paddingHorizontal: space.m }]}>
                  <Icon name="arrow.turn.down.right" size={16} />
                  <Text style={[font.caption, { color: color.text, flex: 1 }]}>{check.after}</Text>
                </View>
              ) : null}
              <View style={{ backgroundColor: color.fill, borderRadius: size.radius, padding: space.m, gap: space.s }}>
              <Text accessibilityRole="header" style={[font.body, { fontWeight: '600', color: color.text }]}>
                {number}. {check.title}
              </Text>
              {check.steps.map((step, i) => (
                <View key={step} style={row}>
                  <Text style={[font.body, { color: color.dim }]}>{i + 1}.</Text>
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
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.6 : 1,
                    backgroundColor: color.tint,
                    borderRadius: size.radius,
                    minHeight: size.touch,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <Text style={[font.body, { fontWeight: '600', color: color.onTint }]}>
                    {check.open === 'run' ? 'Run' : check.open === 'edit' ? 'Open editor' : check.open === 'home' ? 'Open launcher' : `Open ${check.open}`}
                  </Text>
                </Pressable>
              ) : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                {(['pass', 'fail'] as const).map((value) => (
                  <Action
                    key={value}
                    title={`${marks[check.title] === value ? '✓ ' : ''}${value === 'pass' ? 'Passed' : 'Failed'}`}
                    danger={value === 'fail'}
                    onPress={() => mark(check.title, value)}
                  />
                ))}
              </View>
              </View>
            </View>
          ))}
        </View>
      ))}
      {CHECKS.length ? <Action title="Export report" onPress={() => exportReport().catch(failed)} /> : null}
      <Action title="Remove test apps" danger onPress={() => confirmDestructive('Remove test apps?', 'Also removes test workspaces and their data.', 'Remove', () => clean().catch(failed))} />
    </ScrollView>
  );
}
