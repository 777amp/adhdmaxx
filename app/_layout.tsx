import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { HintBar } from '../src/hint-bar';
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
      (l) => applyTheme(l.theme),
      () => {},
    );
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
