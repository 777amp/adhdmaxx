import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { compile } from '../../src/compile';
import { denied, guestHtml, limiter, parseEvent, type Level, type MiniApp } from '../../src/core';
import { netFetch } from '../../src/net';
import { fsCall, getData, load, secrets, setData } from '../../src/store';
import { Action, color, font, Icon, size, space, State } from '../../src/ui';

export default function Run() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const web = useRef<WebView<object>>(null);
  const [app, setApp] = useState<MiniApp | null>();
  const [run, setRun] = useState(0);
  const allow = useRef(limiter());
  const current = useRef(0);
  const beat = useRef(0);
  const requests = useRef(new Set<AbortController>());
  const cancel = () => { requests.current.forEach((c) => c.abort()); requests.current.clear(); };
  const [status, setStatus] = useState<'Running' | 'Done' | 'Failed' | 'Stopped'>('Running');
  const [logs, setLogs] = useState<{ level: Level; text: string }[]>([]);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const log = (text: string, level: Level = 'log') => setLogs((l) => [...l.slice(-99), { level, text }]);

  const restart = () => { cancel(); setLogs([]); setStatus('Running'); allow.current = limiter(); beat.current = 0; current.current += 1; setRun(current.current); };
  const stop = (reason?: string) => { cancel(); current.current += 1; setStatus('Stopped'); if (reason) log(reason, 'error'); };
  const built = useMemo(() => {
    if (!app) return;
    try {
      const out = compile(app.code, app.files, app.ts);
      return { html: guestHtml(out.code, out.files) };
    } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
  }, [app]);
  useEffect(() => { if (built?.error) { setStatus('Failed'); log(built.error, 'error'); } }, [built, run]);
  useFocusEffect(useCallback(() => {
    let left = false;
    load().then((l) => { if (!left) { setApp(l.apps.find((a) => a.id === id) ?? null); restart(); } }, (e) => log(String(e), 'error'));
    // Leaving the screen ends the guest: unmounting the WebView drops its timers and requests.
    return () => { left = true; cancel(); current.current += 1; setApp(undefined); };
  }, [id]));
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'background') stop('Stopped in background'); });
    return () => sub.remove();
  }, []);
  // Once the guest has pinged, 5 s of silence means its thread is stuck.
  useEffect(() => {
    if (status === 'Stopped' || !app) return;
    const t = setInterval(() => { if (beat.current && Date.now() - beat.current > 5000) stop('Stopped: app not responding'); }, 1000);
    return () => clearInterval(t);
  }, [status, run, app]);
  useEffect(() => {
    if (status !== 'Running' || !app) return;
    const t = setTimeout(() => stop('Stopped: startup took over 10 s'), 10_000);
    return () => clearTimeout(t);
  }, [status, run, app]);

  const onMessage = async (raw: string) => {
    if (status === 'Stopped' || run !== current.current) return;
    if (!allow.current(Date.now())) return stop('Too many messages');
    const m = parseEvent(raw);
    if (!m || !app) return;
    if (m.method === 'log') return log(m.text, m.level);
    if (m.method === 'ping') { beat.current = Date.now(); return; }
    if (m.method === 'done') {
      if (m.result !== undefined) log(`Result: ${m.result}`);
      return setStatus((s) => (s === 'Running' ? 'Done' : s));
    }
    if (m.method === 'error') {
      setStatus('Failed'); const at = m.file ? `${m.file}: ` : m.line ? `Line ${m.line}: ` : '';
      return log(`${at}${m.name && m.name !== 'Error' ? `${m.name}: ` : ''}${m.text}`, 'error');
    }
    const target = web.current;
    const reply = (ok: boolean, v: unknown) =>
      run === current.current && target?.injectJavaScript(`window.__reply(${m.id},${ok},${JSON.stringify(v ?? null)});true;`);
    const refused = denied(app, m.method);
    if (refused) return reply(false, refused);
    try {
      if (m.method === 'storage.get') reply(true, await getData(app.id, m.key));
      else if (m.method === 'storage.set') { await setData(app.id, m.key, m.value); reply(true, null); }
      else if (m.method.startsWith('fs.')) reply(true, await fsCall(app.id, m.method, m.key, m.value));
      else if (m.method.startsWith('secrets.')) reply(true, await secrets(app.id, m.method, m.key, m.value));
      else {
        const abort = new AbortController();
        requests.current.add(abort);
        try { reply(true, await netFetch(m.key, m.value, app.hosts ?? [], fetch, abort)); }
        finally { requests.current.delete(abort); }
      }
    } catch (e) { reply(false, e instanceof Error ? e.message : String(e)); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <Stack.Screen options={{ title: app?.name ?? '', headerTransparent: false, headerRight: () => <View style={{ flexDirection: 'row' }}>
        {app ? <Action title="Edit app" icon="gearshape" onPress={() => router.push(`/edit/${id}?from=run`)} /> : null}
        {status === 'Stopped' || status === 'Failed'
          ? <Action title="Restart" icon="arrow.clockwise" onPress={restart} />
          : <Action title="Stop" icon="stop.fill" danger onPress={() => stop()} />}
      </View> }} />
      {app === null && <State message="Mini-app not found" />}
      {built?.html && status !== 'Stopped' && (
        <WebView<object> key={run} ref={web} source={{ html: built.html }}
          originWhitelist={['*']} onShouldStartLoadWithRequest={(r) => r.url === 'about:blank'}
          incognito setSupportMultipleWindows={false} javaScriptCanOpenWindowsAutomatically={false}
          sharedCookiesEnabled={false} allowFileAccess={false} mediaCapturePermissionGrantType="deny" allowsLinkPreview={false}
          onMessage={(e) => onMessage(e.nativeEvent.data)}
          onContentProcessDidTerminate={() => stop('Guest process ended')}
          style={{ flex: 1, backgroundColor: 'transparent' }} />
      )}
      {(logs.length > 0 || status === 'Failed' || status === 'Stopped') && <ScrollView style={{ maxHeight: Math.max(size.console, height * 0.3), flexGrow: 0, backgroundColor: color.fill }}
        contentContainerStyle={{ padding: space.m, paddingBottom: space.m + bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.touch }}>
          <Icon size={16} tint={status === 'Failed' ? color.danger : color.dim}
            name={status === 'Done' ? 'checkmark.circle' : status === 'Failed' ? 'exclamationmark.triangle' : status === 'Stopped' ? 'stop.circle' : 'circle.dotted'} />
          <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: status === 'Failed' ? color.danger : color.dim }}>{status}</Text>
          {logs.length > 0 && <Action title={errorsOnly ? 'Show all' : 'Errors only'} onPress={() => setErrorsOnly((v) => !v)} />}
        </View>
        {logs.filter((e) => !errorsOnly || e.level === 'error').map((e, i) => (
          <Text key={i} selectable style={[font.log, { color: e.level === 'error' ? color.danger : e.level === 'warn' ? color.warn : color.text }]}>{e.text}</Text>
        ))}
      </ScrollView>}
    </View>
  );
}
