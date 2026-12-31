import { disk } from '../src/documents-native';
import { toBase64 } from '../src/pack';
import { strToU8 } from 'fflate';
import { File, Paths } from 'expo-file-system';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, Share, Switch, useWindowDimensions, View } from 'react-native';
import { Chips, IconPicker, Preview, Squircle } from '../src/launcher';
import { pickImage } from '../src/pick-image';
import { load, updateWorkspace, type Library } from '../src/store';
import { Action, Field, Row, Section, space, State } from '../src/ui';
import {
  ACCENTS,
  configure,
  sectionView,
  SECTIONS,
  inSection,
  type SectionKey,
  type ViewPrefs,
  arrange,
  exportWorkspace,
  HOME,
  ICON_SIZES,
  LAYOUTS,
  members,
  removeWorkspace,
  saveWorkspace,
  setMember,
  workspaces,
  type Workspace,
} from '../src/workspaces';

export default function WorkspaceSettings() {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const [key, setKey] = useState<SectionKey>(section === 'scripts' ? 'scripts' : 'apps');
  const [lib, setLib] = useState<Library>();
  const [name, setName] = useState<string>();
  const [error, setError] = useState('');
  const { width, fontScale } = useWindowDimensions();
  const fail = useCallback((e: unknown) => setError(String(e)), []);
  useEffect(() => {
    load().then((l) => {
      setLib(l);
      setError('');
    }, fail);
  }, [fail]);
  const base = lib && workspaces(lib).find((x) => x.id === id);
  const w = base && sectionView(base, key);
  const view = (patch: ViewPrefs) => save((current) => configure(current, key, patch));
  // A function patch reads the stored workspace, so quick taps do not overwrite each other.
  const save = (patch: Partial<Workspace> | ((w: Workspace) => Partial<Workspace>)) => {
    updateWorkspace((l) => {
      const current = workspaces(l).find((x) => x.id === id);
      return current ? saveWorkspace(l, { ...current, ...(typeof patch === 'function' ? patch(current) : patch) }) : l;
    }).then((l) => {
      setLib(l);
      setError('');
    }, fail);
  };
  const share = async () => {
    const out = new File(Paths.cache, `${w!.name.replace(/[^\w .-]/g, '_')}.workspace.json`);
    const body = exportWorkspace(base!, lib!.apps);
    if (disk) {
      const saved = await disk('export', out.name, '', { body: toBase64(strToU8(body)) });
      await Share.share({ url: saved.uri });
      return;
    }
    out.create({ overwrite: true });
    out.write(body);
    await Share.share({ url: out.uri });
  };
  const confirmDelete = () =>
    Alert.alert(`Delete ${w!.name}?`, 'Its apps stay in Home.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => updateWorkspace((l) => removeWorkspace(l, id)).then(() => router.back(), fail) },
    ]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: space.m, gap: space.l }}>
      <Stack.Screen options={{ title: w?.name ?? 'Workspace' }} />
      {error ? <State error={error} /> : !lib ? <State loading /> : !w ? <State message="Workspace not found" /> : null}
      {w && (
        <>
          {w.id !== HOME && (
            <Field
              accessibilityLabel="Name"
              value={name ?? w.name}
              maxLength={30}
              onChangeText={(text) => {
                setName(text);
                if (text.trim()) save({ name: text.trim() });
              }}
            />
          )}
          <Chips options={SECTIONS} value={key} onPick={setKey} />
          <Preview
            workspace={w}
            apps={arrange(
              members(lib!.apps, w).filter((a) => inSection(a, key)),
              w,
            )}
            width={width}
            fontScale={fontScale}
          />
          <View style={{ alignItems: 'center' }}>
            <Squircle icon={w.icon ?? 'house.fill'} tint={w.accent ?? 'blue'} side={72} circle={w.shape === 'circle'} />
          </View>
          <Section title="Layout" footer="Layout and order apply to the selected section.">
            <Chips options={LAYOUTS} value={w.layout ?? 'list'} onPick={(layout) => view({ layout })} />
            <Chips options={{ square: 'Squircle', circle: 'Circle' }} value={w.shape ?? 'square'} onPick={(k) => view({ shape: k === 'circle' ? 'circle' : undefined })} />
            {w.layout === 'grouped' || w.layout === 'classic' || w.layout === 'grid' || w.layout === 'compact' || w.layout === 'dashboard' ? (
              <>
                <Chips options={{ roomy: 'Roomy', standard: 'Default', tight: 'Tight' }} value={w.density ?? 'standard'} onPick={(d) => view({ density: d === 'standard' ? undefined : d })} />
                <Chips options={ICON_SIZES} value={w.iconSize ?? 'medium'} onPick={(k) => view({ iconSize: k === 'medium' ? undefined : k })} />
              </>
            ) : null}
            <Row label="Show names">
              <Switch accessibilityLabel="Show names" value={!w.hideNames} onValueChange={(on) => view({ hideNames: !on })} />
            </Row>
            <Row label="Sort by name">
              <Switch accessibilityLabel="Sort by name" value={!!w.byName} onValueChange={(byName) => view({ byName })} />
            </Row>
          </Section>
          <Section title="Background" footer="This workspace only.">
            <Chips
              options={{ none: 'None', ...ACCENTS }}
              value={w.background?.startsWith('data:') ? ('photo' as 'none') : ((w.background ?? 'none') as 'none')}
              onPick={(k) => save({ background: k === 'none' ? undefined : k })}
            />
            <Action
              title="Choose background photo"
              onPress={() => {
                pickImage(1000).then((background) => {
                  if (background) save({ background });
                }, fail);
              }}
            />
          </Section>
          <Section title="Workspace icon">
            <IconPicker
              icon={w.icon ?? 'house.fill'}
              tint={w.accent ?? 'blue'}
              onPick={({ icon, tint }) => save(icon ? { icon } : { accent: tint })}
              onPhoto={() => {
                pickImage(180, true).then((icon) => {
                  if (icon) save({ icon });
                }, fail);
              }}
            />
          </Section>
          {w.apps && (
            <Section title={`${SECTIONS[key]} in this workspace`} footer="Turning an app off hides it here. It is not uninstalled.">
              {lib!.apps
                .filter((a) => inSection(a, key))
                .map((a) => (
                  <Row key={a.id} label={a.name}>
                    <Switch accessibilityLabel={a.name} value={w.apps!.includes(a.id)} onValueChange={(on) => save((c) => ({ apps: setMember(c.apps ?? [], a.id, on) }))} />
                  </Row>
                ))}
            </Section>
          )}
          <Action
            title="Export workspace"
            onPress={() => {
              share().catch(fail);
            }}
          />
          {w.id !== HOME && <Action title="Delete workspace" danger onPress={confirmDelete} />}
        </>
      )}
    </ScrollView>
  );
}
