import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Switch, Text, View } from 'react-native';
import type { MiniApp } from '../../src/core';
import { load, remove, update } from '../../src/store';
import { Action, color, Field, font, size, space, State } from '../../src/ui';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [app, setApp] = useState<MiniApp | null>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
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
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={100} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Edit', headerRight: () => <Action title="Run" onPress={() => router.push(`/run/${id}`)} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.m, gap: space.m }}>
        {error ? <State error={error} /> : app === undefined ? <State loading /> : app === null ? <State message="Mini-app not found" /> : null}
        {app && <>
          <Field accessibilityLabel="Name" value={app.name} onChangeText={(name) => save({ name })} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[font.body, { color: color.text }]}>Allow storage</Text>
            <Switch accessibilityLabel="Allow storage" value={app.storage} onValueChange={(storage) => save({ storage })} />
          </View>
          <Field code accessibilityLabel="Code" value={app.code} onChangeText={(code) => save({ code })} multiline
            autoCapitalize="none" autoCorrect={false} spellCheck={false} smartInsertDelete={false}
            keyboardType="ascii-capable" scrollEnabled={false}
            style={{ minHeight: size.editor, textAlignVertical: 'top' }} />
          <Action title="Delete" danger onPress={confirmDelete} />
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
