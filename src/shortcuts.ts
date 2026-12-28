/** S66: which scripts Shortcuts may run. */
import type { MiniApp } from './core';

export const shortcutScripts = (apps: readonly MiniApp[]) => apps.filter((a) => a.kind === 'script' && a.shortcuts && !a.disabled).map(({ id, name }) => ({ id, name }));
