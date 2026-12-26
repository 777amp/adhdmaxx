import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Alert, ActivityIndicator, Appearance, useWindowDimensions, PlatformColor, Pressable, Text, TextInput, View, type TextInputProps, type TextStyle } from 'react-native';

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
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} hitSlop={space.s}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1, minHeight: size.touch, minWidth: size.touch, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s })}>
      {icon ? <Icon name={icon} tint={tint} /> : <Text maxFontSizeMultiplier={1.6} style={[font.body, { color: tint }]}>{title}</Text>}
    </Pressable>
  );
}

export function useGrid(grid?: boolean) {
  const { fontScale } = useWindowDimensions();
  return !!grid && fontScale <= 1.3;
}

type ItemProps = { title: string; grid?: boolean; pinned?: boolean; off?: boolean; onPress: () => void; onOptions: () => void; tint?: SymbolViewProps['tintColor'] };
export function Item({ title, grid, pinned, off, tint, onPress, onOptions }: ItemProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, pinned && 'pinned', off && 'deactivated'].filter(Boolean).join(', ')} accessibilityHint="Runs the app"
      accessibilityActions={[{ name: 'options', label: 'Options' }]} onAccessibilityAction={onOptions}
      onPress={onPress} onLongPress={onOptions}
      style={({ pressed }) => [
        { flex: 1, opacity: pressed || off ? 0.45 : 1, gap: space.s },
        grid
          ? { minHeight: size.tile, padding: space.m, justifyContent: 'space-between', backgroundColor: color.fill, borderRadius: size.radius }
          : { minHeight: size.row, flexDirection: 'row', alignItems: 'center', paddingVertical: space.s, borderBottomWidth: 0.5, borderColor: color.line },
      ]}>
      <Icon name={off ? 'pause.circle.fill' : 'curlybraces.square.fill'} size={grid ? 32 : 28} tint={tint} />
      <Text style={[font.body, { color: color.text }, !grid && { flex: 1 }]}>{title}</Text>
      {pinned ? <Icon name="pin.fill" size={14} tint={color.dim} /> : null}
      {grid ? null : <Icon name="chevron.right" size={13} tint={color.dim} />}
    </Pressable>
  );
}

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.xs }}>
      {title ? <Text accessibilityRole="header" style={[font.caption, { color: color.dim, paddingHorizontal: space.m }]}>{title}</Text> : null}
      <View style={{ backgroundColor: color.fill, borderRadius: size.radius, paddingHorizontal: space.m }}>{children}</View>
    </View>
  );
}

export function Row({ label, value, children }: { label: string; value?: string; children?: ReactNode }) {
  return (
    <View accessible={!children} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', gap: space.s, minHeight: size.row, paddingVertical: space.s }}>
      <Text style={[font.body, { color: color.text, flexShrink: 1 }]}>{label}</Text>
      {value === undefined ? children : <Text style={[font.body, { color: color.dim }]}>{value}</Text>}
    </View>
  );
}

export function Field({ code, style, ...props }: TextInputProps & { code?: boolean }) {
  return (
    <TextInput {...props}
      style={[code ? font.code : font.body, { color: color.text, backgroundColor: color.fill, padding: space.m, borderRadius: size.radius }, style]} />
  );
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
  new Promise<boolean>((done) => Alert.alert(`Install ${name}?`, summary, [
    { text: 'Cancel', style: 'cancel', onPress: () => done(false) },
    { text: 'Install', onPress: () => done(true) },
  ]));

export const chooseUpdate = (name: string, summary: string) =>
  new Promise<'update' | 'new' | null>((done) => Alert.alert(`Update ${name}?`, summary, [
    { text: 'Update', onPress: () => done('update') },
    { text: 'Install separate copy', onPress: () => done('new') },
    { text: 'Cancel', style: 'cancel', onPress: () => done(null) },
  ]));
