import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { filterReference } from '../src/reference';
import { color, font, Section, space, State } from '../src/ui';

export default function Reference() {
  const [query, setQuery] = useState('');
  const shown = filterReference(query);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      <Stack.Screen
        options={{ headerSearchBarOptions: { placeholder: 'Search', autoCapitalize: 'none', onChangeText: (e) => setQuery(e.nativeEvent.text), onCancelButtonPress: () => setQuery('') } }}
      />
      {shown.length ? null : <State icon="magnifyingglass" message="No matches" />}
      {shown.map((entry) => (
        <Section key={entry.group} title={entry.permission ? `${entry.group} · needs ${entry.permission}` : entry.group}>
          {entry.calls.map(([call, what]) => (
            <View key={call} style={{ paddingVertical: space.s, gap: space.xs }}>
              <Text selectable style={[font.code, { color: color.text }]}>
                {call}
              </Text>
              <Text style={[font.caption, { color: color.dim }]}>{what}</Text>
            </View>
          ))}
        </Section>
      ))}
    </ScrollView>
  );
}
