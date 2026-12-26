import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Keyboard, ScrollView, Switch } from 'react-native';
import type { MiniApp } from '../../src/core';
import { load, remove, update } from '../../src/store';
import { Action, Field, Row, Section, size, space, State } from '../../src/ui';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [app, setApp] = useState<MiniApp | null>();
  const [error, setError] = useState('');
  const [typing, setTyping] = useState(false);
  const fail = (e: unknown) => setError(String(e));
  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardWillHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  useEffect(() => { load().then((l) => setApp(l.apps.find((a) => a.id === id) ?? null), fail); }, [id]);

  const save = (patch: Partial<MiniApp>) => {
    if (!app) return;
    const next = { ...app, ...patch };
    setApp(next);
    update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? next : a)) })).catch(fail);
  };
  const confirmDelete = () =>
    Alert.alert('Delete mini-app?', 'Its stored data is deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove(id).then(() => router.dismissAll(), fail) },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: 'Edit', headerRight: () => typing
        ? <Action title="Done" onPress={Keyboard.dismiss} />
        : <Action title="Run" icon="play.fill" onPress={() => { Keyboard.dismiss(); router.push(`/run/${id}`); }} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.m, gap: space.m }}>
        {error ? <State error={error} /> : app === undefined ? <State loading /> : app === null ? <State message="Mini-app not found" /> : null}
        {app && <>
          <Field accessibilityLabel="Name" value={app.name} onChangeText={(name) => save({ name })} />
          <Section title="Permissions">
            <Row label="Allow storage"><Switch accessibilityLabel="Allow storage" value={app.storage} onValueChange={(storage) => save({ storage })} /></Row>
          </Section>
          <Field code accessibilityLabel="Code" value={app.code} onChangeText={(code) => save({ code })} multiline
            autoCapitalize="none" autoCorrect={false} spellCheck={false} smartInsertDelete={false}
            keyboardType="ascii-capable" scrollEnabled={false}
            style={{ minHeight: size.editor, textAlignVertical: 'top' }} />
          <Action title="Delete" danger onPress={confirmDelete} />
        </>}
      </ScrollView>
    </>
  );
}
