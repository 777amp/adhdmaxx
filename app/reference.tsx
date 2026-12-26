import { ScrollView, Text, View } from 'react-native';
import { REFERENCE } from '../src/reference';
import { color, font, Section, space } from '../src/ui';

export default function Reference() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: space.m, gap: space.l }}>
      {REFERENCE.map((entry) => (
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
