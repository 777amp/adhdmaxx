import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Alert, ActivityIndicator, Appearance, DynamicColorIOS, useWindowDimensions, PlatformColor, Pressable, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';
import { dark, light } from './theme';

const tone = (key: keyof typeof dark) => DynamicColorIOS({ light: key === 'onAccent' ? light[key] : PlatformColor(light[key]), dark: dark[key] });
export const color = {
  bg: tone('bg'),
  fill: tone('surface'),
  elevated: tone('elevated'),
  text: tone('text'),
  dim: tone('secondary'),
  line: tone('line'),
  tint: tone('accent'),
  onTint: tone('onAccent'),
  danger: tone('danger'),
  warn: tone('warn'),
};
export const space = { xs: 4, s: 8, m: 16, l: 24 };
export const size = { touch: 44, row: 52, tile: 96, editor: 240, console: 160, radius: 12 };
export const font = {
  body: { fontSize: 17 },
  code: { fontSize: 14, fontFamily: 'Menlo' },
  log: { fontSize: 13, fontFamily: 'Menlo' },
  caption: { fontSize: 13 },
} satisfies Record<string, TextStyle>;

export type IconName = Extract<SymbolViewProps['name'], string>;
export const applyTheme = (theme?: 'light' | 'dark') => Appearance.setColorScheme(theme ?? 'unspecified');

export function Icon({ name, size: s = 22, tint = color.tint }: { name: IconName; size?: number; tint?: SymbolViewProps['tintColor'] }) {
  return <SymbolView name={name} size={s} tintColor={tint} />;
}

export function Action({ title, onPress, danger, icon }: { title: string; onPress: () => void; danger?: boolean; icon?: IconName }) {
  const tint = danger ? color.danger : color.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      hitSlop={space.s}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, minHeight: size.touch, minWidth: size.touch, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s })}
    >
      {icon ? (
        <Icon name={icon} tint={tint} />
      ) : (
        <Text maxFontSizeMultiplier={1.6} style={[font.body, { color: tint }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function useGrid(grid?: boolean) {
  const { fontScale } = useWindowDimensions();
  return !!grid && fontScale <= 1.3;
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.xs }}>
      {title ? (
        <Text accessibilityRole="header" style={[font.caption, { color: color.dim, paddingHorizontal: space.m }]}>
          {title}
        </Text>
      ) : null}
      <View style={{ backgroundColor: color.fill, borderRadius: size.radius, paddingHorizontal: space.m }}>{children}</View>
    </View>
  );
}

export function Row({ label, value, children }: { label: string; value?: string; children?: ReactNode }) {
  return (
    <View
      accessible={!children}
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', gap: space.s, minHeight: size.row, paddingVertical: space.s }}
    >
      <Text style={[font.body, { color: color.text, flexShrink: 1 }]}>{label}</Text>
      {value === undefined ? children : <Text style={[font.body, { color: color.dim }]}>{value}</Text>}
    </View>
  );
}

export function Field({ code, style, ...props }: TextInputProps & { code?: boolean }) {
  return <TextInput {...props} style={[code ? font.code : font.body, { color: color.text, backgroundColor: color.fill, padding: space.m, borderRadius: size.radius }, style]} />;
}

export function State({ loading, message, error, retry, icon }: { loading?: boolean; message?: string; error?: string; retry?: () => void; icon?: IconName }) {
  return (
    <View style={{ padding: space.l, alignItems: 'center', gap: space.s }}>
      {loading ? <ActivityIndicator accessibilityLabel="Loading" /> : null}
      {icon ? <Icon name={icon} size={40} tint={color.dim} /> : null}
      {error || message ? <Text style={[font.body, { color: error ? color.danger : color.dim, textAlign: 'center' }]}>{error || message}</Text> : null}
      {retry ? <Action title="Retry" onPress={retry} /> : null}
    </View>
  );
}

export const confirmInstall = (name: string, summary: string) =>
  new Promise<boolean>((done) =>
    Alert.alert(`Install ${name}?`, summary, [
      { text: 'Cancel', style: 'cancel', onPress: () => done(false) },
      { text: 'Install', onPress: () => done(true) },
    ]),
  );

export const chooseUpdate = (name: string, summary: string) =>
  new Promise<'update' | 'new' | null>((done) =>
    Alert.alert(`Update ${name}?`, summary, [
      { text: 'Update', onPress: () => done('update') },
      { text: 'Install separate copy', onPress: () => done('new') },
      { text: 'Cancel', style: 'cancel', onPress: () => done(null) },
    ]),
  );
