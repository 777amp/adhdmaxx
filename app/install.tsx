import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { permissionReview, updateSummary, versionChange, versionName } from '../src/install';
import { commit, pendingInstall, type Installed } from '../src/install-flow';
import { clearNotifications } from '../src/notify';
import { needLabel } from '../src/permissions';
import { notifier } from '../src/system';
import { Action, color, Feature, PrimaryButton, Row, Section, space, State } from '../src/ui';

const CHANGE = { upgrade: 'Newer version', downgrade: 'Older version', reinstall: 'Same version', unversioned: 'Version not comparable' } as const;

export default function Install() {
  const [job] = useState(pendingInstall);
  const [phase, setPhase] = useState<'review' | 'working' | 'done'>('review');
  const [error, setError] = useState('');
  const [ready, setReady] = useState('');
  const [choice, setChoice] = useState<'update' | 'new'>('new');
  const [review] = useState(() => (job ? permissionReview(job.installed, job.pack) : { asked: [], allowed: [], removed: [], added: [] }));
  const [allowed, setAllowed] = useState<string[]>(review.allowed);
  const result = useRef<Installed | null>(null);
  const { top, bottom } = useSafeAreaInsets();
  // Leaving by button or swipe answers the caller once.
  useEffect(() => () => job?.done(result.current), [job]);
  if (!job) return <State message="Nothing to install" />;
  const { pack, summary = '', installed } = job;
  const run = (next: 'update' | 'new') => {
    setChoice(next);
    setError('');
    setPhase('working');
    commit(job, next, job.join, allowed).then(
      (done) => {
        result.current = done;
        if (next === 'update' && job.installed?.notify && !done.app.notify) {
          clearNotifications(notifier, done.app.id).catch(() => Alert.alert('Permission removed', 'Its scheduled notifications could not be cancelled.'));
        }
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
      <ScrollView contentContainerStyle={{ padding: space.l, paddingTop: top + space.l, gap: space.l }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700', color: color.text }}>
          {phase === 'done' ? (choice === 'update' ? 'Updated' : 'Installed') : `${installed ? 'Update' : 'Install'} ${installed?.name ?? pack.name}`}
        </Text>
        {phase === 'done' ? (
          <Feature
            icon="checkmark.circle.fill"
            title={`${ready} is ready`}
            body={allowed.length ? `Allowed: ${allowed.map(needLabel).join(', ')}` : choice === 'update' ? 'Data was kept.' : 'Added to your apps.'}
          />
        ) : (
          <>
            <Feature
              icon="number"
              title={installed ? `${versionName(installed.version)} → ${versionName(pack.version)}` : versionName(pack.version)}
              body={installed ? CHANGE[versionChange(installed.version, pack.version)] : 'New mini-app'}
            />
            <Feature icon="sparkles" title="What’s new" body={pack.changelog ?? 'This package has no release notes.'} />
            <Feature icon="checkmark.shield" title="Details" body={installed ? updateSummary(installed, pack, summary) : summary} />
            {review.asked.length ? (
              <Section title="Allow">
                {review.asked.map((need) => {
                  const label = `${needLabel(need)}${review.added.includes(need) ? ' (new)' : ''}`;
                  return (
                    <Row key={need} label={label}>
                      <Switch
                        accessibilityLabel={`Allow ${label}`}
                        disabled={phase === 'working'}
                        value={allowed.includes(need)}
                        onValueChange={(on) => setAllowed((list) => (on ? [...list, need] : list.filter((n) => n !== need)))}
                      />
                    </Row>
                  );
                })}
                {allowed.length < review.asked.length ? <Action title="Allow all" onPress={() => setAllowed(review.asked)} /> : null}
              </Section>
            ) : null}
            {review.removed.length ? <Feature icon="minus.circle" title="Removed by this update" body={review.removed.map(needLabel).join(', ')} /> : null}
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
