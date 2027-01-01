import { interactionAvailable } from '../src/interaction-ui';
import { imageAvailable, paperBridge, previewAvailable } from '../src/paper-native';
import * as Clipboard from 'expo-clipboard';
import { Directory, File, Paths } from 'expo-file-system';
import { Stack, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { backgroundReport, probeBackground } from '../src/background';
import { endHint, startHint } from '../src/hint';
import { byArea, judged, report, toggleMark, type Mark, type Marks, type Runs } from '../src/report';
import { clearRuns, load, loadMarks, loadRuns, loadTimings, remove, saveMarks, update } from '../src/store';
import { removeWorkspace, saveWorkspace, workspaces } from '../src/workspaces';
import { appIcons } from '../src/app-icon';
import { swift } from '../src/native-ui';
import { shortcuts } from '../src/shortcuts-native';
import { TEST_FOLDER } from '../src/test-files';
import { CHECKS, RELEASE, type Check } from '../src/testing';
import { Action, color, confirmDestructive, font, Icon, size, space } from '../src/ui';

const row = { flexDirection: 'row', gap: space.s, alignItems: 'flex-start' } as const;

export default function Testing() {
  const [query, search] = useState('');
  const term = query.trim().toLowerCase();
  const failed = (e: unknown) => Alert.alert('Test setup failed', e instanceof Error ? e.message : String(e));
  const [marks, setMarks] = useState<Marks>({});
  useEffect(() => {
    loadMarks(RELEASE)
      .then(setMarks)
      .catch((e) => Alert.alert('Could not load results', String(e)));
  }, []);
  const [runs, setRuns] = useState<Runs>({});
  // Run all: the checks still to run, first one in progress.
  const queue = useRef<Check[] | null>(null);
  const asked = useRef<number | null>(null);
  const next = useRef<(latest: Runs) => void>(() => {});
  // Read again on the way back from a run.
  useFocusEffect(
    useCallback(() => {
      loadRuns(RELEASE)
        .then((latest) => {
          setRuns(latest);
          next.current(latest);
        })
        .catch((e) => Alert.alert('Could not load results', String(e)));
    }, []),
  );
  const auto = judged(CHECKS, runs);
  const built = {
    interaction: interactionAvailable,
    image: imageAvailable,
    paper: !!paperBridge,
    'expo-ui': !!swift,
    background: !!shortcuts?.setHeadless,
    'app-icon': !!appIcons,
    preview: previewAvailable,
  };
  const mark = (title: string, value: Mark) => {
    const next = toggleMark(marks, title, value);
    setMarks(next);
    saveMarks(RELEASE, next).catch(failed);
  };
  const exportReport = async () => {
    const latest = await loadRuns(RELEASE);
    const all = { ...marks, ...judged(CHECKS, latest) };
    await Share.share({ message: report(RELEASE, `${Platform.OS} ${Platform.Version}`, CHECKS, all, await loadTimings(RELEASE), latest, await backgroundReport(asked.current)) });
  };
  // Fixed ids, so opening a check again resets its app instead of adding another.
  const open = async (check: Check, auto = false) => {
    if (!auto) startHint(check);
    if (check.installs) {
      const folder = new Directory(Paths.document, ...TEST_FOLDER);
      folder.create({ intermediates: true, idempotent: true });
      for (const f of check.installs) {
        const out = new File(folder, f.file);
        out.create({ overwrite: true });
        out.write(Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0)));
      }
    }
    if (check.open === 'reference') return router.push('/reference');
    const added = [...(check.app ? [check.app] : []), ...(check.apps ?? [])];
    await update((l) => {
      const next = { ...l, apps: [...l.apps.filter((a) => !added.some((n) => n.id === a.id)), ...added] };
      return check.workspace ? { ...saveWorkspace(next, check.workspace), active: check.workspace.id } : next;
    });
    if (check.open === 'add') return Alert.alert('Script added', `${check.app!.name} is ready to pick in Shortcuts.`);
    if (check.open === 'home') return router.dismissAll();
    if (check.open === 'settings') return router.push('/settings');
    if (check.open === 'data') return router.push(`/data/${check.app!.id}`);
    router.push(
      check.open === 'permissions' ? '/permissions' : check.open === 'edit' ? `/edit/${check.app!.id}` : `/run/${check.app!.id}?check=${encodeURIComponent(check.title)}${auto ? '&auto=1' : ''}`,
    );
  };
  // Kept current after each render, so the focus effect calls the latest one.
  useEffect(() => {
    next.current = (latest) => {
      const list = queue.current;
      if (!list) return;
      // Back without a result means the person left: stop there.
      if (!latest[list[0]!.title]?.length) {
        queue.current = null;
        return;
      }
      list.shift();
      if (list[0]) open(list[0], true).catch(failed);
      else {
        queue.current = null;
        setTimeout(() => exportReport().catch(failed), 600);
      }
    };
  });
  const runAll = async () => {
    endHint();
    const list = CHECKS.filter((c) => c.open === 'run' && c.app && c.judge && (!c.native || built[c.native]));
    if (!list[0]) return;
    await clearRuns(RELEASE);
    // A failure here shows as FAIL in the report; the other checks still run.
    asked.current = await probeBackground().catch(() => Date.now());
    setRuns({});
    queue.current = list;
    await open(list[0], true);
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

  const matches = byArea(CHECKS)
    .map((g) => ({ ...g, checks: g.checks.filter(({ check, number }) => [g.area, String(number), check.title, ...check.steps].some((t) => t.toLowerCase().includes(term))) }))
    .filter((g) => g.checks.length);
  return (
    <ScrollView keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.m }}>
      <Stack.Screen
        options={{ headerSearchBarOptions: { placeholder: 'Search testing', autoCapitalize: 'none', onChangeText: (e) => search(e.nativeEvent.text), onCancelButtonPress: () => search('') } }}
      />
      {CHECKS.length ? null : <Text style={[font.body, { color: color.dim }]}>Nothing to test in this update.</Text>}
      {CHECKS.some((c) => c.judge) ? <Action title="Run all" icon="play.fill" onPress={() => runAll().catch(failed)} /> : null}
      {term && !matches.length ? <Text style={{ color: color.dim }}>No matching tests</Text> : null}
      {matches.map((group) => (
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
                {check.link ? <Action title="Copy link" onPress={() => Clipboard.setStringAsync(check.link!).catch(failed)} /> : null}
                {check.native && !built[check.native] ? (
                  <Text style={[font.body, { fontWeight: '600', color: color.danger }]}>Your installed IPA is too old for this check. Build and install a new one first.</Text>
                ) : check.open ? (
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
                      {check.open === 'add'
                        ? 'Add script'
                        : check.open === 'run'
                          ? 'Run'
                          : check.open === 'edit'
                            ? 'Open editor'
                            : check.open === 'home'
                              ? 'Open launcher'
                              : check.open === 'data'
                                ? 'Open data'
                                : `Open ${check.open}`}
                    </Text>
                  </Pressable>
                ) : null}
                {check.judge ? (
                  <Text style={[font.body, { fontWeight: '600', textAlign: 'center', color: auto[check.title] === 'fail' ? color.danger : color.dim }]}>
                    {auto[check.title] === 'pass' ? '✓ Passed' : auto[check.title] === 'fail' ? 'Failed' : runs[check.title]?.length ? 'Waiting for the next run' : 'Not run'}
                  </Text>
                ) : (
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
                )}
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
