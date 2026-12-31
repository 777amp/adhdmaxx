import { startBackground } from '../src/background';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Alert, useColorScheme } from 'react-native';
import { HintBar } from '../src/hint-bar';
import { File } from 'expo-file-system';
import { incoming, LINK_INPUT_MAX, linkTarget } from '../src/links';
import { handoff } from '../src/run-sdk';
import { shortcutScripts } from '../src/shortcuts';
import { publishScripts, shortcuts } from '../src/shortcuts-native';
import { indexApps, listenSpotlight } from '../src/spotlight';
import { load, publishShortcuts } from '../src/store';
import { dark } from '../src/theme';
import { applyTheme } from '../src/ui';

const darkTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: dark.accent, background: dark.bg, card: dark.bg, text: dark.text, border: dark.line, notification: dark.danger },
};

export default function Layout() {
  const scheme = useColorScheme();
  useEffect(() => {
    load().then(
      (l) => {
        applyTheme(l.theme);
        publishScripts(l.apps);
        indexApps(l.apps);
      },
      () => {},
    );
  }, []);
  // S66: a run asked for by the Shortcuts app, waiting at launch or sent while open.
  useEffect(() => {
    if (!shortcuts) return;
    const native = shortcuts;
    publishShortcuts().catch((e) => console.warn(e));
    const start = async () => {
      const request = native.take();
      if (!request) return;
      try {
        if (!shortcutScripts((await load()).apps).some((a) => a.id === request.id)) return native.finish(request.token, null, 'This script is not allowed in Shortcuts');
        handoff.set(request.id, request.input ?? null);
        router.push(`/run/${request.id}?shortcut=${request.token}`);
      } catch (e) {
        native.finish(request.token, null, String(e));
        Alert.alert('Shortcut failed', String(e));
      }
    };
    const sub = native.addListener('onRequest', start);
    start();
    return () => sub.remove();
  }, []);
  useEffect(() => listenSpotlight(), []);
  // S67a: a link accepted by +native-intent. One question at a time; later links are dropped while it shows.
  const asking = useRef(false);
  useEffect(() => {
    const open = async () => {
      let request = incoming.take();
      if (!request || asking.current) return;
      asking.current = true;
      const done = () => {
        asking.current = false;
      };
      if ('file' in request) {
        try {
          const file = new File(request.file);
          // UTF-8 is at most 4 bytes a character.
          const text = file.size <= LINK_INPUT_MAX * 4 ? await file.text() : null;
          file.delete();
          if (text === null || text.length > LINK_INPUT_MAX) return Alert.alert('File too large', `Up to ${LINK_INPUT_MAX} characters.`, [{ text: 'OK', onPress: done }]);
          request = { shared: text };
        } catch (e) {
          done();
          return Alert.alert('File failed', String(e));
        }
      }
      if ('shared' in request) {
        const { shared } = request;
        const text = shared.length > 200 ? `${shared.slice(0, 200)}…` : shared;
        // Shared text can be passed to any app with Allow links on; the choice is the confirmation.
        const targets = await load().then(
          (l) => l.apps.filter((a) => a.links && !a.disabled).slice(0, 8),
          () => [],
        );
        return Alert.alert('Received from Share', text, [
          ...targets.map((a) => ({
            text: `Send to ${a.name}`,
            onPress: () => {
              done();
              handoff.set(a.id, shared);
              router.push(`/run/${a.id}`);
            },
          })),
          { text: 'Close', style: 'cancel' as const, onPress: done },
        ]);
      }
      try {
        const app = linkTarget((await load()).apps, request.id);
        if (!app) return Alert.alert('Link not allowed', 'No mini-app with Allow links on matches this link.', [{ text: 'OK', onPress: done }]);
        const preview = request.input === null ? '' : `\n\nInput: ${request.input.length > 200 ? `${request.input.slice(0, 200)}…` : request.input}`;
        Alert.alert(`Open ${app.name}?`, `A link asked to run it.${preview}`, [
          { text: 'Cancel', style: 'cancel', onPress: done },
          {
            text: 'Open',
            onPress: () => {
              done();
              handoff.set(app.id, request.input);
              router.push(`/run/${app.id}`);
            },
          },
        ]);
      } catch (e) {
        done();
        Alert.alert('Link failed', String(e));
      }
    };
    const stop = incoming.listen(open);
    open();
    return stop;
  }, []);
  return (
    <ThemeProvider value={scheme === 'dark' ? darkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={{ title: 'ADHDMaxx' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings', headerLargeTitle: true }} />
        <Stack.Screen name="testing" options={{ title: 'Tests' }} />
        <Stack.Screen name="whatsnew" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="install" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="permissions" options={{ title: 'Permissions' }} />
        <Stack.Screen name="workspace" options={{ title: 'Workspace' }} />
        <Stack.Screen name="reference" options={{ title: 'SDK reference' }} />
        <Stack.Screen name="data/[id]" options={{ title: 'Data' }} />
        <Stack.Screen name="edit/[id]" options={{ title: 'Edit' }} />
        <Stack.Screen name="run/[id]" options={{ title: '', headerShown: false }} />
      </Stack>
      <HintBar />
    </ThemeProvider>
  );
}

startBackground().catch((e) => console.warn('background', e));
