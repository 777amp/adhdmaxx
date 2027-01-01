import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import type { MiniApp } from '../src/core';
import { granted, revoke, type Permission } from '../src/permissions';
import { clearNotifications } from '../src/notify';
import { load, update } from '../src/store';
import { notifier } from '../src/system';
import { Action, confirmDestructive, Row, Section, space, State } from '../src/ui';

export default function Permissions() {
  const [query, search] = useState('');
  const term = query.trim().toLowerCase();
  const [apps, setApps] = useState<MiniApp[]>();
  const [error, setError] = useState('');
  const fail = useCallback((e: unknown) => setError(String(e)), []);
  useFocusEffect(
    useCallback(() => {
      load().then((l) => {
        setApps(l.apps);
        setError('');
      }, fail);
    }, [fail]),
  );
  const take = async (id: string, keys: Permission[]) => {
    const next = await update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === id ? revoke(a, keys) : a)) }));
    setApps(next.apps);
    setError('');
    if (keys.includes('notify')) cancelPending(id);
  };
  // The permission is already gone, so the retry has to be offered here.
  const cancelPending = (id: string) => {
    clearNotifications(notifier, id).catch(() =>
      Alert.alert('Permission revoked', 'Its scheduled notifications could not be cancelled.', [
        { text: 'Close', style: 'cancel' },
        { text: 'Retry', onPress: () => cancelPending(id) },
      ]),
    );
  };
  const holders = apps?.filter((a) => granted(a).length && [a.name, ...granted(a).map((p) => p.label), ...(a.hosts ?? [])].some((t) => t.toLowerCase().includes(term)));

  return (
    <ScrollView keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      <Stack.Screen
        options={{ headerSearchBarOptions: { placeholder: 'Search permissions', autoCapitalize: 'none', onChangeText: (e) => search(e.nativeEvent.text), onCancelButtonPress: () => search('') } }}
      />
      {error ? <State error={error} /> : apps === undefined ? <State loading /> : null}
      {holders?.length === 0 ? <State icon="lock.shield" message={term ? 'No matches' : 'No mini-app has any permission'} /> : null}
      {holders?.map((app) => (
        <Section key={app.id} title={app.name}>
          {granted(app).map(({ key, label }) => (
            <Row key={key} label={key === 'hosts' ? `${label}: ${app.hosts!.join(', ')}` : label}>
              <Action title="Revoke" danger onPress={() => confirmDestructive(`Revoke ${label}?`, app.name, 'Revoke', () => take(app.id, [key]).catch(fail))} />
            </Row>
          ))}
          <Action
            title="Revoke all"
            danger
            onPress={() =>
              confirmDestructive(`Revoke all from ${app.name}?`, 'You can grant them again in the app’s settings.', 'Revoke all', () =>
                take(
                  app.id,
                  granted(app).map((p) => p.key),
                ).catch(fail),
              )
            }
          />
        </Section>
      ))}
    </ScrollView>
  );
}
