import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import type { MiniApp } from '../../src/core';
import { load, remove, update } from '../../src/store';
import { Action, color, space } from '../../src/ui';

export default function Edit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [app, setApp] = useState<MiniApp>();
  const [error, setError] = useState('');
  const fail = (e: unknown) => setError(String(e));
  useEffect(() => { load().then((l) => setApp(l.apps.find((a) => a.id === id)), fail); }, [id]);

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
  const input = { color: color.text, fontSize: 17, padding: space.m, backgroundColor: color.fill, borderRadius: 10 };

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={100} style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Edit', headerRight: () => <Action title="Run" onPress={() => router.push(`/run/${id}`)} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.m, gap: space.m }}>
        {error ? <Text style={{ color: color.danger }}>{error}</Text> : null}
        {app && <>
          <TextInput accessibilityLabel="Name" value={app.name} onChangeText={(name) => save({ name })} style={input} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ color: color.text, fontSize: 17 }}>Allow storage</Text>
            <Switch accessibilityLabel="Allow storage" value={app.storage} onValueChange={(storage) => save({ storage })} />
          </View>
          <TextInput accessibilityLabel="Code" value={app.code} onChangeText={(code) => save({ code })} multiline
            autoCapitalize="none" autoCorrect={false} spellCheck={false} smartInsertDelete={false}
            keyboardType="ascii-capable" scrollEnabled={false}
            style={[input, { fontFamily: 'Menlo', fontSize: 14, minHeight: 240, textAlignVertical: 'top' }]} />
          <Action title="Delete" danger onPress={confirmDelete} />
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
