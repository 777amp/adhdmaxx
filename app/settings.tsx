import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, ScrollView, Switch } from 'react-native';
import { APP_ICONS, appIcons } from '../src/app-icon';
import { API_VERSION } from '../src/core';
import { editorPrefs, FONT_SIZES, INDENTS, type EditorPrefs } from '../src/editor';
import { load, update } from '../src/store';
import { CHECKS } from '../src/testing';
import { applyTheme, Row, Section, space, State } from '../src/ui';

export default function Settings() {
  const [prefs, setPrefs] = useState<EditorPrefs>();
  const [theme, setTheme] = useState<'light' | 'dark'>();
  const [error, setError] = useState('');
  const [icon, setIcon] = useState(() => appIcons?.getAppIconName() ?? null);
  const fail = useCallback((e: unknown) => setError(String(e)), []);
  useEffect(() => {
    load().then((l) => {
      setPrefs(editorPrefs(l.editor));
      setTheme(l.theme);
    }, fail);
  }, [fail]);
  const edit = (patch: Partial<EditorPrefs>) => {
    const next = { ...prefs!, ...patch };
    setPrefs(next);
    update((l) => ({ ...l, editor: next })).catch(fail);
  };
  const pick = <K extends string>(title: string, options: [K, string][], choose: (key: K) => void) =>
    ActionSheetIOS.showActionSheetWithOptions({ title, options: ['Cancel', ...options.map(([, name]) => name)], cancelButtonIndex: 0 }, (i) => {
      if (i) choose(options[i - 1]![0]);
    });
  const sizes = (Object.keys(FONT_SIZES) as EditorPrefs['size'][]).map((k) => [k, k[0]!.toUpperCase() + k.slice(1)] as [EditorPrefs['size'], string]);
  const pickTheme = () =>
    ActionSheetIOS.showActionSheetWithOptions({ title: 'Appearance', options: ['Cancel', 'System', 'Light', 'Dark'], cancelButtonIndex: 0 }, (i) => {
      if (!i) return;
      const next = ([undefined, 'light', 'dark'] as const)[i - 1];
      setTheme(next);
      applyTheme(next);
      update((l) => ({ ...l, theme: next })).catch(fail);
    });
  const pickIcon = () => {
    if (!appIcons) return Alert.alert('New IPA needed', 'Build and install a new IPA to change the app icon.');
    ActionSheetIOS.showActionSheetWithOptions({ title: 'App icon', options: ['Cancel', ...APP_ICONS.map(([, name]) => name)], cancelButtonIndex: 0 }, (i) => {
      const chosen = APP_ICONS[i - 1];
      if (chosen) appIcons!.setAlternateAppIcon(chosen[0]).then(() => setIcon(chosen[0]), fail);
    });
  };
  const iconName = APP_ICONS.find(([key]) => key === icon)?.[1] ?? 'Original';
  const themeName = theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'System';

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      {error ? <State error={error} /> : null}
      <Section title="Updates">
        <Row icon="sparkles" tile="systemOrange" label="What’s New" onPress={() => router.push('/whatsnew')} />
        <Row icon="checklist" tile="systemGreen" label="What to test" value={CHECKS.length ? `${CHECKS.length}` : 'None'} onPress={() => router.push('/testing')} />
        <Row icon="number" label="Version" value={Constants.expoConfig?.version ?? ''} />
      </Section>
      {!prefs ? (
        error ? null : (
          <State loading />
        )
      ) : (
        <>
          <Section title="Appearance" footer="Dark uses warm charcoal. Workspaces have their own layout and background.">
            <Row icon="circle.lefthalf.filled" tile="systemIndigo" label="Theme" value={themeName} onPress={pickTheme} />
            <Row icon="app" tile="systemIndigo" label="App icon" value={iconName} onPress={pickIcon} />
          </Section>
          <Section title="Editor" footer="Applies to every mini-app’s code.">
            <Row icon="textformat.size" tile="systemBlue" label="Text size" value={sizes.find(([k]) => k === prefs.size)![1]} onPress={() => pick('Text size', sizes, (size) => edit({ size }))} />
            <Row
              icon="increase.indent"
              tile="systemBlue"
              label="Indent"
              value={INDENTS[prefs.indent]}
              onPress={() => pick('Indent', Object.entries(INDENTS) as [EditorPrefs['indent'], string][], (indent) => edit({ indent }))}
            />
            <Row icon="list.number" tile="systemBlue" label="Line numbers">
              <Switch accessibilityLabel="Line numbers" value={prefs.lineNumbers} onValueChange={(lineNumbers) => edit({ lineNumbers })} />
            </Row>
            <Row icon="arrow.turn.down.right" tile="systemBlue" label="Auto indent">
              <Switch accessibilityLabel="Auto indent" value={prefs.autoIndent} onValueChange={(autoIndent) => edit({ autoIndent })} />
            </Row>
          </Section>
        </>
      )}
      <Section title="Privacy">
        <Row icon="hand.raised.fill" tile="systemBlue" label="Permissions" onPress={() => router.push('/permissions')} />
      </Section>
      <Section title="Development">
        <Row icon="book.fill" tile="systemPurple" label="SDK reference" onPress={() => router.push('/reference')} />
      </Section>
      <Section title="About">
        <Row label="Running in" value={Constants.executionEnvironment === 'storeClient' ? 'Expo Go' : 'Development build'} />
        <Row label="Host API" value={String(API_VERSION)} />
      </Section>
    </ScrollView>
  );
}
