import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { guestHtml, limiter, parseEvent, type Level, type MiniApp } from '../../src/core';
import { getData, load, setData } from '../../src/store';
import { Action, color, font, size, space, State } from '../../src/ui';

export default function Run() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const web = useRef<WebView<object>>(null);
  const [app, setApp] = useState<MiniApp | null>();
  const [run, setRun] = useState(0);
  const allow = useRef(limiter());
  const [status, setStatus] = useState<'Running' | 'Done' | 'Failed' | 'Stopped'>('Running');
  const [logs, setLogs] = useState<{ level: Level; text: string }[]>([]);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const log = (text: string, level: Level = 'log') => setLogs((l) => [...l.slice(-99), { level, text }]);

  const restart = () => { setLogs([]); setStatus('Running'); allow.current = limiter(); setRun((n) => n + 1); };
  useFocusEffect(useCallback(() => {
    load().then((l) => { setApp(l.apps.find((a) => a.id === id) ?? null); restart(); }, (e) => log(String(e), 'error'));
  }, [id]));
  useEffect(() => {
    if (status !== 'Running' || !app) return;
    const t = setTimeout(() => setStatus('Stopped'), 10_000);
    return () => clearTimeout(t);
  }, [status, run, app]);

  const onMessage = async (raw: string) => {
    if (status === 'Stopped') return;
    if (!allow.current(Date.now())) { setStatus('Stopped'); return log('Too many messages', 'error'); }
    const m = parseEvent(raw);
    if (!m || !app) return;
    if (m.method === 'log') return log(m.text, m.level);
    if (m.method === 'done') return setStatus((s) => (s === 'Running' ? 'Done' : s));
    if (m.method === 'error') { setStatus('Failed'); return log(m.line ? `Line ${m.line}: ${m.text}` : m.text, 'error'); }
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
      <Stack.Screen options={{ title: app?.name ?? '', headerTransparent: false, headerRight: () => status === 'Stopped' || status === 'Failed'
        ? <Action title="Restart" onPress={restart} />
        : <Action title="Stop" danger onPress={() => setStatus('Stopped')} /> }} />
      {app === null && <State message="Mini-app not found" />}
      {app && status !== 'Stopped' && (
        <WebView<object> key={run} ref={web} source={{ html: guestHtml(app.code) }}
          originWhitelist={['*']} onShouldStartLoadWithRequest={(r) => r.url === 'about:blank'}
          incognito setSupportMultipleWindows={false} allowsLinkPreview={false}
          onMessage={(e) => onMessage(e.nativeEvent.data)}
          onContentProcessDidTerminate={() => { setStatus('Stopped'); log('Guest process ended', 'error'); }}
          style={{ flex: 1, backgroundColor: 'transparent' }} />
      )}
      {(logs.length > 0 || status === 'Failed' || status === 'Stopped') && <ScrollView style={{ maxHeight: size.console, flexGrow: 0, backgroundColor: color.fill }}
        contentContainerStyle={{ padding: space.m, paddingBottom: space.l * 2 }}>
        <Text accessibilityLiveRegion="polite" style={{ color: status === 'Failed' ? color.danger : color.dim }}>{status}</Text>
        {logs.length > 0 && <Action title={errorsOnly ? 'Show all' : 'Errors only'} onPress={() => setErrorsOnly((v) => !v)} />}
        {logs.filter((e) => !errorsOnly || e.level === 'error').map((e, i) => (
          <Text key={i} selectable style={[font.log, { color: e.level === 'error' ? color.danger : e.level === 'warn' ? color.warn : color.text }]}>{e.text}</Text>
        ))}
      </ScrollView>}
    </View>
  );
}
