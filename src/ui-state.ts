/** True when `value` is the guest echoing what the user entered, so the control keeps its newer local value. */
export function echoed<T>(sent: T[], value: T): boolean {
  const i = sent.indexOf(value);
  sent.splice(0, i < 0 ? sent.length : i + 1);
  return i >= 0;
}

/** Screens popped natively after `count` dismissals from `index`. A screen already removed changes nothing. */
export function popped(total: number, current: number, index: number, count = 1): number {
  return index === total - current - 1 ? Math.min(total - 1, current + count) : current;
}
