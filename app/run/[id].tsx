import { InteractionSession } from '../../src/interaction-ui';
import { errorCode, type ErrorCode } from '../../src/errors';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ActionSheetIOS, Alert, AppState, type GestureResponderEvent, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Console } from '../../src/console';
import { compilePlace, errorText, type Entry, type Place } from '../../src/logs';
import { collect } from '../../src/npm';
import { addRun, addTiming, clearState, interruptJob, load, loadApp, loadState, packageSource, update } from '../../src/store';
import { RELEASE } from '../../src/testing';
import { heapBytes, SESSION, watchStall, type Run as TestRun } from '../../src/report';
import { compile } from '../../src/compile';
import { denied, guestHtml, limiter, LOCKDOWN, parseEvent, unsupported, withSaved, type Level, type MiniApp } from '../../src/core';
import { createDialogs, type Dialogs } from '../../src/dialogs';
import { createEvents } from '../../src/events';
import { useKeyboardInset } from '../../src/keyboard';
import { isRevealTap, runChrome, trackTap, type Tap } from '../../src/layout';
import { Boundary, Rendered, Screens, Scroll, useScreens } from '../../src/render';
import { outline, warnings } from '../../src/ui-diagnostics';
import { parseUi, type UiNode } from '../../src/ui-schema';
import { grantKeys, needLabel, requestable, withGrants } from '../../src/permissions';
import { useCalls } from '../../src/calls';
import { GUEST_PROPS } from '../../src/guest';
import { releaseBluetooth } from '../../src/bluetooth';
import { bluetoothBridge } from '../../src/bluetooth-native';
import { releaseCrypto } from '../../src/crypto';
import { cryptoBridge } from '../../src/crypto-native';
import { releaseFolders } from '../../src/folders';
import { folderBridge } from '../../src/folders-native';
import { serviceCall } from '../../src/host-call';
import { exitLine } from '../../src/script';
import { findTarget, handoff, parseProgress, type Progress } from '../../src/run-sdk';
import { shortcuts } from '../../src/shortcuts-native';
import { sources } from '../../src/system';
import { Action, color, font, size, space, State } from '../../src/ui';
import { HintTarget } from '../../src/hint-target';

let jumpSeq = 0;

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
  const { id, from, check, auto, shortcut } = useLocalSearchParams<{ id: string; from?: string; check?: string; auto?: string; shortcut?: string }>();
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
  const [uiGrants, setUiGrants] = useState<string[]>([]);
  const interactionApp = useMemo(() => (app && uiGrants.length ? withGrants(app, [...grantKeys(app), ...uiGrants]) : app), [app, uiGrants]);
  const [loadError, setLoadError] = useState('');
  const [fileEpoch, setFileEpoch] = useState(0);
  const [run, setRun] = useState(0);
  const allow = useRef(limiter());
  const current = useRef(0);
  const began = useRef(0);
  const beat = useRef(0);
  const busy = useRef(0);
  const [waiting, setWaiting] = useState(0);
  const lifetime = useRef(new AbortController());
  const requests = useRef(new Map<number, AbortController>());
  const events = useRef<ReturnType<typeof createEvents>>(null);
  const calls = useCalls();
  const { cancelAll } = calls;
  // host.run.saved for the next guest, kept current across Restart.
  const saved = useRef<unknown>(null);
  const [keep, setKeep] = useState<unknown>(null);
  const cancel = useCallback(() => {
    cancelAll();
    events.current?.clear();
    events.current = null;
    const previous = requests.current;
    requests.current = new Map();
    lifetime.current.abort();
    lifetime.current = new AbortController();
    for (const controller of previous.values()) controller.abort();
    previous.clear();
    releaseFolders(folderBridge, id);
    releaseCrypto(cryptoBridge, id);
    releaseBluetooth(bluetoothBridge, id);
    interruptJob(id).catch(() => {});
  }, [cancelAll, id]);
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
  const press = (handler: string, value?: unknown) => run === current.current && web.current?.injectJavaScript(`window.__ui(${JSON.stringify(handler)},${JSON.stringify(value)});true;`);
  const nav = useScreens(ui, press);
  const nested = status !== 'Stopped' && nav.canBack;
  const warned = useRef(new Set<string>());
  const compileError = useRef<{ id: string; error: string } | undefined>(undefined);
  const restart = useCallback(() => {
    wasAway.current = false;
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
    setKeep(saved.current);
    setRun(current.current);
    // A failed build has no guest to restart: show its error again.
    const failed = compileError.current;
    if (failed?.id === id) {
      setStatus('Failed');
      log(failed.error, 'error', compilePlace(failed.error));
    }
  }, [cancel, log, id]);
  // Started from Shortcuts: it is waiting for one answer.
  const asked = useRef(shortcut);
  const answer = useCallback((output: string | null, error: string | null) => {
    if (!asked.current) return;
    shortcuts?.finish(asked.current, output, error);
    asked.current = undefined;
  }, []);
  // Started from Testing: every way a run ends is recorded for the report.
  const record = useCallback(
    (status: TestRun['status'], output: string) => {
      if (status === 'ok') answer(output, null);
      else answer(null, output);
      const generation = current.current;
      if (check)
        addRun(RELEASE, check, { status, output, session: SESSION })
          // Run all: go back so Testing can start the next check.
          .then(() => auto && setTimeout(() => generation === current.current && router.back(), 300))
          .catch((e) => log(String(e), 'warn'));
    },
    [answer, auto, check, log],
  );
  const stop = useCallback(
    (reason?: string) => {
      cancel();
      current.current += 1;
      setStatus('Stopped');
      if (reason) record('stopped', reason);
      if (reason) log(reason, 'error');
      else log(exitLine('cancelled', Date.now() - began.current), 'warn');
      if (!reason) answer(null, 'The script was stopped');
    },
    [answer, cancel, log, record],
  );
  const script = app?.kind === 'script';
  // A script's output is its point, so its console is always available.
  const dev = !!app?.devMode || script;
  const buildMs = useRef(0);
  const stall = useRef<ReturnType<typeof watchStall>>(null);
  const measured = app?.id.startsWith('test-');
  useEffect(() => {
    // A new run starts a new reading.
    if (!measured || run !== current.current || status !== 'Running') return;
    const watch = watchStall();
    stall.current = watch;
    return watch.stop;
  }, [measured, run, status]);
  const [built, setBuilt] = useState<{ for: MiniApp; html: string }>();
  const html = built && built.for === app ? built.html : undefined;
  // One page per run, so a save during a run does not reload it.
  const page = useMemo(() => (html === undefined ? undefined : { run, html: withSaved(html, keep) }), [html, run, keep]);
  useEffect(() => {
    compileError.current = undefined;
    if (!app) return;
    let left = false;
    const since = Date.now();
    (async () => {
      const out = compile(app.code, app.files, app.ts);
      const packages = await collect(out.code, out.files, packageSource);
      if (left) return;
      const state = await loadState(app.id);
      // A stale build must not hand its state to the app now open.
      if (left) return;
      saved.current = state;
      setKeep(state);
      buildMs.current = Date.now() - since;
      if (!left) setBuilt({ for: app, html: guestHtml(out.code, out.files, packages, input.current, { saved: saved.current }) });
    })().catch((e) => {
      if (left) return;
      const error = e instanceof Error ? e.message : String(e);
      compileError.current = { id: app.id, error };
      record('error', error);
      setStatus('Failed');
      log(error, 'error', compilePlace(error));
    });
    return () => {
      left = true;
    };
  }, [app, log, record]);
  useFocusEffect(
    useCallback(() => {
      let left = false;
      setRevealed(false);
      loadApp(id).then(
        (found) => {
          if (!left) {
            setLoadError('');
            grants.current = [];
            setUiGrants([]);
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
        answer(null, 'The script was closed before it finished');
        cancel();
        current.current += 1;
        setApp(undefined);
        setBuilt(undefined);
        setUi(null);
        setKeep(null);
        saved.current = null;
      };
    }, [id, restart, cancel, answer]),
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') wasAway.current = true;
      setAway(s !== 'active');
    });
    return () => sub.remove();
  }, []);
  const finished = script && status === 'Done';
  const ended = finished || (script && status === 'Failed');
  // Once the guest has pinged, 5 s of silence means its thread is stuck.
  useEffect(() => {
    // A finished script has no guest left to watch.
    if (status === 'Stopped' || ended || !app) return;
    let last = Date.now();
    const t = setInterval(() => {
      if (run !== current.current) return;
      const now = Date.now();
      // Silence while the app is away, or across a gap in this timer, is iOS pausing everything.
      if (AppState.currentState !== 'active' || now - last > 2500) {
        if (beat.current) beat.current = now;
      } else if (!busy.current && beat.current && now - beat.current > 5000) stop('Stopped: app not responding');
      last = now;
    }, 1000);
    return () => clearInterval(t);
  }, [status, ended, app, stop, run]);
  // The Shortcuts app gave up or was cancelled.
  useEffect(() => {
    const sub = shortcuts?.addListener('onCancel', ({ token }) => {
      if (token !== asked.current) return;
      asked.current = undefined;
      stop('Stopped: the shortcut was cancelled');
    });
    return () => sub?.remove();
  }, [stop]);
  const startup = useRef({ run: -1, spent: 0 });
  useEffect(() => {
    // Counts only while the guest is loaded and no host call is open: the share sheet and paste prompt wait for the user.
    if (status !== 'Running' || !app || !html || waiting || away) return;
    if (startup.current.run !== run) startup.current = { run, spent: 0 };
    const clock = startup.current,
      since = Date.now();
    const t = setTimeout(() => run === current.current && !busy.current && AppState.currentState === 'active' && stop('Stopped: startup took over 10 s'), Math.max(0, 10_000 - clock.spent));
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
      if (dev) log(`${exitLine('ok', Date.now() - began.current)} (build ${buildMs.current} ms)`);
      if (m.result !== undefined) log(`Result: ${m.result}`);
      if (script) current.current += 1;
      record('ok', String(m.result ?? ''));
      // Test apps only, for the Testing report.
      if (app.id.startsWith('test-'))
        addTiming(RELEASE, { name: app.name, build: buildMs.current, total: Date.now() - began.current, stall: stall.current?.worst(), heap: heapBytes() }).catch((e) => log(String(e), 'warn'));
      if (script) {
        // Finished work needs no recovery.
        clearState(app.id).catch((e) => log(String(e), 'warn'));
        saved.current = null;
        cancel();
        setProgress(null);
      }
      return setStatus((s) => (s === 'Running' ? 'Done' : s));
    }
    if (m.method === 'error') {
      if (script) {
        current.current += 1;
        cancel();
        log(exitLine('error', Date.now() - began.current), 'error');
      }
      setStatus('Failed');
      record('error', errorText(m));
      return log(errorText(m), 'error', m.file || m.line ? { file: m.file, line: m.line } : undefined);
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
      if (m.method === 'ui.render') {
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
        // Replaced when the screen reloads, so a late grant cannot reach another app.
        const mine = grants.current;
        const ok = await dialogs('ui.confirm', { message: `Allow ${app.name} to use ${needLabel(m.key)}?`, ok: 'Allow' });
        if (!ok || run !== current.current) return reply(true, false);
        await update((l) => ({ ...l, apps: l.apps.map((a) => (a.id === app.id ? withGrants(a, [...new Set([...grantKeys(a), m.key])]) : a)) }));
        mine.push(m.key);
        if (mine === grants.current) setUiGrants([...mine]);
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
      } else if (m.method === 'run.call') reply(true, await calls.call(`r${run}`, [app.id], m.id, m.key, m.value));
      else if (m.method === 'run.abort') reply(true, calls.abort(`r${run}`, m.key));
      else if (m.method.startsWith('ui.')) reply(true, await dialogs(m.method, m.value));
      else if (m.method.startsWith('events.')) {
        events.current ??= createEvents(sources(app.id), (name, data) => {
          if (run === current.current) web.current?.injectJavaScript(`window.__emit(${JSON.stringify(name)},${JSON.stringify(data)});true;`);
        });
        reply(true, m.method === 'events.on' ? await events.current.on(m.key) : events.current.off(m.key));
      } else {
        // Set before the write: a script may return without awaiting it, and finishing clears this.
        if (m.method === 'run.save') saved.current = m.value ?? null;
        const result = await serviceCall(held, m, requests.current, lifetime.current.signal);
        if (run === current.current && m.method === 'folders.remove') setFileEpoch((e) => e + 1);
        reply(true, result);
      }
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
                  <HintTarget label="Run">{stopOrRestart}</HintTarget>
                </View>
              )
            : chrome.exit
              ? () => (
                  <View style={{ flexDirection: 'row' }}>
                    {app ? <Action title="Edit app" icon="gearshape" onPress={() => router.push(`/edit/${id}?from=run`)} /> : null}
                    <HintTarget label="Run">{stopOrRestart}</HintTarget>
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
          <HintTarget label="Run again">
            <Action title="Run again" icon="arrow.clockwise" onPress={restart} />
          </HintTarget>
        </View>
      )}
      {calls.view}
      {page && status !== 'Stopped' && !ended && (
        <View style={{ flex: 1 }}>
          {/* Stays mounted under a native screen: it is what runs the guest. */}
          <View style={{ flex: 1 }} accessibilityElementsHidden={!!ui}>
            <WebView<object>
              {...GUEST_PROPS}
              key={page.run}
              ref={web}
              source={{ html: page.html }}
              injectedJavaScriptBeforeContentLoaded={LOCKDOWN}
              onMessage={(e) => onMessage(e.nativeEvent.data)}
              onContentProcessDidTerminate={() => {
                if (page.run !== current.current) return;
                // iOS may reclaim a paused page: start it again, once per trip away.
                if (!wasAway.current) return stop('Guest process ended');
                wasAway.current = false;
                restart();
                log('Restarted: iOS reclaimed the page', 'warn');
              }}
              style={{ flex: 1, backgroundColor: 'transparent' }}
            />
          </View>
          <InteractionSession key={page.run} epoch={fileEpoch} app={interactionApp}>
            {ui?.type === 'navigation' ? (
              <Screens nav={nav} press={press} bottom={showConsole ? 0 : bottom} onError={(m) => log(m, 'error')} />
            ) : ui ? (
              <Scroll overlay bottom={showConsole ? 0 : bottom}>
                <Boundary node={ui} onError={(m) => log(m, 'error')}>
                  <Rendered node={ui} press={press} />
                </Boundary>
              </Scroll>
            ) : null}
          </InteractionSession>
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
