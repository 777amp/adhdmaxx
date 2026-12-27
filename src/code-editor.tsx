import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ColorValue,
  DynamicColorIOS,
  PlatformColor,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type TextInputInstance,
} from 'react-native';
import { complete, type Completion } from './complete';
import {
  autoIndent,
  changeEnd,
  FONT_SIZES,
  editorPrefs,
  findAll,
  lineRange,
  newHistory,
  place,
  record,
  redo,
  replaceRanges,
  shift,
  undo,
  widest,
  type EditorPrefs,
  type History,
  type Sel,
} from './editor';
import { highlight, mark, type Kind } from './highlight';
import { syntax } from './theme';
import { Action, color, Field, font, size, space } from './ui';

const tone = (key: keyof typeof syntax.dark) => DynamicColorIOS({ light: PlatformColor(syntax.light[key]), dark: syntax.dark[key] });
const TINT: Record<Kind, ColorValue> = {
  comment: color.dim,
  string: tone('string'),
  keyword: tone('keyword'),
  number: tone('number'),
  function: tone('function'),
  property: tone('property'),
};
const MARK = { match: PlatformColor('systemGray4'), current: PlatformColor('systemYellow') };
// Wider lines wrap: a larger native text view may not draw.
const MAX_WIDTH = 4000;

function Completions({ items, onPick }: { items: Completion[]; onPick: (item: Completion) => void }) {
  if (!items.length) return null;
  return (
    <ScrollView horizontal keyboardShouldPersistTaps="always">
      {items.map((c) => (
        <Action key={c.label} title={c.label} onPress={() => onPick(c)} />
      ))}
    </ScrollView>
  );
}

/** The code editor: `field` goes in the screen's scroll view (spread `scroll` on it), `bar` below it. */
export type Jump = { path: string; line: number; at: string };
export function useCodeEditor(path: string, code: string, onChange: (text: string) => void, jump?: Jump, saved?: Partial<EditorPrefs>) {
  const prefs = editorPrefs(saved);
  const scale = Math.min(useWindowDimensions().fontScale, 1.6);
  const fontSize = FONT_SIZES[prefs.size] * scale,
    lineHeight = Math.round(fontSize * 1.43),
    cell = fontSize * 0.6021;
  const input = useRef<TextInputInstance>(null);
  const outer = useRef<ScrollViewInstance>(null);
  const inner = useRef<ScrollViewInstance>(null);
  const view = useRef({ x: 0, y: 0, width: 0, height: 0, top: 0 });
  const sel = useRef<Sel>({ start: 0, end: 0 });
  const [histories] = useState(() => new Map<string, History>());
  const pending = useRef<Sel>(null);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<Sel | null>(null);
  const [cursor, setCursor] = useState(-1);
  const jumped = useRef('');
  const jumpTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jumpTimer.current), []);
  const history = histories.get(path) ?? newHistory();
  const matches = useMemo(() => (finding ? findAll(code, query) : []), [finding, code, query]);
  const current = matches.length ? ((index % matches.length) + matches.length) % matches.length : 0;
  const spans = useMemo(() => mark(highlight(code, path), finding ? matches : flash ? [flash] : [], current), [code, path, finding, matches, current, flash]);
  const lines = useMemo(() => code.split('\n').length, [code]);
  const width = useMemo(() => Math.min(MAX_WIDTH, (widest(code) + 2) * cell + space.m * 2), [code, cell]);

  const reveal = useCallback(
    (pos: number) => {
      const { line, column } = place(code, pos);
      const v = view.current;
      const y = v.top + space.m + line * lineHeight;
      if (y < v.y || y + lineHeight > v.y + v.height) outer.current?.scrollTo({ y: Math.max(0, y - v.height / 2) });
      const x = space.m + column * cell;
      if (x < v.x + space.m || x > v.x + v.width - space.l) inner.current?.scrollTo({ x: Math.max(0, x - v.width / 2), animated: false });
    },
    [code, lineHeight, cell],
  );
  const [prevPath, setPrevPath] = useState(path);
  if (path !== prevPath) {
    setPrevPath(path);
    setIndex(0);
    setFlash(null);
    setCursor(-1);
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: path is the reset trigger, not read inside
  useEffect(() => {
    clearTimeout(jumpTimer.current);
    sel.current = { start: 0, end: 0 };
    pending.current = null;
  }, [path]);
  const jumpPath = jump?.path,
    jumpLine = jump?.line,
    jumpAt = jump?.at;
  // Shows the line an error came from. The delay lets a freshly opened file lay out.
  useEffect(() => {
    if (!jumpAt || jumpPath !== path || jumped.current === jumpAt) return;
    jumped.current = jumpAt;
    const range = lineRange(code, jumpLine!);
    sel.current = { start: range.start, end: range.start };
    setFlash(range);
    clearTimeout(jumpTimer.current);
    jumpTimer.current = setTimeout(() => {
      input.current?.setSelection(range.start, range.start);
      reveal(range.start);
    }, 300);
  }, [jumpAt, jumpPath, jumpLine, path, code, reveal]);
  // The cursor can only move once the new text is on screen.
  // biome-ignore lint/correctness/useExhaustiveDependencies: code changing is the trigger, not read inside
  useEffect(() => {
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    sel.current = next;
    input.current?.setSelection(next.start, next.end);
  }, [code]);
  useEffect(() => {
    if (matches[current]) reveal(matches[current].start);
  }, [current, matches, reveal]);

  /** Every change goes through here so it can be undone. */
  const write = (file: string, before: string, after: string) => {
    histories.set(file, record(histories.get(file) ?? newHistory(), before, after, Date.now()));
  };
  const apply = (text: string, cursor?: Sel) => {
    clearTimeout(jumpTimer.current);
    setFlash(null);
    write(path, code, text);
    pending.current = cursor ?? null;
    onChange(text);
  };
  const step = (move: typeof undo) => {
    const [next, text] = move(history, code);
    if (text === code) return;
    clearTimeout(jumpTimer.current);
    setFlash(null);
    histories.set(path, next);
    const at = changeEnd(code, text);
    pending.current = { start: at, end: at };
    onChange(text);
  };
  const type = (text: string) => {
    setFlash(null);
    const indented = prefs.autoIndent ? autoIndent(code, text, sel.current.start, prefs.indent) : null;
    if (indented) apply(indented.text, indented.sel);
    else apply(text);
  };
  const indent = (direction: 1 | -1) => {
    const next = shift(code, sel.current, direction, prefs.indent);
    apply(next.text, next.sel);
  };
  const completions = cursor < 0 || !/\.[jt]sx?$/i.test(path) ? [] : complete(code, cursor);
  const accept = ({ insert, from }: Completion) => {
    const at = from + insert.length;
    setCursor(at);
    apply(code.slice(0, from) + insert + code.slice(cursor), { start: at, end: at });
  };
  const follow = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    view.current.y = e.nativeEvent.contentOffset.y;
  };

  const text = { fontFamily: font.code.fontFamily, fontSize, lineHeight };
  const field = (
    <View
      onLayout={(e) => {
        view.current.top = e.nativeEvent.layout.y;
      }}
      style={{ flexDirection: 'row', backgroundColor: color.fill, borderRadius: size.radius, overflow: 'hidden', minHeight: size.editor }}
    >
      {prefs.lineNumbers && (
        <Text allowFontScaling={false} accessibilityElementsHidden style={[text, { color: color.dim, textAlign: 'right', paddingVertical: space.m, paddingLeft: space.s }]}>
          {Array.from({ length: lines }, (_, i) => i + 1).join('\n')}
        </Text>
      )}
      <ScrollView
        ref={inner}
        horizontal
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(e) => {
          view.current.x = e.nativeEvent.contentOffset.x;
        }}
        onLayout={(e) => {
          view.current.width = e.nativeEvent.layout.width;
        }}
        contentContainerStyle={{ minWidth: '100%' }}
      >
        <TextInput
          key={path}
          ref={input}
          accessibilityLabel={path}
          multiline
          scrollEnabled={false}
          allowFontScaling={false}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          smartInsertDelete={false}
          keyboardType="ascii-capable"
          onChangeText={type}
          onSelectionChange={(e) => {
            sel.current = e.nativeEvent.selection;
            setCursor(sel.current.start === sel.current.end ? sel.current.end : -1);
            if (input.current?.isFocused()) reveal(sel.current.end);
          }}
          style={[text, { color: color.text, padding: space.m, textAlignVertical: 'top', width, minWidth: '100%' }]}
        >
          {spans.map((s, i) => (
            <Text key={i} style={{ color: s.kind ? TINT[s.kind] : color.text, backgroundColor: s.mark ? MARK[s.mark] : undefined }}>
              {s.text}
            </Text>
          ))}
        </TextInput>
      </ScrollView>
    </View>
  );

  const row = { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s } as const;
  const box = { flex: 1, backgroundColor: color.fill, padding: space.s } as const;
  const bar = (
    <View style={{ borderTopWidth: 0.5, borderColor: color.line, paddingHorizontal: space.s, backgroundColor: color.bg }}>
      {finding && (
        <>
          <View style={row}>
            <Field
              accessibilityLabel="Find"
              placeholder="Find"
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              value={query}
              onChangeText={(q) => {
                setQuery(q);
                setIndex(0);
              }}
              onSubmitEditing={() => setIndex(current + 1)}
              submitBehavior="submit"
              style={box}
            />
            <Text accessibilityLiveRegion="polite" style={[font.caption, { color: color.dim }]}>
              {matches.length ? `${current + 1}/${matches.length}` : '0'}
            </Text>
            <Action title="Previous match" icon="chevron.up" onPress={() => setIndex(current - 1)} />
            <Action title="Next match" icon="chevron.down" onPress={() => setIndex(current + 1)} />
          </View>
          <View style={row}>
            <Field accessibilityLabel="Replace with" placeholder="Replace with" autoCapitalize="none" autoCorrect={false} value={replacement} onChangeText={setReplacement} style={box} />
            <Action
              title="Replace"
              onPress={() => {
                if (matches[current]) apply(replaceRanges(code, [matches[current]], replacement));
              }}
            />
            <Action
              title="All"
              onPress={() => {
                if (matches.length) apply(replaceRanges(code, matches, replacement));
              }}
            />
          </View>
        </>
      )}
      <Completions items={completions} onPick={accept} />
      <View style={row}>
        <Action title="Undo" icon="arrow.uturn.backward" onPress={() => step(undo)} />
        <Action title="Redo" icon="arrow.uturn.forward" onPress={() => step(redo)} />
        <Action title="Outdent" icon="decrease.indent" onPress={() => indent(-1)} />
        <Action title="Indent" icon="increase.indent" onPress={() => indent(1)} />
        <Action title={finding ? 'Close search' : 'Find and replace'} icon={finding ? 'xmark' : 'magnifyingglass'} onPress={() => setFinding((v) => !v)} />
      </View>
    </View>
  );

  return {
    field,
    bar,
    write,
    forget: (file: string) => {
      histories.delete(file);
    },
    move: (from: string, to: string) => {
      const past = histories.get(from);
      histories.delete(from);
      if (past) histories.set(to, past);
      else histories.delete(to);
    },
    scroll: {
      ref: outer,
      onScroll: follow,
      scrollEventThrottle: 32,
      onLayout: (e: { nativeEvent: { layout: { height: number } } }) => {
        view.current.height = e.nativeEvent.layout.height;
      },
    },
  };
}
