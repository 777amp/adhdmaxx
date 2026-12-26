import { File, Paths } from 'expo-file-system';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, Pressable, ScrollView, Share, Switch } from 'react-native';
import { load, update, type Library } from '../src/store';
import { Action, Field, Row, Section, space, State } from '../src/ui';
import { ACCENTS, exportWorkspace, HOME, LAYOUTS, removeWorkspace, saveWorkspace, workspaces, type Workspace } from '../src/workspaces';

export default function WorkspaceSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lib, setLib] = useState<Library>();
  const [name, setName] = useState<string>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  useEffect(() => { load().then(setLib, fail); }, [id]);
  const w = lib && workspaces(lib).find((x) => x.id === id);
  const save = (patch: Partial<Workspace>) => {
    update((l) => {
      const current = workspaces(l).find((x) => x.id === id);
      return current ? saveWorkspace(l, { ...current, ...patch }) : l;
    }).then(setLib, fail);
  };
  const pick = <K extends string>(title: string, options: Record<K, string>, choose: (key: K) => void) => {
    const keys = Object.keys(options) as K[];
    ActionSheetIOS.showActionSheetWithOptions({ title, options: ['Cancel', ...keys.map((k) => options[k])], cancelButtonIndex: 0 }, (i) => { if (i) choose(keys[i - 1]!); });
  };
  const share = async () => {
    const out = new File(Paths.cache, `${w!.name.replace(/[^\w .-]/g, '_')}.workspace.json`);
    out.create({ overwrite: true });
    out.write(exportWorkspace(w!, lib!.apps));
    await Share.share({ url: out.uri });
  };
  const confirmDelete = () =>
    Alert.alert(`Delete ${w!.name}?`, 'Its apps stay in Home.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => update((l) => removeWorkspace(l, id)).then(() => router.back(), fail) },
    ]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      contentContainerStyle={{ padding: space.m, gap: space.l }}>
      <Stack.Screen options={{ title: w?.name ?? 'Workspace' }} />
      {error ? <State error={error} /> : !lib ? <State loading /> : !w ? <State message="Workspace not found" /> : null}
      {w && <>
        {w.id !== HOME && <Field accessibilityLabel="Name" value={name ?? w.name} maxLength={30}
          onChangeText={(text) => { setName(text); if (text.trim()) save({ name: text.trim() }); }} />}
        <Section title="Appearance">
          <Pressable accessibilityRole="button" onPress={() => pick('Layout', LAYOUTS, (layout) => save({ layout }))}>
            <Row label="Layout" value={LAYOUTS[w.layout ?? 'list']} />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => pick('Color', ACCENTS, (accent) => save({ accent }))}>
            <Row label="Color" value={ACCENTS[w.accent ?? 'blue']} />
          </Pressable>
          <Row label="Sort by name"><Switch accessibilityLabel="Sort by name" value={!!w.byName} onValueChange={(byName) => save({ byName })} /></Row>
        </Section>
        {w.apps && <Section title="Apps in this workspace">
          {lib!.apps.map((a) => (
            <Row key={a.id} label={a.name}>
              <Switch accessibilityLabel={a.name} value={w.apps!.includes(a.id)}
                onValueChange={(on) => save({ apps: on ? [...w.apps!, a.id] : w.apps!.filter((x) => x !== a.id) })} />
            </Row>
          ))}
        </Section>}
        <Action title="Export workspace" onPress={() => { share().catch(fail); }} />
        {w.id !== HOME && <Action title="Delete workspace" danger onPress={confirmDelete} />}
      </>}
    </ScrollView>
  );
}
