/** S46: device results, and the text that reports them. */
import type { Check } from './testing';

export type Mark = 'pass' | 'fail';
export type Marks = Record<string, Mark>;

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
export type Timing = { name: string; build: number; total: number };
export const keepTiming = (list: readonly Timing[], next: Timing) => [...list, next].slice(-10);

export function report(release: string, device: string, checks: readonly Check[], marks: Marks, timings: readonly Timing[] = []): string {
  const word = (title: string) => (marks[title] === 'pass' ? 'PASS' : marks[title] === 'fail' ? 'FAIL' : 'not run');
  const lines = byArea(checks).flatMap((g) => ['', g.area, ...g.checks.map(({ check, number }) => `${number}. ${word(check.title)}: ${check.title} (expected: ${check.pass})`)]);
  if (timings.length) lines.push('', 'Timings', ...timings.map((t) => `${t.name}: build ${t.build} ms, total ${t.total} ms`));
  return [`ADHDMaxx ${release} device report`, device, ...lines].join('\n');
}
