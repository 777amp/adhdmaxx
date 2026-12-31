import * as Clipboard from 'expo-clipboard';
import { useMemo, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Chips } from './launcher';
import { filterLogs, type Entry, type Filter, type Place } from './logs';
import { Action, color, font, Icon, size, space } from './ui';

const FILTERS: Record<Filter, string> = { all: 'All', warn: 'Warnings', error: 'Errors' };
const MARK = { log: '›', warn: '!', error: '✕' } as const;

type Props = {
  logs: Entry[];
  status: 'Running' | 'Done' | 'Failed' | 'Stopped';
  height: number;
  bottom: number;
  onClear: () => void;
  onClose: () => void;
  onRestart: () => void;
  onOpen: (at: Place) => void;
  onSearching: (on: boolean) => void;
};

export function Console({ logs, status, height, bottom, onClear, onClose, onRestart, onOpen, onSearching }: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const shown = useMemo(() => filterLogs(logs, filter, query), [logs, filter, query]);
  // New output is followed only while the newest line is in view.
  const following = useRef(true);
  useEffect(() => {
    // Cleared or restarted: start at the end again.
    if (!logs.length) following.current = true;
  }, [logs.length]);
  const icon = status === 'Done' ? 'checkmark.circle' : status === 'Failed' ? 'exclamationmark.triangle' : status === 'Stopped' ? 'stop.circle' : 'circle.dotted';
  const tone = status === 'Failed' ? color.danger : color.dim;
  return (
    <View style={{ height, backgroundColor: color.fill, borderTopLeftRadius: size.radius, borderTopRightRadius: size.radius, paddingHorizontal: space.m }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: size.touch }}>
        <Icon name={icon} size={16} tint={tone} />
        <Text accessibilityLiveRegion="polite" numberOfLines={1} style={[font.caption, { flex: 1, fontWeight: '600', color: tone }]}>
          {status} · {shown.length === logs.length ? logs.length : `${shown.length} of ${logs.length}`}
        </Text>
        <Action title="Restart" icon="arrow.clockwise" onPress={onRestart} />
        <Action title="Copy console" icon="doc.on.doc" onPress={() => Clipboard.setStringAsync(shown.map((e) => e.text).join('\n')).catch((e) => setError(String(e)))} />
        <Action title="Clear console" icon="trash" onPress={onClear} />
        <Action title="Close console" icon="xmark" onPress={onClose} />
      </View>
      {logs.length ? (
        <>
          <Chips
            options={FILTERS}
            value={filter}
            onPick={(next) => {
              following.current = true;
              setFilter(next);
            }}
          />
          <TextInput
            accessibilityLabel="Search console"
            placeholder="Search"
            placeholderTextColor={color.dim}
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="always"
            returnKeyType="done"
            value={query}
            onChangeText={setQuery}
            onFocus={() => onSearching(true)}
            onBlur={() => onSearching(false)}
            style={[font.log, { color: color.text, backgroundColor: color.bg, borderRadius: size.radius, paddingHorizontal: space.s, minHeight: size.touch }]}
          />
        </>
      ) : null}
      {error ? <Text style={[font.caption, { color: color.danger }]}>{error}</Text> : null}
      <ScrollView
        ref={scroll}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={({ nativeEvent: e }) => {
          following.current = e.contentSize.height - e.layoutMeasurement.height - e.contentOffset.y < 24;
        }}
        onContentSizeChange={() => {
          if (following.current) scroll.current?.scrollToEnd({ animated: false });
        }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: space.s, paddingBottom: space.s + bottom }}
      >
        {shown.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s }}>
            <Icon name="terminal" size={32} tint={color.dim} />
            <Text style={[font.body, { color: color.text, fontWeight: '600' }]}>{logs.length ? 'No matches' : 'No messages'}</Text>
            {logs.length ? null : <Text style={[font.caption, { color: color.dim }]}>Console messages will appear here.</Text>}
          </View>
        ) : null}
        {shown.map((e, i) => {
          const tint = e.level === 'error' ? color.danger : e.level === 'warn' ? color.warn : color.text;
          const line = (
            <View key={i} style={{ flexDirection: 'row', gap: space.s }}>
              <Text accessibilityLabel={e.level} style={[font.log, { color: e.level === 'log' ? color.dim : tint, width: 10 }]}>
                {MARK[e.level]}
              </Text>
              <Text selectable={!e.at} style={[font.log, { flex: 1, color: tint, textDecorationLine: e.at ? 'underline' : 'none' }]}>
                {e.text}
              </Text>
              {e.at ? <Icon name="chevron.right" size={11} tint={color.dim} /> : null}
            </View>
          );
          return e.at ? (
            <Pressable key={i} accessibilityRole="link" accessibilityHint="Opens the editor at this line" hitSlop={space.xs} onPress={() => onOpen(e.at!)}>
              {line}
            </Pressable>
          ) : (
            <View key={i}>{line}</View>
          );
        })}
      </ScrollView>
    </View>
  );
}
