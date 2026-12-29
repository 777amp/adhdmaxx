/** S46: device results, and the text that reports them. */
import type { Check } from './testing';

export type Mark = 'pass' | 'fail';
export type Marks = Record<string, Mark>;

/** One finished run of a check, recorded by the run screen. `session` changes when the app is restarted. */
export type Run = { status: 'ok' | 'error' | 'stopped'; output: string; session: string };
export type Runs = Record<string, Run[]>;
export const SESSION = Date.now().toString(36);
export const keepRun = (list: readonly Run[], next: Run) => [...list, { ...next, output: next.output.slice(0, 2000) }].slice(-6);

/** The marks the recorded runs earn; a check that still needs another run has none. */
export function judged(checks: readonly Pick<Check, 'title' | 'judge'>[], runs: Runs): Marks {
  const marks: Marks = {};
  for (const { title, judge } of checks) {
    const list = (runs[title] ?? []).filter((r) => r.output !== 'cancelled');
    const last = list.at(-1);
    if (!last || !judge) continue;
    const mark = last.status !== 'ok' || /❌|FAILED/.test(last.output) ? 'fail' : judge(list);
    if (mark) marks[title] = mark;
  }
  return marks;
}

/** Checks by area, in first-seen order, numbered across areas. */
export function byArea<T extends Pick<Check, 'area'>>(checks: readonly T[]) {
  const groups = [...new Set(checks.map((c) => c.area))].map((area) => ({ area, checks: checks.filter((c) => c.area === area) }));
  let n = 0;
  return groups.map((g) => ({ area: g.area, checks: g.checks.map((check) => ({ check, number: ++n })) }));
}

/** Tapping the current mark again clears it. */
export const toggleMark = (marks: Marks, title: string, mark: Mark): Marks => {
  const { [title]: old, ...rest } = marks;
  return old === mark ? rest : { ...rest, [title]: mark };
};

/** S38: one finished run of a test mini-app. `total` is from start to done, build included. */
export type Timing = { name: string; build: number; total: number; stall?: number; heap?: number };

/** S38: the longest the host's JavaScript was blocked, in ms, from now until stop(). */
export function watchStall(every = 50, now: () => number = Date.now) {
  let last = now(),
    worst = 0;
  const tick = () => {
    const at = now();
    worst = Math.max(worst, at - last - every);
    last = at;
  };
  const timer = setInterval(tick, every);
  return {
    /** Also counts a block that is still holding the timer back. */
    worst: () => Math.max(worst, now() - last - every),
    stop: () => clearInterval(timer),
  };
}

/** The host's Hermes heap in use, when the engine reports it. A mini-app's own page is a separate process with no such reading. */
export const heapBytes = () => (globalThis.performance as unknown as { memory?: { usedJSHeapSize?: number } } | undefined)?.memory?.usedJSHeapSize;

const timingLine = (t: Timing) =>
  [
    `${t.name}: build ${t.build} ms`,
    `total ${t.total} ms`,
    ...(t.stall === undefined ? [] : [`longest stall ${t.stall} ms`]),
    t.heap ? `host JS heap ${(t.heap / 1e6).toFixed(1)} MB` : 'host JS heap not reported',
  ].join(', ');
export const keepTiming = (list: readonly Timing[], next: Timing) => [...list, next].slice(-10);

export function report(release: string, device: string, checks: readonly Check[], marks: Marks, timings: readonly Timing[] = [], runs: Runs = {}, extra = ''): string {
  const word = (title: string) => (marks[title] === 'pass' ? 'PASS' : marks[title] === 'fail' ? 'FAIL' : 'not run');
  const lines = byArea(checks).flatMap((g) => [
    '',
    g.area,
    ...g.checks.flatMap(({ check, number }) => [
      `${number}. ${word(check.title)}: ${check.title} (expected: ${check.pass})`,
      ...(runs[check.title] ?? []).map((r, i) => `   run ${i + 1} ${r.status}: ${r.output.replace(/\n/g, ' | ')}`),
    ]),
  ]);
  if (timings.length) lines.push('', 'Timings', ...timings.map(timingLine));
  if (extra) lines.push('', extra);
  return [`ADHDMaxx ${release} device report`, device, ...lines].join('\n');
}
