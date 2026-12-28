import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { Alert, useColorScheme } from 'react-native';
import { HintBar } from '../src/hint-bar';
import { handoff } from '../src/run-sdk';
import { shortcutScripts } from '../src/shortcuts';
import { publishScripts, shortcuts } from '../src/shortcuts-native';
import { load } from '../src/store';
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
      },
      () => {},
    );
  }, []);
  // S66: a run asked for by the Shortcuts app, waiting at launch or sent while open.
  useEffect(() => {
    if (!shortcuts) return;
    const native = shortcuts;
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
        <Stack.Screen name="edit/[id]" options={{ title: 'Edit' }} />
        <Stack.Screen name="run/[id]" options={{ title: '', headerShown: false }} />
      </Stack>
      <HintBar />
    </ThemeProvider>
  );
}
