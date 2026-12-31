import DateTimePicker from '@react-native-community/datetimepicker';
import { Component, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type ViewStyle } from 'react-native';
import { actionSheet, NativeChart, NativeContextMenu, NativeMenu, NativeReorder, swift } from './native-ui';
import { CONTROL_LABEL } from './layout';
import { ScreenStack, ScreenStackItem } from 'react-native-screens';
import { Action, color, font, Icon, Section, size, space, type IconName } from './ui';
import type { Align, NodeType, UiNode } from './ui-schema';
import { moveItems } from './reorder';
import { echoed, popped } from './ui-state';

import { RichControl, TransferControl } from './interaction-ui';
/** SwiftUI slider; a stepper in builds without Expo UI. */
function Slider({ node, press }: { node: Of<'slider'>; press: Press }) {
  const [value, setValue] = useSynced(node.value, 0);
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  }, [value]);
  const { min = 0, max = 1, step } = node;
  if (!swift) return <Stepper node={{ type: 'stepper', title: node.title ?? '', value: node.value, min, max, step: step ?? (max - min) / 10, onChange: node.onChange }} press={press} />;
  return (
    <View style={{ alignSelf: 'stretch', minWidth: 160 }}>
      {node.title ? <Text style={[font.caption, { color: color.dim }]}>{node.title}</Text> : null}
      <swift.Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
        <swift.Slider
          value={value}
          min={min}
          max={max}
          step={step}
          onValueChange={(next) => {
            latest.current = next;
            setValue(next);
          }}
          onEditingChanged={(editing) => {
            if (!editing) press(node.onChange, latest.current);
          }}
        />
      </swift.Host>
    </View>
  );
}

/** SwiftUI chart; labelled bars in builds without Expo UI. */
function Chart({ node }: { node: Of<'chart'> }) {
  const top = Math.max(...node.data.map((d) => Math.abs(d.y)), 1e-9);
  return (
    <View style={{ gap: space.xs, alignSelf: 'stretch', minWidth: 200 }} accessibilityLabel={`${node.title ?? 'Chart'}: ${node.data.map((d) => `${d.x} ${d.y}`).join(', ')}`}>
      {node.title ? <Text style={[font.caption, { color: color.dim }]}>{node.title}</Text> : null}
      {swift ? (
        <NativeChart ui={swift} kind={node.kind ?? 'bar'} data={node.data} height={node.height ?? 220} />
      ) : (
        node.data.map((d, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text style={[font.caption, { color: color.text }]}>{`${d.x}: ${d.y}`}</Text>
            <View style={{ height: 6, borderRadius: 3, width: `${(Math.abs(d.y) / top) * 100}%`, backgroundColor: color.tint }} />
          </View>
        ))
      )}
    </View>
  );
}

/** Drag to reorder; arrows in builds without Expo UI. */
function Reorder({ node, press }: { node: Of<'reorder'>; press: Press }) {
  // The guest's copy wins only when its contents change, not on every redraw.
  const remote = JSON.stringify(node.items);
  const [items, setItems] = useState(node.items);
  const [seen, setSeen] = useState(remote);
  if (seen !== remote) {
    setSeen(remote);
    setItems(node.items);
  }
  const move = (from: number[], to: number) => {
    const next = moveItems(items, from, to);
    setItems(next);
    press(node.onChange, next);
  };
  if (swift) return <NativeReorder ui={swift} items={items} move={move} />;
  return (
    <View style={{ alignSelf: 'stretch' }}>
      {items.map((item, i) => (
        <View key={item} style={line}>
          <Text style={grow}>{item}</Text>
          {(
            [
              ['Move up', 'chevron.up', i - 1, i > 0],
              ['Move down', 'chevron.down', i + 2, i < items.length - 1],
            ] as const
          ).map(([label, icon, to, on]) => (
            <Pressable
              key={icon}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${item}`}
              disabled={!on}
              onPress={() => move([i], to)}
              style={{ width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.3 }}
            >
              <Icon name={icon as IconName} size={18} />
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Native component registry. A schema type without an entry here fails the typecheck. */
const ALIGN: Record<Align, ViewStyle['alignItems']> = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
const TEXT = {
  title: { fontSize: 28, fontWeight: '700' },
  headline: { fontSize: 17, fontWeight: '600' },
  body: font.body,
  caption: font.caption,
  code: font.code,
} as const;

type Of<K extends NodeType> = UiNode & { type: K };
/** Reports a handler id, and a control's new value, back to the guest. */
type Press = (id: string, value?: unknown) => void;
type Registry = { [K in NodeType]: (node: Of<K>, children: ReactNode, press: Press) => ReactNode };

const flex = (node: Of<'column'> | Of<'row'>) => ({ gap: node.gap ?? space.s, padding: node.padding, ...(node.align && { alignItems: ALIGN[node.align] }) });

function Button({
  title,
  icon,
  style = 'filled',
  disabled,
  label,
  onPress,
}: {
  label?: string;
  title: string;
  icon?: string;
  style?: 'filled' | 'plain' | 'danger';
  disabled?: boolean;
  onPress: () => void;
}) {
  const filled = style === 'filled';
  const tint = filled ? color.onTint : style === 'danger' ? color.danger : color.tint;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
        flexDirection: 'row',
        gap: space.s,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: size.touch,
        paddingHorizontal: space.m,
        borderRadius: size.radius,
        backgroundColor: filled ? color.tint : undefined,
      })}
    >
      {icon ? <Icon name={icon as IconName} size={18} tint={tint} /> : null}
      <Text style={[font.body, { fontWeight: '600', color: tint, flexShrink: 1 }]}>{title}</Text>
    </Pressable>
  );
}

function Sheet({ node, children, press }: { node: Of<'sheet'>; children: ReactNode; press: Press }) {
  // Swiping down closes it even if the guest's handler leaves `open` true.
  const [dismissed, setDismissed] = useState(false);
  const [wasOpen, setWasOpen] = useState(node.open);
  if (node.open !== wasOpen) {
    setWasOpen(node.open);
    if (!node.open) setDismissed(false);
  }
  const close = () => {
    setDismissed(true);
    press(node.onClose);
  };
  return (
    <Modal visible={node.open && !dismissed} animationType="slide" presentationStyle="pageSheet" allowSwipeDismissal onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.m, paddingTop: space.s }}>
          <Text accessibilityRole="header" style={[TEXT.headline, { color: color.text, flex: 1 }]}>
            {node.title}
          </Text>
          <Action title="Done" onPress={close} />
        </View>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: space.m, paddingBottom: space.l * 2, gap: space.s }}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Shows the user's value at once; the guest's copy wins when it differs from what was entered. */
function useSynced<T>(remote: T | undefined, initial: T) {
  const [local, setLocal] = useState(remote ?? initial);
  const sent = useRef<T[]>([]);
  useEffect(() => {
    if (remote !== undefined && !echoed(sent.current, remote)) setLocal(remote);
  }, [remote]);
  return [
    local,
    (next: T) => {
      sent.current = [...sent.current.slice(-49), next];
      setLocal(next);
    },
  ] as const;
}

const line = { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.touch, alignSelf: 'stretch', flexShrink: 1 } as const;
const grow = [font.body, { color: color.text }, CONTROL_LABEL];
const KEYBOARD = { default: 'default', number: 'number-pad', decimal: 'decimal-pad', email: 'email-address', url: 'url' } as const;

function Input({ node, press }: { node: Of<'input'>; press: Press }) {
  const [text, setText] = useSynced(node.value, '');
  const plain = node.secure || node.keyboard === 'email' || node.keyboard === 'url';
  return (
    <View style={{ gap: space.xs, alignSelf: 'stretch', minWidth: 160 }}>
      {node.label ? <Text style={[font.caption, { color: color.dim }]}>{node.label}</Text> : null}
      <TextInput
        value={text}
        placeholder={node.placeholder}
        accessibilityLabel={node.label ?? node.placeholder}
        keyboardType={KEYBOARD[node.keyboard ?? 'default']}
        secureTextEntry={node.secure}
        multiline={node.multiline}
        autoCapitalize={plain ? 'none' : undefined}
        autoCorrect={plain ? false : undefined}
        maxLength={10_000}
        returnKeyType={node.onSubmit ? 'done' : undefined}
        placeholderTextColor={color.dim}
        onChangeText={(next) => {
          setText(next);
          if (node.onChange) press(node.onChange, next);
        }}
        onSubmitEditing={(e) => {
          if (node.onSubmit) press(node.onSubmit, e.nativeEvent.text);
        }}
        style={[
          font.body,
          {
            color: color.text,
            backgroundColor: color.bg,
            borderColor: color.line,
            borderWidth: 0.5,
            borderRadius: size.radius,
            padding: space.s,
            minHeight: node.multiline ? size.touch * 2 : size.touch,
            textAlignVertical: 'top',
          },
        ]}
      />
    </View>
  );
}

function Toggle({ node, press }: { node: Of<'toggle'>; press: Press }) {
  const [on, setOn] = useSynced(node.value, false);
  return (
    <View style={line}>
      <Text style={grow}>{node.title}</Text>
      <Switch
        accessibilityLabel={node.title}
        value={on}
        onValueChange={(next) => {
          setOn(next);
          press(node.onChange, next);
        }}
      />
    </View>
  );
}

function Stepper({ node, press }: { node: Of<'stepper'>; press: Press }) {
  const [value, setValue] = useSynced(node.value, 0);
  const { min = -1e9, max = 1e9, step = 1 } = node;
  const control = (label: string, sign: number) => {
    const next = Math.min(max, Math.max(min, Math.round((value + sign * step) * 1e6) / 1e6));
    const off = next === value;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${node.title}`}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={() => {
          setValue(next);
          press(node.onChange, next);
        }}
        style={({ pressed }) => ({ width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : pressed ? 0.6 : 1 })}
      >
        <Icon name={(sign < 0 ? 'minus.circle' : 'plus.circle') as IconName} size={24} />
      </Pressable>
    );
  };
  return (
    <View style={line}>
      <Text style={grow}>{node.title}</Text>
      {control('Decrease', -1)}
      <Text accessibilityLiveRegion="polite" style={[font.body, { color: color.text, minWidth: 32, textAlign: 'center' }]}>
        {value}
      </Text>
      {control('Increase', 1)}
    </View>
  );
}

function Picker({ node, press }: { node: Of<'picker'>; press: Press }) {
  const [value, setValue] = useSynced(node.value, '');
  const choose = () =>
    ActionSheetIOS.showActionSheetWithOptions({ title: node.title, options: ['Cancel', ...node.options], cancelButtonIndex: 0 }, (i) => {
      const next = node.options[i - 1];
      if (next !== undefined) {
        setValue(next);
        press(node.onChange, next);
      }
    });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${node.title}, ${value || 'not set'}`} onPress={choose} style={({ pressed }) => [line, { opacity: pressed ? 0.6 : 1 }]}>
      <Text style={grow}>{node.title}</Text>
      <Text style={[font.body, { color: color.dim, flexShrink: 1 }]}>{value || 'Choose'}</Text>
      <Icon name={'chevron.up.chevron.down' as IconName} size={14} tint={color.dim} />
    </Pressable>
  );
}

/** Values are milliseconds since 1970, shown in the phone's time zone. */
function DateTime({ node, press }: { node: Of<'datetime'>; press: Press }) {
  const [value, setValue] = useSynced(node.value, 0);
  return (
    <View style={[line, { flexWrap: 'wrap' }]}>
      <Text style={grow}>{node.title}</Text>
      <DateTimePicker
        accessibilityLabel={node.title}
        value={new Date(value)}
        mode="datetime"
        display="compact"
        minimumDate={node.min === undefined ? undefined : new Date(node.min)}
        onValueChange={(_, date) => {
          setValue(date.getTime());
          press(node.onChange, date.getTime());
        }}
      />
    </View>
  );
}

/** The screens on show. The guest owns the list; a native swipe hides the top one at once. */
export function useScreens(root: UiNode | null, press: Press) {
  const all = root?.type === 'navigation' ? (root.children ?? []) : [];
  const total = all.length;
  const [pop, setPop] = useState({ total: 0, count: 0 });
  const count = pop.total === total ? pop.count : 0;
  if (pop.count && pop.total !== total) setPop({ total, count: 0 });
  const latest = useRef(count);
  useEffect(() => {
    latest.current = count;
  });
  const screens = all.slice(0, total - count) as Of<'screen'>[];
  const dismiss = (index: number, dismissCount = 1) => {
    const next = popped(total, latest.current, index, dismissCount);
    if (next === latest.current || root?.type !== 'navigation') return;
    latest.current = next;
    setPop({ total, count: next });
    press(root.onBack);
  };
  return { screens, title: screens.at(-1)?.title, canBack: screens.length > 1, back: () => dismiss(screens.length - 1), dismiss };
}

/** Native push, pop and swipe back. The run screen's header stays in charge of the title. */
export function Screens({ nav, press, bottom, onError }: { nav: ReturnType<typeof useScreens>; press: Press; bottom: number; onError: (message: string) => void }) {
  return (
    <ScreenStack style={StyleSheet.absoluteFill}>
      {nav.screens.map((screen, i) => (
        <ScreenStackItem
          key={i}
          screenId={`screen-${i}`}
          activityState={2}
          stackPresentation="push"
          headerConfig={{ hidden: true }}
          style={StyleSheet.absoluteFill}
          onDismissed={(e) => nav.dismiss(i, e.nativeEvent.dismissCount)}
        >
          <Scroll bottom={bottom}>
            <Boundary node={screen} onError={onError}>
              <Rendered node={screen} press={press} />
            </Boundary>
          </Scroll>
        </ScreenStackItem>
      ))}
    </ScreenStack>
  );
}

export function Scroll({ children, bottom, overlay }: { children: ReactNode; bottom: number; overlay?: boolean }) {
  return (
    <ScrollView
      style={[overlay ? StyleSheet.absoluteFill : { flex: 1 }, { backgroundColor: color.bg }]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ padding: space.m, paddingBottom: space.m + bottom }}
    >
      {children}
    </ScrollView>
  );
}

/** A component that fails to draw shows a message instead of closing the app. The next render retries. */
export class Boundary extends Component<{ node: UiNode; onError: (message: string) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch(error: Error) {
    this.props.onError(`Could not draw the screen: ${error.message}`);
  }
  componentDidUpdate(before: { node: UiNode }) {
    if (this.state.failed && before.node !== this.props.node) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <Text style={[font.body, { color: color.danger }]}>This screen could not be drawn. See the console.</Text> : this.props.children;
  }
}

const REGISTRY: Registry = {
  input: (node, _, press) => <Input node={node} press={press} />,
  toggle: (node, _, press) => <Toggle node={node} press={press} />,
  stepper: (node, _, press) => <Stepper node={node} press={press} />,
  picker: (node, _, press) => <Picker node={node} press={press} />,
  datetime: (node, _, press) => <DateTime node={node} press={press} />,
  // The run screen draws navigation with Screens; only its screens reach here.
  navigation: () => null,
  screen: (_, children) => <View style={{ gap: space.s }}>{children}</View>,
  button: (node, _, press) => <Button title={node.title} icon={node.icon} style={node.style} disabled={node.disabled} label={node.label} onPress={() => press(node.onPress)} />,
  menu: (node, _, press) =>
    swift && node.style !== 'sheet' ? (
      <NativeMenu ui={swift} title={node.title} items={node.items} pick={(item) => press(item.onPress)} />
    ) : (
      <Button title={node.title} icon="ellipsis.circle" style="plain" onPress={() => actionSheet(node.items, (item) => press(item.onPress))} />
    ),
  contextMenu: (node, children, press) =>
    swift ? (
      <NativeContextMenu ui={swift} items={node.items} pick={(item) => press(item.onPress)}>
        {children}
      </NativeContextMenu>
    ) : (
      <Pressable accessibilityHint="Long press for actions" onLongPress={() => actionSheet(node.items, (item) => press(item.onPress))}>
        {children}
      </Pressable>
    ),
  chart: (node) => <Chart node={node} />,
  richText: (node, _, press) => <RichControl node={node} press={press} />,
  transfer: (node, _, press) => <TransferControl node={node} press={press} />,
  reorder: (node, _, press) => <Reorder node={node} press={press} />,
  slider: (node, _, press) => <Slider node={node} press={press} />,
  progress: (node) => (
    <View style={{ gap: space.xs, alignSelf: 'stretch', minWidth: 160 }}>
      {node.title ? <Text style={[font.caption, { color: color.dim }]}>{node.title}</Text> : null}
      {node.value === undefined ? (
        <ActivityIndicator accessibilityLabel={node.title ?? 'Working'} />
      ) : (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(node.value * 100) }}
          style={{ height: 6, borderRadius: 3, backgroundColor: color.line, overflow: 'hidden' }}
        >
          <View style={{ height: 6, width: `${node.value * 100}%`, backgroundColor: color.tint }} />
        </View>
      )}
    </View>
  ),
  sheet: (node, children, press) => (
    <Sheet node={node} press={press}>
      {children}
    </Sheet>
  ),
  column: (node, children) => <View style={flex(node)}>{children}</View>,
  row: (node, children) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }, flex(node)]}>{children}</View>,
  section: (node, children) => (
    <Section title={node.title} separators={false}>
      <View style={{ paddingVertical: space.m, gap: space.s }}>{children}</View>
    </Section>
  ),
  spacer: (node) => <View style={{ height: node.size ?? space.m, width: node.size ?? space.m }} />,
  divider: () => <View style={{ height: 0.5, alignSelf: 'stretch', backgroundColor: color.line }} />,
  text: (node) => (
    <Text
      selectable
      accessibilityRole={node.style === 'title' || node.style === 'headline' ? 'header' : undefined}
      style={[TEXT[node.style ?? 'body'], { color: color[node.color ?? (node.style === 'caption' ? 'dim' : 'text')], textAlign: node.align, flexShrink: 1 }]}
    >
      {node.value}
    </Text>
  ),
  icon: (node) => (
    <View accessible={!!node.label} accessibilityLabel={node.label} accessibilityRole={node.label ? 'image' : undefined}>
      <Icon name={node.name as IconName} size={node.size} tint={color[node.color ?? 'tint']} />
    </View>
  ),
  image: (node) => (
    <Image
      source={{ uri: node.src }}
      resizeMode="contain"
      accessible={!!node.label}
      accessibilityLabel={node.label}
      style={{ height: node.height ?? 200, alignSelf: 'stretch', minWidth: Math.min(node.height ?? 200, 200) }}
    />
  ),
};

export function Rendered({ node, press }: { node: UiNode; press: Press }): ReactNode {
  const draw = REGISTRY[node.type] as (node: UiNode, children: ReactNode, press: Press) => ReactNode;
  return draw(node, 'children' in node ? node.children?.map((child, i) => <Rendered key={i} node={child} press={press} />) : null, press);
}
