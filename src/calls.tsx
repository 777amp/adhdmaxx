/** Runs scripts for host.run.call: one hidden guest per call, with the script's own grants. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { compile } from './compile';
import { errorText } from './logs';
import { denied, guestHtml, limiter, LOCKDOWN, parseEvent, unsupported, type MiniApp, type Request } from './core';
import { errorCode, HostError } from './errors';
import { GUEST_PROPS } from './guest';
import { releaseBluetooth } from './bluetooth';
import { bluetoothBridge } from './bluetooth-native';
import { releaseCrypto } from './crypto';
import { cryptoBridge } from './crypto-native';
import { releaseFolders } from './folders';
import { folderBridge } from './folders-native';
import { serviceCall } from './host-call';
import { collect } from './npm';
import { grantKeys } from './permissions';
import { parseProgress } from './run-sdk';
import { OPEN_MAX, admit, callOptions, headless, keepLog, orphaned, outcome, type Outcome, type Status } from './script';
import { clearState, interruptJob, load, loadApp, loadState, packageSource } from './store';

type Job = {
  key: string;
  parent: string;
  chain: string[];
  app: MiniApp;
  html: string;
  timeout: number;
  spent: number;
  began: number;
  logs: string[];
  lifetime: AbortController;
  requests: Map<number, AbortController>;
  done: (o: Outcome) => void;
};

export function useCalls() {
  const jobs = useRef(new Map<string, Job>());
  const [shown, setShown] = useState<Job[]>([]);
  const started = useRef(0);
  // A new run or a Stop: whatever was still being prepared must not start.
  const epoch = useRef(0);
  // Cancelled before the job existed.
  const preparing = useRef(new Map<string, AbortController>());

  const finish = useCallback((key: string, status: Status, result: unknown = null, error: string | null = null) => {
    const queue = [key];
    // Whatever a job started ends with it.
    for (const k of queue) queue.push(...[...jobs.current.values()].filter((j) => j.parent === k).map((j) => j.key));
    for (const k of queue) {
      const job = jobs.current.get(k);
      if (!job) continue;
      jobs.current.delete(k);
      job.lifetime.abort();
      // Native jobs end with the last run of their mini-app.
      if (![...jobs.current.values()].some((j) => j.app.id === job.app.id)) {
        releaseFolders(folderBridge, job.app.id);
        releaseCrypto(cryptoBridge, job.app.id);
        releaseBluetooth(bluetoothBridge, job.app.id);
      }
      job.requests.forEach((c) => {
        c.abort();
      });
      const own = k === key;
      if (own) interruptJob(job.app.id).catch(() => {});
      if (own && status === 'ok') clearState(job.app.id).catch(() => {});
      job.done(outcome(own ? status : 'cancelled', Date.now() - job.began, job.logs, own ? result : null, own ? error : null));
    }
    setShown([...jobs.current.values()]);
  }, []);

  const cancelAll = useCallback(() => {
    epoch.current += 1;
    started.current = 0;
    for (const controller of preparing.current.values()) controller.abort();
    preparing.current.clear();
    for (const key of [...jobs.current.keys()]) finish(key, 'cancelled');
  }, [finish]);

  const abort = useCallback(
    (parent: string, id: string) => {
      const key = `${parent}:${id}`;
      preparing.current.get(key)?.abort();
      finish(key, 'cancelled');
    },
    [finish],
  );

  const call = useCallback(async (parent: string, chain: string[], id: number, name: string, value: unknown): Promise<Outcome> => {
    const at = epoch.current;
    const key = `${parent}:${id}`;
    const { input, timeout } = callOptions(value);
    if (preparing.current.has(key) || jobs.current.has(key)) return outcome('error', 0, [], null, 'Duplicate call');
    if (preparing.current.size + jobs.current.size >= OPEN_MAX) throw new HostError('limit', `${OPEN_MAX} scripts are already running`);
    const lifetime = new AbortController();
    preparing.current.set(key, lifetime);
    const cancelled = () => at !== epoch.current || lifetime.signal.aborted || orphaned(chain, parent, jobs.current);
    let app: MiniApp;
    let html: string;
    try {
      const apps = (await load()).apps;
      if (cancelled()) return outcome('cancelled', 0, []);
      app = admit(apps, name, chain, jobs.current.size + preparing.current.size - 1, started.current);
      started.current += 1;
      try {
        app = (await loadApp(app.id))!;
        if (cancelled()) return outcome('cancelled', 0, []);
        const out = compile(app.code, app.files, app.ts);
        const packages = await collect(out.code, out.files, packageSource);
        if (cancelled()) return outcome('cancelled', 0, []);
        const saved = await loadState(app.id);
        if (cancelled()) return outcome('cancelled', 0, []);
        html = guestHtml(out.code, out.files, packages, input, { report: true, saved });
      } catch (e) {
        return outcome('error', 0, [], null, e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (preparing.current.get(key) === lifetime) preparing.current.delete(key);
    }
    if (cancelled()) return outcome('cancelled', 0, []);
    return new Promise((done) => {
      jobs.current.set(key, { key, parent, chain: [...chain, app.id], app, html, timeout, spent: 0, began: Date.now(), logs: [], lifetime, requests: new Map(), done });
      setShown([...jobs.current.values()]);
    });
  }, []);

  // One clock for every job. Time in the background does not count: iOS pauses the guests.
  const busy = shown.length > 0;
  useEffect(() => {
    if (!busy) return;
    let last = Date.now();
    const t = setInterval(() => {
      const now = Date.now();
      const step = AppState.currentState === 'active' ? Math.min(now - last, 1000) : 0;
      last = now;
      for (const job of [...jobs.current.values()]) {
        job.spent += step;
        if (job.spent >= job.timeout) finish(job.key, 'timeout', null, `Timed out after ${job.timeout} ms`);
      }
    }, 250);
    return () => clearInterval(t);
  }, [busy, finish]);
  useEffect(() => cancelAll, [cancelAll]);

  const view = shown.length ? (
    <View pointerEvents="none" accessibilityElementsHidden style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}>
      {shown.map((job) => (
        <Child key={job.key} job={job} finish={finish} call={call} abort={abort} />
      ))}
    </View>
  ) : null;
  return { call, abort, cancelAll, view };
}

type Calls = ReturnType<typeof useCalls>;

function Child({ job, finish, call, abort }: { job: Job; finish: (key: string, status: Status, result?: unknown, error?: string | null) => void; call: Calls['call']; abort: Calls['abort'] }) {
  const web = useRef<WebView<object>>(null);
  const allow = useRef(limiter());

  const handle = useCallback(
    async (m: Request): Promise<unknown> => {
      if (m.method === 'permissions.list') return grantKeys(job.app);
      if (m.method === 'run.progress') return void parseProgress(m.value);
      if (m.method === 'run.call') return call(job.key, job.chain, m.id, m.key, m.value);
      if (m.method === 'run.abort') return abort(job.key, m.key);
      return serviceCall(job.app, m, job.requests, job.lifetime.signal);
    },
    [job, call, abort],
  );

  const onMessage = useCallback(
    async (raw: string) => {
      if (job.lifetime.signal.aborted) return;
      if (!allow.current(Date.now())) return finish(job.key, 'error', null, 'Too many messages');
      const m = parseEvent(raw);
      if (!m || m.method === 'ping') return;
      if (m.method === 'log') return keepLog(job.logs, m.level === 'log' ? m.text : `${m.level}: ${m.text}`);
      if (m.method === 'done') {
        if (m.json === undefined) return finish(job.key, 'ok');
        try {
          return finish(job.key, 'ok', JSON.parse(m.json));
        } catch {
          return finish(job.key, 'error', null, 'Result is not valid JSON');
        }
      }
      if (m.method === 'error') return finish(job.key, 'error', null, errorText(m));
      const reply = (ok: boolean, v: unknown, code?: string) =>
        !job.lifetime.signal.aborted && web.current?.injectJavaScript(`window.__reply(${m.id},${ok},${JSON.stringify(v ?? null)},${JSON.stringify(code)});true;`);
      const never = headless(m.method) ?? unsupported(job.app, m.method);
      if (never) return reply(false, never, 'unsupported');
      const refused = denied(job.app, m.method, m.key);
      if (refused) return reply(false, refused, 'permission');
      try {
        reply(true, await handle(m));
      } catch (e) {
        reply(false, e instanceof Error ? e.message : String(e), errorCode(e));
      }
    },
    [job, finish, handle],
  );

  return (
    <WebView<object>
      {...GUEST_PROPS}
      ref={web}
      source={{ html: job.html }}
      injectedJavaScriptBeforeContentLoaded={LOCKDOWN}
      onMessage={(e) => onMessage(e.nativeEvent.data)}
      onContentProcessDidTerminate={() => finish(job.key, 'error', null, 'Guest process ended')}
    />
  );
}
