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

export function report(release: string, device: string, checks: readonly Check[], marks: Marks): string {
  const word = (title: string) => (marks[title] === 'pass' ? 'PASS' : marks[title] === 'fail' ? 'FAIL' : 'not run');
  const lines = byArea(checks).flatMap((g) => ['', g.area, ...g.checks.map(({ check, number }) => `${number}. ${word(check.title)}: ${check.title} (expected: ${check.pass})`)]);
  return [`ADHDMaxx ${release} device report`, device, ...lines].join('\n');
}
