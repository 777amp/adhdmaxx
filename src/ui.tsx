import { PlatformColor, Pressable, Text } from 'react-native';

export const color = {
  bg: PlatformColor('systemBackground'),
  fill: PlatformColor('secondarySystemBackground'),
  text: PlatformColor('label'),
  dim: PlatformColor('secondaryLabel'),
  line: PlatformColor('separator'),
  tint: PlatformColor('systemBlue'),
  danger: PlatformColor('systemRed'),
};
export const space = { s: 8, m: 16 };

export function Action({ title, onPress, danger }: { title: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: space.s })}>
      <Text style={{ color: danger ? color.danger : color.tint, fontSize: 17 }}>{title}</Text>
    </Pressable>
  );
}
