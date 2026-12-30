import { incoming, parseLink, parseOpened, parseShare } from '../src/links.ts';

/**
 * Every URL from outside passes here. None of them may open a screen by path: the router would otherwise
 * let any web page run a mini-app or open the editor. A valid link is set aside for the root layout.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  const request = parseLink(path);
  if (request) incoming.put(request);
  const shared = parseShare(path);
  if (shared !== null) incoming.put({ shared });
  const file = parseOpened(path);
  if (file) incoming.put({ file });
  // At launch go home; while open, stay where the user is.
  return initial ? '/' : null;
}
