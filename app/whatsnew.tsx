import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHECKS, NEWS } from '../src/testing';
import { Action, color, Feature, PrimaryButton, space } from '../src/ui';

export default function WhatsNew() {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingTop: top + space.l, gap: space.l }}>
        <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: '700', color: color.text }}>
          What’s New in ADHDMaxx
        </Text>
        {NEWS.map((n) => (
          <Feature key={n.title} {...n} />
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: space.l, paddingTop: space.s, paddingBottom: bottom + space.m, gap: space.s }}>
        {CHECKS.some((c) => c.vital) ? <Action title="Test this update" onPress={() => router.replace('/testing')} /> : null}
        <PrimaryButton title="Continue" onPress={() => router.back()} />
      </View>
    </View>
  );
}
