import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActionSheetIOS, Alert, Appearance, AppState, Dimensions, type GestureResponderEvent, Platform, Pressable, ScrollView, Share, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { compilePlace, filterLogs, type Entry, type Filter, type Place } from '../../src/logs';
import { collect } from '../../src/npm';
import { packageSource, fsCall, getData, load, secrets, setData, update } from '../../src/store';
import { compile } from '../../src/compile';
import { denied, guestHtml, limiter, parseEvent, type Level, type MiniApp } from '../../src/core';
import { deviceCall, type Native } from '../../src/device';
import { createEvents } from '../../src/events';
import { useKeyboardInset } from '../../src/keyboard';
import { isRevealTap, runChrome, trackTap, type Tap } from '../../src/layout';
import { Boundary, Rendered, Screens, Scroll, useScreens } from '../../src/render';
import { outline, warnings } from '../../src/ui-diagnostics';
import { parseUi, type UiNode } from '../../src/ui-schema';
import { launcherCall } from '../../src/launcher-sdk';
import { netFetch } from '../../src/net';
import { notifyCall } from '../../src/notify';
import { currentLocation, notifier, sources } from '../../src/system';
import { Action, color, font, Icon, size, space, State } from '../../src/ui';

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
      throw new Error('Camera access is off. Allow it for Expo Go in iOS Settings.');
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

export default function Run() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { top, bottom } = useSafeAreaInsets();
  const [revealed, setRevealed] = useState(false);
  const tap = useRef<Tap | null>(null);
  const paused = useRef(false);
  const { height } = useWindowDimensions();
  const web = useRef<WebView<object>>(null);
  const { ref: keyboardRef, inset: keyboardInset } = useKeyboardInset();
  const [ui, setUi] = useState<UiNode | null>(null);
  const [app, setApp] = useState<MiniApp | null>();
  const [off, setOff] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [run, setRun] = useState(0);
  const allow = useRef(limiter());
  const current = useRef(0);
  const beat = useRef(0);
  const busy = useRef(0);
  const [waiting, setWaiting] = useState(0);
  const requests = useRef(new Set<AbortController>());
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
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const log = useCallback((text: string, level: Level = 'log', at?: Place) => setLogs((l) => [...l.slice(-99), { level, text, at }]), []);
  const openError = ({ file, line }: Place) => {
    const target = `line=${line ?? ''}&file=${encodeURIComponent(file ?? '')}&at=${++jumpSeq}`;
    if (from === 'edit') router.dismissTo(`/edit/${id}?${target}`);
    else router.push(`/edit/${id}?from=run&${target}`);
  };
  const chooseFilter = () =>
    ActionSheetIOS.showActionSheetWithOptions({ options: ['Cancel', 'All messages', 'Warnings and errors', 'Errors only', 'Search text'], cancelButtonIndex: 0 }, (i) => {
      if (i >= 1 && i <= 3) {
        setFilter((['all', 'warn', 'error'] as const)[i - 1]!);
        setQuery('');
      }
      if (i === 4) Alert.prompt('Search console', undefined, setQuery, 'plain-text', query);
    });
  const shown = filterLogs(logs, filter, query);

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
    setLogs([]);
    setStatus('Running');
    allow.current = limiter();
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
  // Running from the editor counts as development.
  const dev = !!app?.devMode || from === 'edit';
  const statusRef = useRef(status),
    devRef = useRef(dev);
  useEffect(() => {
    statusRef.current = status;
    devRef.current = dev;
  });
  const [built, setBuilt] = useState<{ for: MiniApp; html: string }>();
  const html = built && built.for === app ? built.html : undefined;
  useEffect(() => {
    compileError.current = undefined;
    if (!app) return;
    let left = false;
    (async () => {
      const out = compile(app.code, app.files, app.ts);
      const packages = await collect(out.code, out.files, packageSource);
      if (!left) setBuilt({ for: app, html: guestHtml(out.code, out.files, packages) });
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
      if (s === 'background') {
        // A failed or stopped run keeps its status; only its native work is released.
        if (statusRef.current === 'Running' || statusRef.current === 'Done') {
          paused.current = true;
          stop('Stopped in background');
        } else cancel();
      }
      // As its own app, it simply starts again when you come back.
      else if (s === 'active' && paused.current && !devRef.current) {
        paused.current = false;
        restart();
      }
    });
    return () => sub.remove();
  }, [stop, restart, cancel]);
  // Once the guest has pinged, 5 s of silence means its thread is stuck.
  useEffect(() => {
    if (status === 'Stopped' || !app) return;
    const t = setInterval(() => {
      if (!busy.current && beat.current && Date.now() - beat.current > 5000) stop('Stopped: app not responding');
    }, 1000);
    return () => clearInterval(t);
  }, [status, app, stop]);
  const startup = useRef({ run: -1, spent: 0 });
  useEffect(() => {
    // Counts only while the guest is loaded and no host call is open: the share sheet and paste prompt wait for the user.
    if (status !== 'Running' || !app || !html || waiting) return;
    if (startup.current.run !== run) startup.current = { run, spent: 0 };
    const clock = startup.current,
      since = Date.now();
    const t = setTimeout(() => stop('Stopped: startup took over 10 s'), Math.max(0, 10_000 - clock.spent));
    return () => {
      clearTimeout(t);
      clock.spent += Date.now() - since;
    };
  }, [status, run, app, html, waiting, stop]);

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
      if (m.result !== undefined) log(`Result: ${m.result}`);
      return setStatus((s) => (s === 'Running' ? 'Done' : s));
    }
    if (m.method === 'error') {
      setStatus('Failed');
      const at = m.file ? `${m.file}${m.line ? `:${m.line}` : ''}: ` : m.line ? `Line ${m.line}: ` : '';
      return log(`${at}${m.name && m.name !== 'Error' ? `${m.name}: ` : ''}${m.text}`, 'error', m.file || m.line ? { file: m.file, line: m.line } : undefined);
    }
    const target = web.current;
    const reply = (ok: boolean, v: unknown) => run === current.current && target?.injectJavaScript(`window.__reply(${m.id},${ok},${JSON.stringify(v ?? null)});true;`);
    const refused = denied(app, m.method, m.key);
    if (refused) return reply(false, refused);
    busy.current += 1;
    setWaiting((n) => n + 1);
    try {
      if (m.method === 'storage.get') reply(true, await getData(app.id, m.key));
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
      } else if (m.method === 'storage.set') {
        await setData(app.id, m.key, m.value);
        reply(true, null);
      } else if (m.method.startsWith('fs.')) reply(true, await fsCall(app.id, m.method, m.key, m.value));
      else if (m.method.startsWith('secrets.')) reply(true, await secrets(app.id, m.method, m.key, m.value));
      else if (m.method === 'net.fetch') {
        const abort = new AbortController();
        requests.current.add(abort);
        try {
          reply(true, await netFetch(m.key, m.value, app.hosts ?? [], fetch, abort));
        } finally {
          requests.current.delete(abort);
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
      reply(false, e instanceof Error ? e.message : String(e));
    } finally {
      if (run === current.current) {
        busy.current -= 1;
        if (beat.current) beat.current = Date.now();
        setWaiting((n) => n - 1);
      }
    }
  };

  const broken = status === 'Failed' || status === 'Stopped';
  const chrome =
    app === undefined
      ? { header: false, tools: false, exit: false }
      : runChrome({ dev: dev || app === null, topBar: app?.topBar, revealed, broken, navigation: ui?.type === 'navigation' && status !== 'Stopped' });
  // Native touches arrive even while the guest is frozen.
  const touch = (e: GestureResponderEvent) => {
    tap.current = trackTap(tap.current, e.nativeEvent);
  };
  const lift = (e: GestureResponderEvent) => {
    if (e.nativeEvent.touches.length) return;
    if (!dev && isRevealTap(tap.current, e.nativeEvent.timestamp)) setRevealed((v) => !v);
    tap.current = null;
  };
  const stopOrRestart = broken ? <Action title="Restart" icon="arrow.clockwise" onPress={restart} /> : <Action title="Stop" icon="stop.fill" danger onPress={() => stop()} />;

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
          headerBackVisible: !nested && (chrome.tools || !!app?.topBar),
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
                  {app ? <Action title="Edit app" icon="gearshape" onPress={() => router.push(`/edit/${id}?from=run`)} /> : null}
                  {stopOrRestart}
                </View>
              )
            : chrome.exit
              ? () => stopOrRestart
              : undefined,
        }}
      />
      {app === null && <State message={loadError || (off ? 'Deactivated. Hold it in the launcher and choose Activate.' : 'Mini-app not found')} />}
      {html && status !== 'Stopped' && (
        <View style={{ flex: 1 }}>
          {/* Stays mounted under a native screen: it is what runs the guest. */}
          <View style={{ flex: 1 }} accessibilityElementsHidden={!!ui}>
            <WebView<object>
              key={run}
              ref={web}
              source={{ html }}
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
              onContentProcessDidTerminate={() => stop('Guest process ended')}
              style={{ flex: 1, backgroundColor: 'transparent' }}
            />
          </View>
          {ui?.type === 'navigation' ? (
            <Screens nav={nav} press={press} bottom={broken || (dev && logs.length) ? 0 : bottom} onError={(m) => log(m, 'error')} />
          ) : ui ? (
            <Scroll overlay bottom={broken || (dev && logs.length) ? 0 : bottom}>
              <Boundary node={ui} onError={(m) => log(m, 'error')}>
                <Rendered node={ui} press={press} />
              </Boundary>
            </Scroll>
          ) : null}
        </View>
      )}
      {keyboardInset === 0 && (broken || (dev && logs.length > 0)) && (
        <ScrollView style={{ maxHeight: Math.max(size.console, height * 0.3), flexGrow: 0, backgroundColor: color.fill }} contentContainerStyle={{ padding: space.m, paddingBottom: space.m + bottom }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.touch }}>
            <Icon
              size={16}
              tint={status === 'Failed' ? color.danger : color.dim}
              name={status === 'Done' ? 'checkmark.circle' : status === 'Failed' ? 'exclamationmark.triangle' : status === 'Stopped' ? 'stop.circle' : 'circle.dotted'}
            />
            <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: status === 'Failed' ? color.danger : color.dim }}>
              {status}
            </Text>
            {logs.length > 0 && (
              <>
                <Action title={filter === 'all' && !query ? 'Filter' : 'Filtered'} onPress={chooseFilter} />
                <Action title="Copy console" icon="doc.on.doc" onPress={() => Clipboard.setStringAsync(shown.map((e) => e.text).join('\n')).catch((e) => log(String(e), 'error'))} />
                <Action title="Clear console" icon="trash" onPress={() => setLogs([])} />
              </>
            )}
          </View>
          {shown.map((e, i) => {
            const line = (
              <Text
                key={i}
                selectable={!e.at}
                style={[font.log, { color: e.level === 'error' ? color.danger : e.level === 'warn' ? color.warn : color.text, textDecorationLine: e.at ? 'underline' : 'none' }]}
              >
                {e.text}
              </Text>
            );
            return e.at ? (
              <Pressable key={i} accessibilityRole="link" accessibilityHint="Opens the editor at this line" hitSlop={space.xs} onPress={() => openError(e.at!)}>
                {line}
              </Pressable>
            ) : (
              <View key={i}>{line}</View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
