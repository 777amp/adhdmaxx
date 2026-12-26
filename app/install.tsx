import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateSummary, versionChange, versionName } from '../src/install';
import { commit, pendingInstall, type Installed } from '../src/install-flow';
import { Action, color, Feature, PrimaryButton, space, State } from '../src/ui';

const CHANGE = { upgrade: 'Newer version', downgrade: 'Older version', reinstall: 'Same version', unversioned: 'Version not comparable' } as const;

export default function Install() {
  const [job] = useState(pendingInstall);
  const [phase, setPhase] = useState<'review' | 'working' | 'done'>('review');
  const [error, setError] = useState('');
  const [ready, setReady] = useState('');
  const [choice, setChoice] = useState<'update' | 'new'>('new');
  const result = useRef<Installed | null>(null);
  const { bottom } = useSafeAreaInsets();
  // Leaving by button or swipe answers the caller once.
  useEffect(() => () => job?.done(result.current), [job]);
  if (!job) return <State message="Nothing to install" />;
  const { pack, summary = '', installed } = job;
  const run = (next: 'update' | 'new') => {
    setChoice(next);
    setError('');
    setPhase('working');
    commit(job, next, job.join).then(
      (done) => {
        result.current = done;
        setReady(done.app.name);
        setPhase('done');
      },
      (e) => {
        setError(e instanceof Error ? e.message : String(e));
        setPhase('review');
      },
    );
  };
  const main = installed ? 'update' : 'new';
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Stack.Screen options={{ gestureEnabled: phase !== 'working' }} />
      <ScrollView contentContainerStyle={{ padding: space.l, paddingTop: space.l * 2, gap: space.l }}>
        <Text accessibilityRole="header" style={{ fontSize: 28, fontWeight: '700', color: color.text }}>
          {phase === 'done' ? (choice === 'update' ? 'Updated' : 'Installed') : `${installed ? 'Update' : 'Install'} ${installed?.name ?? pack.name}`}
        </Text>
        {phase === 'done' ? (
          <Feature icon="checkmark.circle.fill" title={`${ready} is ready`} body={choice === 'update' ? 'Data and permissions were kept.' : 'No permissions are granted.'} />
        ) : (
          <>
            <Feature
              icon="number"
              title={installed ? `${versionName(installed.version)} → ${versionName(pack.version)}` : versionName(pack.version)}
              body={installed ? CHANGE[versionChange(installed.version, pack.version)] : 'New mini-app'}
            />
            <Feature icon="sparkles" title="What’s new" body={pack.changelog ?? 'This package has no release notes.'} />
            <Feature icon="checkmark.shield" title="Details" body={installed ? updateSummary(installed, pack, summary) : summary} />
            {error ? <Feature icon="exclamationmark.triangle" title="Nothing was changed" body={error} danger /> : null}
          </>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: space.l, paddingTop: space.s, paddingBottom: bottom + space.s, gap: space.s }}>
        {phase === 'working' ? (
          <State loading message="Installing…" />
        ) : phase === 'done' ? (
          <PrimaryButton title="Open" onPress={() => router.back()} />
        ) : (
          <>
            <PrimaryButton title={error ? 'Retry' : installed ? 'Update' : 'Install'} onPress={() => run(error ? choice : main)} />
            {installed ? <Action title="Install separate copy" onPress={() => run('new')} /> : null}
            <Action title="Cancel" onPress={() => router.back()} />
          </>
        )}
      </View>
    </View>
  );
}
