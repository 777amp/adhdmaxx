import { errorCode, HostError, type ErrorCode } from '../../src/errors';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActionSheetIOS, Alert, Appearance, AppState, Dimensions, type GestureResponderEvent, Platform, Share, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Console } from '../../src/console';
import { compilePlace, type Entry, type Place } from '../../src/logs';
import { collect } from '../../src/npm';
import { packageSource, fsCall, load, secrets, update, storageCall } from '../../src/store';
import { compile } from '../../src/compile';
import { denied, guestHtml, limiter, LOCKDOWN, parseEvent, unsupported, type Level, type MiniApp } from '../../src/core';
import { createDialogs, type Dialogs } from '../../src/dialogs';
import { deviceCall, type Native } from '../../src/device';
import { createEvents } from '../../src/events';
import { useKeyboardInset } from '../../src/keyboard';
import { isRevealTap, runChrome, trackTap, type Tap } from '../../src/layout';
import { Boundary, Rendered, Screens, Scroll, useScreens } from '../../src/render';
import { outline, warnings } from '../../src/ui-diagnostics';
import { parseUi, type UiNode } from '../../src/ui-schema';
import { launcherCall } from '../../src/launcher-sdk';
import { NET_OPEN_MAX, netFetch } from '../../src/net';
import { grantKeys, needLabel, requestable, withGrants } from '../../src/permissions';
import { findTarget, handoff, parseProgress, type Progress } from '../../src/run-sdk';
import { notifyCall } from '../../src/notify';
import { currentLocation, notifier, sources } from '../../src/system';
import { Action, color, font, size, space, State } from '../../src/ui';

let jumpSeq = 0;

const native: Native = {
  location: currentLocation,
  readClipboard: () => Clipboard.getStringAsync(),
  writeClipboard: (text) => Clipboard.setStringAsync(text),
  share: async (message) => (await Share.share({ message })).action === Share.sharedAction,
  info: () => {
    const { width, height, fontScale } = Dimensions.get('window');
    return {
      os: Platform.OS,
      version: String(Platform.Version),
      width,
      height,
      fontScale,
      theme: Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
      locale: Intl.DateTimeFormat().resolvedOptions().locale,
      app: Constants.expoConfig?.version ?? '',
    };
  },
  haptic: (type) => {
    if (type === 'selection') return Haptics.selectionAsync();
    if (type === 'success' || type === 'warning' || type === 'error') {
      const kind = { success: Haptics.NotificationFeedbackType.Success, warning: Haptics.NotificationFeedbackType.Warning, error: Haptics.NotificationFeedbackType.Error };
      return Haptics.notificationAsync(kind[type]);
    }
    const style = { light: Haptics.ImpactFeedbackStyle.Light, medium: Haptics.ImpactFeedbackStyle.Medium, heavy: Haptics.ImpactFeedbackStyle.Heavy };
    return Haptics.impactAsync(style[type]);
  },
  photo: async (source) => {
    if (source === 'take' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      throw new HostError('permission', 'Camera access is off. Allow it for Expo Go in iOS Settings.');
    }
    const picked = await (source === 'take' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'] });
    const asset = picked.assets?.[0];
    if (picked.canceled || !asset) return null;
    const context = ImageManipulator.manipulate(asset.uri);
    if (Math.max(asset.width, asset.height) > 1024) context.resize(asset.width >= asset.height ? { width: 1024 } : { height: 1024 });
    const out = await (await context.renderAsync()).saveAsync({ base64: true, compress: 0.6, format: SaveFormat.JPEG });
    return { uri: `data:image/jpeg;base64,${out.base64}`, width: out.width, height: out.height };
  },
};

const dialogs = createDialogs({
  alert: (title, message) => new Promise((done) => Alert.alert(title, message, [{ text: 'OK', onPress: () => done() }])),
  confirm: (title, message, ok, destructive) =>
    new Promise((done) =>
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel', onPress: () => done(false) },
        { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => done(true) },
      ]),
    ),
  choose: (title, options) => new Promise((done) => ActionSheetIOS.showActionSheetWithOptions({ title, options: ['Cancel', ...options], cancelButtonIndex: 0 }, (i) => done(i - 1))),
  prompt: (title, message, value, secure) =>
    new Promise((done) =>
      Alert.prompt(
        title,
        message,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => done(null) },
          { text: 'OK', onPress: (text?: unknown) => done(typeof text === 'string' ? text : '') },
        ],
        secure ? 'secure-text' : 'plain-text',
        value,
      ),
    ),
  announce: (text) => AccessibilityInfo.announceForAccessibility(text),
} satisfies Dialogs);

export default function Run() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const [revealed, setRevealed] = useState(false);
  const tap = useRef<Tap | null>(null);
  // Leaving the app pauses a run; it does not end it.
  const [away, setAway] = useState(false);
  const wasAway = useRef(false);
  const { height } = useWindowDimensions();
  const web = useRef<WebView<object>>(null);
  const { ref: keyboardRef, inset: keyboardInset } = useKeyboardInset();
  const [ui, setUi] = useState<UiNode | null>(null);
  const [app, setApp] = useState<MiniApp | null>();
  const [off, setOff] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  // Survives Restart and a trip to the editor.
  const input = useRef<unknown>(null);
  // Granted during this run: added without reloading the guest.
  const grants = useRef<string[]>([]);
  const [loadError, setLoadError] = useState('');
  const [run, setRun] = useState(0);
  const allow = useRef(limiter());
  const current = useRef(0);
  const began = useRef(0);
  const beat = useRef(0);
  const busy = useRef(0);
  const [waiting, setWaiting] = useState(0);
  const requests = useRef(new Map<number, AbortController>());
  const events = useRef<ReturnType<typeof createEvents>>(null);
  const cancel = useCallback(() => {
    events.current?.clear();
    events.current = null;
    requests.current.forEach((c) => {
      c.abort();
    });
    requests.current.clear();
  }, []);
  const [status, setStatus] = useState<'Running' | 'Done' | 'Failed' | 'Stopped'>('Running');
  const [logs, setLogs] = useState<Entry[]>([]);
  // Undefined follows the run: shown after a failure, or in development once something is logged.
  const [consoleOpen, setConsoleOpen] = useState<boolean>();
  const [searching, setSearching] = useState(false);
  const log = useCallback((text: string, level: Level = 'log', at?: Place) => setLogs((l) => [...l.slice(-99), { level, text, at }]), []);
  const openError = ({ file, line }: Place) => {
    const target = `line=${line ?? ''}&file=${encodeURIComponent(file ?? '')}&at=${++jumpSeq}`;
    if (from === 'edit') router.dismissTo(`/edit/${id}?${target}`);
    else router.push(`/edit/${id}?from=run&${target}`);
  };
  const press = (handler: string, value?: string | number | boolean) => web.current?.injectJavaScript(`window.__ui(${JSON.stringify(handler)},${JSON.stringify(value)});true;`);
  const nav = useScreens(ui, press);
  const nested = status !== 'Stopped' && nav.canBack;
  const warned = useRef(new Set<string>());
  const compileError = useRef<{ id: string; error: string } | undefined>(undefined);
  const restart = useCallback(() => {
    warned.current.clear();
    cancel();
    busy.current = 0;
    setWaiting(0);
    setUi(null);
    setProgress(null);
    setLogs([]);
    setConsoleOpen(undefined);
    setSearching(false);
    setStatus('Running');
    allow.current = limiter();
    began.current = Date.now();
    beat.current = 0;
    current.current += 1;
    setRun(current.current);
    // A failed build has no guest to restart: show its error again.
    const failed = compileError.current;
    if (failed?.id === id) {
      setStatus('Failed');
      log(failed.error, 'error', compilePlace(failed.error));
    }
  }, [cancel, log, id]);
  const stop = useCallback(
    (reason?: string) => {
      cancel();
      current.current += 1;
      setStatus('Stopped');
      if (reason) log(reason, 'error');
    },
    [cancel, log],
  );
  const script = app?.kind === 'script';
  // A script's output is its point, so its console is always available.
  const dev = !!app?.devMode || script;
  const [built, setBuilt] = useState<{ for: MiniApp; html: string }>();
  const html = built && built.for === app ? built.html : undefined;
  useEffect(() => {
    compileError.current = undefined;
    if (!app) return;
    let left = false;
    (async () => {
      const out = compile(app.code, app.files, app.ts);
      const packages = await collect(out.code, out.files, packageSource);
      if (!left) setBuilt({ for: app, html: guestHtml(out.code, out.files, packages, input.current) });
    })().catch((e) => {
      if (left) return;
      const error = e instanceof Error ? e.message : String(e);
      compileError.current = { id: app.id, error };
      setStatus('Failed');
      log(error, 'error', compilePlace(error));
    });
    return () => {
      left = true;
    };
  }, [app, log]);
  useFocusEffect(
    useCallback(() => {
      let left = false;
      setRevealed(false);
      load().then(
        (l) => {
          if (!left) {
            const found = l.apps.find((a) => a.id === id);
            setLoadError('');
            grants.current = [];
            input.current = handoff.take(id) ?? input.current;
            setOff(!!found?.disabled);
            setApp(found && !found.disabled ? found : null);
            compileError.current = undefined;
            restart();
          }
        },
        (e) => {
          if (!left) {
            setLoadError(String(e));
            setApp(null);
          }
        },
      );
      // Leaving the screen ends the guest: unmounting the WebView drops its timers and requests.
      return () => {
        left = true;
        cancel();
        current.current += 1;
        setApp(undefined);
      };
    }, [id, restart, cancel]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') wasAway.current = true;
      setAway(s === 'background');
    });
    return () => sub.remove();
  }, []);
  const finished = script && status === 'Done';
  // Once the guest has pinged, 5 s of silence means its thread is stuck.
  useEffect(() => {
    // A finished script has no guest left to watch.
    if (status === 'Stopped' || finished || !app) return;
    let last = Date.now();
    const t = setInterval(() => {
      const now = Date.now();
      // Silence while the app is away, or across a gap in this timer, is iOS pausing everything.
      if (AppState.currentState !== 'active' || now - last > 2500) {
        if (beat.current) beat.current = now;
      } else if (!busy.current && beat.current && now - beat.current > 5000) stop('Stopped: app not responding');
      last = now;
    }, 1000);
    return () => clearInterval(t);
  }, [status, finished, app, stop]);
  const startup = useRef({ run: -1, spent: 0 });
  useEffect(() => {
    // Counts only while the guest is loaded and no host call is open: the share sheet and paste prompt wait for the user.
    if (status !== 'Running' || !app || !html || waiting || away) return;
    if (startup.current.run !== run) startup.current = { run, spent: 0 };
    const clock = startup.current,
      since = Date.now();
    const t = setTimeout(() => stop('Stopped: startup took over 10 s'), Math.max(0, 10_000 - clock.spent));
    return () => {
      clearTimeout(t);
      clock.spent += Date.now() - since;
    };
  }, [status, run, app, html, waiting, away, stop]);

  const onMessage = async (raw: string) => {
    if (status === 'Stopped' || run !== current.current) return;
    if (!allow.current(Date.now())) return stop('Too many messages');
    const m = parseEvent(raw);
    if (!m || !app) return;
    if (m.method === 'log') return log(m.text, m.level);
    if (m.method === 'ping') {
      beat.current = Date.now();
      return;
    }
    if (m.method === 'done') {
      // R61: build, load and first run, as the user feels it.
      if (dev) log(`Finished in ${Date.now() - began.current} ms`);
      if (m.result !== undefined) log(`Result: ${m.result}`);
      if (script) {
        cancel();
        setProgress(null);
      }
      return setStatus((s) => (s === 'Running' ? 'Done' : s));
    }
    if (m.method === 'error') {
      setStatus('Failed');
      const at = m.file ? `${m.file}${m.line ? `:${m.line}` : ''}: ` : m.line ? `Line ${m.line}: ` : '';
      return log(`${at}${m.name && m.name !== 'Error' ? `${m.name}: ` : ''}${m.text}`, 'error', m.file || m.line ? { file: m.file, line: m.line } : undefined);
    }
    const target = web.current;
    const reply = (ok: boolean, v: unknown, code?: ErrorCode) =>
      run === current.current && target?.injectJavaScript(`window.__reply(${m.id},${ok},${JSON.stringify(v ?? null)},${JSON.stringify(code)});true;`);
    const held = grants.current.length ? withGrants(app, [...grantKeys(app), ...grants.current]) : app;
    const never = unsupported(app, m.method);
    if (never) return reply(false, never, 'unsupported');
    const refused = denied(held, m.method, m.key);
    if (refused) return reply(false, refused, 'permission');
    busy.current += 1;
    setWaiting((n) => n + 1);
    try {
      if (m.method.startsWith('storage.')) reply(true, await storageCall(app.id, m.method, m.key, m.value));
      else if (m.method === 'ui.render') {
        if (run === current.current) {
          const tree = parseUi(m.value);
          setUi(tree);
          for (const w of warnings(tree))
            if (!warned.current.has(w)) {
              warned.current.add(w);
              log(w, 'warn');
            }
        }
        reply(true, null);
      } else if (m.method === 'permissions.list') reply(true, grantKeys(held));
      else if (m.method === 'permissions.request') {
        requestable(app, m.key);
        if (grantKeys(held).includes(m.key)) return reply(true, true);
        const ok = await dialogs('ui.confirm', { message: `Allow ${app.name} to use ${needLabel(m.key)}?`, ok: 'Allow' });
        if (!ok || run !== current.current) return reply(true, false);
        await update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === app.id ? withGrants(a, [...new Set([...grantKeys(a), m.key])]) : a)) }));
        grants.current.push(m.key);
        reply(true, true);
      } else if (m.method === 'run.progress') {
        if (run === current.current) setProgress(parseProgress(m.value));
        reply(true, null);
      } else if (m.method === 'run.open') {
        const target = findTarget((await load()).apps, m.key, app.id);
        const ok = await dialogs('ui.confirm', { message: `Open ${target.name}?`, ok: 'Open' });
        if (!ok || run !== current.current) return reply(true, false);
        handoff.set(target.id, m.value);
        reply(true, true);
        router.replace(`/run/${target.id}`);
      } else if (m.method.startsWith('ui.')) reply(true, await dialogs(m.method, m.value));
      else if (m.method.startsWith('fs.')) reply(true, await fsCall(app.id, m.method, m.key, m.value));
      else if (m.method.startsWith('secrets.')) reply(true, await secrets(app.id, m.method, m.key, m.value));
      else if (m.method === 'net.abort') {
        requests.current.get(Number(m.key))?.abort();
        reply(true, null);
      } else if (m.method === 'net.fetch') {
        if (requests.current.size >= NET_OPEN_MAX) return reply(false, `Too many requests at once (limit ${NET_OPEN_MAX})`, 'limit');
        const abort = new AbortController();
        requests.current.set(m.id, abort);
        try {
          reply(true, await netFetch(m.key, m.value, held.hosts ?? [], fetch, abort));
        } finally {
          requests.current.delete(m.id);
        }
      } else if (m.method.startsWith('launcher.')) {
        let result: unknown = null;
        await update((l) => {
          const r = launcherCall(l, m.method, m.key, m.value);
          result = r.result;
          return r.lib;
        });
        reply(true, result);
      } else if (m.method.startsWith('notify.')) reply(true, await notifyCall(notifier, app.id, m.method, m.key, m.value));
      else if (m.method.startsWith('events.')) {
        events.current ??= createEvents(sources(app.id), (name, data) => {
          if (run === current.current) web.current?.injectJavaScript(`window.__emit(${JSON.stringify(name)},${JSON.stringify(data)});true;`);
        });
        reply(true, m.method === 'events.on' ? await events.current.on(m.key) : events.current.off(m.key));
      } else reply(true, await deviceCall(native, m.method, m.key, m.value));
    } catch (e) {
      reply(false, e instanceof Error ? e.message : String(e), errorCode(e));
    } finally {
      if (run === current.current) {
        busy.current -= 1;
        if (beat.current) beat.current = Date.now();
        setWaiting((n) => n - 1);
      }
    }
  };

  const broken = status === 'Failed' || status === 'Stopped';
  const chrome = app === undefined ? { header: false, tools: false, exit: false } : runChrome({ dev, topBar: app === null || app.topBar, revealed, broken });
  const showConsole = dev && (consoleOpen ?? (broken || logs.length > 0));
  // Native touches arrive even while the guest is frozen.
  const touch = (e: GestureResponderEvent) => {
    tap.current = trackTap(tap.current, e.nativeEvent);
  };
  const lift = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length) return;
    if (isRevealTap(tap.current, e.nativeEvent.timestamp)) setRevealed((v) => !v);
    tap.current = null;
  };
  const stopOrRestart = broken || finished ? <Action title="Restart" icon="arrow.clockwise" onPress={restart} /> : <Action title="Stop" icon="stop.fill" danger onPress={() => stop()} />;

  return (
    <View
      ref={keyboardRef}
      onTouchStart={touch}
      onTouchMove={touch}
      onTouchEnd={lift}
      onTouchCancel={lift}
      style={{ flex: 1, backgroundColor: color.bg, paddingBottom: keyboardInset, paddingTop: chrome.header ? 0 : top }}
    >
      <Stack.Screen
        options={{
          headerShown: chrome.header,
          title: (status !== 'Stopped' && nav.title) || app?.name || '',
          headerTransparent: false,
          // While a mini-app screen is pushed, back and swipe belong to it, not to the app list.
          gestureEnabled: !nested,
          headerBackVisible: !nested && (app === null || chrome.tools || !!app?.topBar),
          headerLeft: nested
            ? () => (
                <View style={{ flexDirection: 'row' }}>
                  {chrome.exit ? <Action title="Exit app" icon="xmark" onPress={() => router.back()} /> : null}
                  <Action title="Back" icon="chevron.left" onPress={nav.back} />
                </View>
              )
            : chrome.exit && !app?.topBar
              ? () => <Action title="Exit app" icon="xmark" onPress={() => router.back()} />
              : undefined,
          headerRight: chrome.tools
            ? () => (
                <View style={{ flexDirection: 'row' }}>
                  {ui && status !== 'Stopped' ? <Action title="Inspect UI" icon="list.bullet.indent" onPress={() => log(outline(ui))} /> : null}
                  <Action title={showConsole ? 'Hide console' : 'Show console'} icon="terminal" onPress={() => setConsoleOpen(!showConsole)} />
                  {app ? <Action title="Edit app" icon="gearshape" onPress={() => router.push(`/edit/${id}?from=run`)} /> : null}
                  {stopOrRestart}
                </View>
              )
            : chrome.exit
              ? () => (
                  <View style={{ flexDirection: 'row' }}>
                    {app ? <Action title="Edit app" icon="gearshape" onPress={() => router.push(`/edit/${id}?from=run`)} /> : null}
                    {stopOrRestart}
                  </View>
                )
              : undefined,
        }}
      />
      {app === null && <State message={loadError || (off ? 'Deactivated. Hold it in the launcher and choose Activate.' : 'Mini-app not found')} />}
      {/* Without development mode there is no console, so a dead run must not be a blank screen. */}
      {app && !dev && (status === 'Stopped' || (status === 'Failed' && !html)) && (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <State error={logs.at(-1)?.text ?? 'This mini-app stopped.'} />
          <Action title="Restart" onPress={restart} />
          <Action title="Close" onPress={() => router.back()} />
        </View>
      )}
      {progress && !broken && (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={progress.label || 'Progress'}
          accessibilityValue={{ min: 0, max: 100, now: Math.round((progress.value ?? 0) * 100) }}
          style={{ paddingHorizontal: space.m, paddingVertical: space.s, gap: space.xs }}
        >
          {progress.label ? <Text style={[font.caption, { color: color.dim }]}>{progress.label}</Text> : null}
          <View style={{ height: 4, borderRadius: 2, backgroundColor: color.line }}>
            <View style={{ height: 4, borderRadius: 2, width: `${(progress.value ?? 0) * 100}%`, backgroundColor: color.tint }} />
          </View>
        </View>
      )}
      {finished && (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <State message="Finished" />
          <Action title="Run again" icon="arrow.clockwise" onPress={restart} />
        </View>
      )}
      {html && status !== 'Stopped' && !finished && (
        <View style={{ flex: 1 }}>
          {/* Stays mounted under a native screen: it is what runs the guest. */}
          <View style={{ flex: 1 }} accessibilityElementsHidden={!!ui}>
            <WebView<object>
              key={run}
              ref={web}
              source={{ html }}
              injectedJavaScriptBeforeContentLoaded={LOCKDOWN}
              injectedJavaScriptBeforeContentLoadedForMainFrameOnly={false}
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={(r) => r.url === 'about:blank'}
              incognito
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically={false}
              sharedCookiesEnabled={false}
              allowFileAccess={false}
              mediaCapturePermissionGrantType="deny"
              allowsLinkPreview={false}
              hideKeyboardAccessoryView
              onMessage={(e) => onMessage(e.nativeEvent.data)}
              onContentProcessDidTerminate={() => {
                // iOS may reclaim a paused page: start it again, once per trip away.
                if (!wasAway.current) return stop('Guest process ended');
                wasAway.current = false;
                restart();
              }}
              style={{ flex: 1, backgroundColor: 'transparent' }}
            />
          </View>
          {ui?.type === 'navigation' ? (
            <Screens nav={nav} press={press} bottom={showConsole ? 0 : bottom} onError={(m) => log(m, 'error')} />
          ) : ui ? (
            <Scroll overlay bottom={showConsole ? 0 : bottom}>
              <Boundary node={ui} onError={(m) => log(m, 'error')}>
                <Rendered node={ui} press={press} />
              </Boundary>
            </Scroll>
          ) : null}
        </View>
      )}
      {showConsole && (keyboardInset === 0 || searching) && (
        <Console
          logs={logs}
          status={status}
          height={Math.max(size.console, height * 0.34) + bottom}
          bottom={bottom}
          onClear={() => setLogs([])}
          onClose={() => {
            setSearching(false);
            setConsoleOpen(false);
          }}
          onRestart={restart}
          onOpen={openError}
          onSearching={setSearching}
        />
      )}
    </View>
  );
}
