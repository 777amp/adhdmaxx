import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { HintTarget } from './hint-target';
import { Children, isValidElement, type ReactNode } from 'react';
import {
  StyleSheet,
  Alert,
  ActivityIndicator,
  Appearance,
  DynamicColorIOS,
  useWindowDimensions,
  PlatformColor,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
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
  section: { fontSize: 15, fontWeight: '600' },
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

/** Grouped card with inset separators. `footer` says what the group affects. */
export function Section({ title, footer, separators = true, children }: { title?: string; footer?: string; separators?: boolean; children: ReactNode }) {
  const note = [font.caption, { color: color.dim, paddingHorizontal: space.m }];
  return (
    <View style={{ gap: space.s }}>
      {title ? (
        <Text accessibilityRole="header" style={[note, font.section]}>
          {title}
        </Text>
      ) : null}
      <View style={{ backgroundColor: color.fill, borderRadius: size.radius, borderCurve: 'continuous', paddingHorizontal: space.m }}>
        {Children.toArray(children).map((child, i) => (
          <View key={isValidElement(child) ? child.key : i} style={i && separators ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line } : undefined}>
            {child}
          </View>
        ))}
      </View>
      {footer ? <Text style={note}>{footer}</Text> : null}
    </View>
  );
}

/** A settings row. `onPress` makes it a button with a chevron; `selected` makes it a checkbox. */
export function Row(props: Parameters<typeof RowView>[0]) {
  return (
    <HintTarget label={props.label}>
      <RowView {...props} />
    </HintTarget>
  );
}

function RowView({
  label,
  value,
  icon,
  tile = 'systemGray',
  onPress,
  children,
  selected,
}: {
  label: string;
  value?: string;
  icon?: IconName;
  tile?: string;
  onPress?: () => void;
  children?: ReactNode;
  selected?: boolean;
}) {
  const body = (
    <View
      accessible={!children && !onPress}
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: space.s, minHeight: size.row, paddingVertical: space.s }}
    >
      {icon ? (
        <View
          style={{ width: 29, height: 29, borderRadius: 7, borderCurve: 'continuous', backgroundColor: PlatformColor(tile), alignItems: 'center', justifyContent: 'center', marginRight: space.xs }}
        >
          <Icon name={icon} size={17} tint="white" />
        </View>
      ) : null}
      <Text style={[font.body, { color: color.text, flexGrow: 1, flexShrink: 1 }]}>{label}</Text>
      {value === undefined ? children : <Text style={[font.body, { color: color.dim }]}>{value}</Text>}
      {selected === undefined ? (
        onPress ? (
          <Icon name="chevron.right" size={13} tint={color.dim} />
        ) : null
      ) : (
        <Icon name={selected ? 'checkmark.circle.fill' : 'circle'} size={20} tint={selected ? color.tint : color.dim} />
      )}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole={selected === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={selected === undefined ? (value ? `${label}, ${value}` : label) : `${selected ? 'Deselect' : 'Select'} ${label}`}
      accessibilityState={selected === undefined ? undefined : { checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
    >
      {body}
    </Pressable>
  );
}

/** Asks before anything that cannot be undone. */
export const confirmDestructive = (title: string, message: string, label: string, run: () => void) =>
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: label, style: 'destructive', onPress: run },
  ]);

export function Field({ code, style, ...props }: TextInputProps & { code?: boolean }) {
  return (
    <TextInput
      clearButtonMode={code ? 'never' : 'while-editing'}
      {...props}
      style={[code ? font.code : font.body, { color: color.text, backgroundColor: color.fill, padding: space.m, borderRadius: size.radius }, style]}
    />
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

export function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.6 : 1,
        backgroundColor: color.tint,
        borderRadius: 25,
        minHeight: 50,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: space.m,
      })}
    >
      <Text style={[font.body, { fontWeight: '600', color: color.onTint }]}>{title}</Text>
    </Pressable>
  );
}

/** A symbol, a title and a line of text, as on an iOS "What's New" sheet. */
export function Feature({ icon, title, body, danger }: { icon: IconName; title: string; body: string; danger?: boolean }) {
  return (
    <View accessible style={{ flexDirection: 'row', gap: space.m }}>
      <View style={{ width: 36, alignItems: 'center' }}>
        <Icon name={icon} size={30} tint={danger ? color.danger : color.tint} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[font.body, { fontWeight: '600', color: color.text }]}>{title}</Text>
        <Text style={[font.body, { fontSize: 15, color: color.dim }]}>{body}</Text>
      </View>
    </View>
  );
}
