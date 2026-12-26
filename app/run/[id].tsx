import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { guestHtml, parseEvent, type MiniApp } from '../../src/core';
import { getData, load, setData } from '../../src/store';
import { Action, color, space } from '../../src/ui';

export default function Run() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const web = useRef<WebView>(null);
  const [app, setApp] = useState<MiniApp>();
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<'Running' | 'Done' | 'Failed' | 'Stopped'>('Running');
  const [logs, setLogs] = useState<string[]>([]);
  const log = (t: string) => setLogs((l) => [...l.slice(-99), t]);

  const restart = () => { setLogs([]); setStatus('Running'); setRun((n) => n + 1); };
  useFocusEffect(useCallback(() => {
    load().then((l) => { setApp(l.apps.find((a) => a.id === id)); restart(); }, (e) => log(String(e)));
  }, [id]));
  useEffect(() => {
    if (status !== 'Running' || !app) return;
    const t = setTimeout(() => setStatus('Stopped'), 10_000);
    return () => clearTimeout(t);
  }, [status, run, app]);

  const onMessage = async (raw: string) => {
    const m = parseEvent(raw);
    if (!m || !app) return;
    if (m.method === 'log') return log(m.text);
    if (m.method === 'done') return setStatus((s) => (s === 'Running' ? 'Done' : s));
    if (m.method === 'error') { setStatus('Failed'); return log(m.text); }
    const target = web.current;
    const reply = (ok: boolean, v: unknown) =>
      target?.injectJavaScript(`window.__reply(${m.id},${ok},${JSON.stringify(v ?? null)});true;`);
    if (!app.storage) return reply(false, 'Storage permission not granted');
    try {
      if (m.method === 'storage.get') reply(true, await getData(app.id, m.key));
      else { await setData(app.id, m.key, m.value); reply(true, null); }
    } catch (e) { reply(false, String(e)); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Stack.Screen options={{ title: app?.name ?? '', headerRight: () => <Action title="Restart" onPress={restart} /> }} />
      {app && status !== 'Stopped' && (
        <WebView key={run} ref={web} source={{ html: guestHtml(app.code) }}
          originWhitelist={['*']} onShouldStartLoadWithRequest={(r) => r.url === 'about:blank'}
          incognito setSupportMultipleWindows={false} allowsLinkPreview={false}
          onMessage={(e) => onMessage(e.nativeEvent.data)}
          onContentProcessDidTerminate={() => { setStatus('Stopped'); log('Guest process ended'); }}
          style={{ flex: 1, backgroundColor: 'transparent' }} />
      )}
      <ScrollView style={{ maxHeight: 160, flexGrow: 0, backgroundColor: color.fill }}
        contentContainerStyle={{ padding: space.m, paddingBottom: 40 }}>
        <Text accessibilityLiveRegion="polite" style={{ color: status === 'Failed' ? color.danger : color.dim }}>{status}</Text>
        {logs.map((t, i) => <Text key={i} selectable style={{ color: color.text, fontFamily: 'Menlo', fontSize: 13 }}>{t}</Text>)}
      </ScrollView>
    </View>
  );
}
