import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActionSheetIOS, Pressable, ScrollView, Switch } from 'react-native';
import { API_VERSION } from '../src/core';
import { editorPrefs, FONT_SIZES, INDENTS, type EditorPrefs } from '../src/editor';
import { load, update } from '../src/store';
import { CHECKS } from '../src/testing';
import { applyTheme, Row, Section, space, State } from '../src/ui';

export default function Settings() {
  const [prefs, setPrefs] = useState<EditorPrefs>();
  const [theme, setTheme] = useState<'light' | 'dark'>();
  const [error, setError] = useState('');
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
  const themeName = theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'System';

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      {error ? <State error={error} /> : null}
      {!prefs ? (
        error ? null : (
          <State loading />
        )
      ) : (
        <>
          <Section title="Appearance">
            <Pressable accessibilityRole="button" accessibilityLabel={`Theme, ${themeName}`} onPress={pickTheme}>
              <Row label="Theme" value={themeName} />
            </Pressable>
          </Section>
          <Section title="Editor">
            <Pressable accessibilityRole="button" onPress={() => pick('Text size', sizes, (size) => edit({ size }))}>
              <Row label="Text size" value={sizes.find(([k]) => k === prefs.size)![1]} />
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => pick('Indent', Object.entries(INDENTS) as [EditorPrefs['indent'], string][], (indent) => edit({ indent }))}>
              <Row label="Indent" value={INDENTS[prefs.indent]} />
            </Pressable>
            <Row label="Line numbers">
              <Switch accessibilityLabel="Line numbers" value={prefs.lineNumbers} onValueChange={(lineNumbers) => edit({ lineNumbers })} />
            </Row>
            <Row label="Auto indent">
              <Switch accessibilityLabel="Auto indent" value={prefs.autoIndent} onValueChange={(autoIndent) => edit({ autoIndent })} />
            </Row>
          </Section>
        </>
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
