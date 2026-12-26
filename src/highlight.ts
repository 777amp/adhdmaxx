import Prism from 'prismjs';
import 'prismjs/components/prism-typescript.js';
import 'prismjs/components/prism-json.js';

export type Kind = 'comment' | 'string' | 'keyword' | 'number' | 'function' | 'property';
export type Span = { text: string; kind?: Kind };
/** Longer files stay plain so typing stays fast. */
export const HIGHLIGHT_MAX = 20_000;

const KINDS: Record<string, Kind> = {
  comment: 'comment',
  string: 'string',
  'template-string': 'string',
  'attr-value': 'string',
  regex: 'string',
  char: 'string',
  keyword: 'keyword',
  boolean: 'keyword',
  atrule: 'keyword',
  important: 'keyword',
  number: 'number',
  constant: 'number',
  function: 'function',
  'class-name': 'function',
  tag: 'property',
  selector: 'property',
  property: 'property',
  'attr-name': 'property',
};
const LANGUAGES: Record<string, string> = { js: 'javascript', ts: 'typescript', json: 'json', html: 'markup', css: 'css' };

/** Colored runs that join back to exactly `code`. */
export function highlight(code: string, path: string): Span[] {
  const grammar = Prism.languages[LANGUAGES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ?? ''];
  if (!grammar || code.length > HIGHLIGHT_MAX) return [{ text: code }];
  const spans: Span[] = [];
  const add = (token: string | Prism.Token | (string | Prism.Token)[], kind?: Kind) => {
    if (Array.isArray(token)) {
      token.forEach((t) => {
        add(t, kind);
      });
      return;
    }
    if (typeof token !== 'string') return add(token.content, token.type === 'interpolation' ? undefined : (KINDS[token.type] ?? kind));
    const last = spans.at(-1);
    if (last && last.kind === kind) last.text += token;
    else spans.push({ text: token, kind });
  };
  add(Prism.tokenize(code, grammar));
  return spans;
}

export type Marked = Span & { mark?: 'match' | 'current' };
/** Splits spans at the search matches. The text is unchanged. */
export function mark(spans: Span[], ranges: { start: number; end: number }[], current: number): Marked[] {
  const out: Marked[] = [];
  let at = 0,
    i = 0;
  for (const span of spans) {
    const end = at + span.text.length;
    let from = at;
    while (from < end) {
      while (ranges[i] && ranges[i]!.end <= from) i++;
      const r = ranges[i];
      const inside = !!r && r.start <= from;
      const to = Math.min(end, r ? (inside ? r.end : r.start) : end);
      out.push({ text: span.text.slice(from - at, to - at), kind: span.kind, mark: inside ? (i === current ? 'current' : 'match') : undefined });
      from = to;
    }
    at = end;
  }
  return out;
}
