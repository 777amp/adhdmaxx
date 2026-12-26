import { ActivityIndicator, PlatformColor, Pressable, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';

export const color = {
  bg: PlatformColor('systemBackground'),
  fill: PlatformColor('secondarySystemBackground'),
  text: PlatformColor('label'),
  dim: PlatformColor('secondaryLabel'),
  line: PlatformColor('separator'),
  tint: PlatformColor('systemBlue'),
  danger: PlatformColor('systemRed'),
  warn: PlatformColor('systemOrange'),
};
export const space = { xs: 4, s: 8, m: 16, l: 24 };
export const size = { touch: 44, row: 52, tile: 96, editor: 240, console: 160, radius: 12 };
export const font = {
  body: { fontSize: 17 },
  code: { fontSize: 14, fontFamily: 'Menlo' },
  log: { fontSize: 13, fontFamily: 'Menlo' },
} satisfies Record<string, TextStyle>;

export function Action({ title, onPress, danger }: { title: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={space.s}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.s })}>
      <Text style={[font.body, { color: danger ? color.danger : color.tint }]}>{title}</Text>
    </Pressable>
  );
}

export function Item({ title, grid, onPress, onLongPress }: { title: string; grid?: boolean; onPress: () => void; onLongPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Runs the app. Hold for options."
      onPress={onPress} onLongPress={onLongPress}
      style={({ pressed }) => [
        { flex: 1, justifyContent: 'center', opacity: pressed ? 0.5 : 1 },
        grid
          ? { maxWidth: '50%', minHeight: size.tile, padding: space.m, borderWidth: space.xs, borderColor: color.bg, backgroundColor: color.fill, borderRadius: size.radius }
          : { minHeight: size.row, marginLeft: space.m, borderBottomWidth: 0.5, borderColor: color.line },
      ]}>
      <Text style={[font.body, { color: color.text }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ code, style, ...props }: TextInputProps & { code?: boolean }) {
  return (
    <TextInput {...props}
      style={[code ? font.code : font.body, { color: color.text, backgroundColor: color.fill, padding: space.m, borderRadius: size.radius }, style]} />
  );
}

export function State({ loading, message, error, retry }: { loading?: boolean; message?: string; error?: string; retry?: () => void }) {
  return (
    <View style={{ padding: space.l, alignItems: 'center', gap: space.s }}>
      {loading ? <ActivityIndicator accessibilityLabel="Loading" /> : null}
      {error || message ? <Text style={[font.body, { color: error ? color.danger : color.dim }]}>{error || message}</Text> : null}
      {retry ? <Action title="Retry" onPress={retry} /> : null}
    </View>
  );
}
