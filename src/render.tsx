/** Native component registry. A schema type without an entry here fails the typecheck. */
import { type ReactNode, useEffect, useState } from 'react';
import { ActionSheetIOS, Image, Modal, Pressable, ScrollView, Text, View, type ViewStyle } from 'react-native';
import { Action, color, font, Icon, Section, size, space, type IconName } from './ui';
import type { Align, NodeType, UiNode } from './ui-schema';

const ALIGN: Record<Align, ViewStyle['alignItems']> = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
const TEXT = {
  title: { fontSize: 28, fontWeight: '700' },
  headline: { fontSize: 17, fontWeight: '600' },
  body: font.body,
  caption: font.caption,
  code: font.code,
} as const;

type Of<K extends NodeType> = UiNode & { type: K };
/** Reports a handler id back to the guest. */
type Press = (id: string) => void;
type Registry = { [K in NodeType]: (node: Of<K>, children: ReactNode, press: Press) => ReactNode };

const flex = (node: Of<'column'> | Of<'row'>) =>
  ({ gap: node.gap ?? space.s, padding: node.padding, alignItems: node.align ? ALIGN[node.align] : undefined });

function Button({ title, icon, style = 'filled', disabled, onPress }: { title: string; icon?: string; style?: 'filled' | 'plain' | 'danger'; disabled?: boolean; onPress: () => void }) {
  const filled = style === 'filled';
  const tint = filled ? 'white' : style === 'danger' ? color.danger : color.tint;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled ? 0.4 : pressed ? 0.6 : 1, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center',
        minHeight: size.touch, paddingHorizontal: space.m, borderRadius: size.radius, backgroundColor: filled ? color.tint : undefined })}>
      {icon ? <Icon name={icon as IconName} size={18} tint={tint} /> : null}
      <Text style={[font.body, { fontWeight: '600', color: tint, flexShrink: 1 }]}>{title}</Text>
    </Pressable>
  );
}

function Sheet({ node, children, press }: { node: Of<'sheet'>; children: ReactNode; press: Press }) {
  // Swiping down closes it even if the guest's handler leaves `open` true.
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => { if (!node.open) setDismissed(false); }, [node.open]);
  const close = () => { setDismissed(true); press(node.onClose); };
  return (
    <Modal visible={node.open && !dismissed} animationType="slide" presentationStyle="pageSheet" allowSwipeDismissal onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.m, paddingTop: space.s }}>
          <Text accessibilityRole="header" style={[TEXT.headline, { color: color.text, flex: 1 }]}>{node.title}</Text>
          <Action title="Done" onPress={close} />
        </View>
        <ScrollView contentContainerStyle={{ padding: space.m, paddingBottom: space.l * 2, gap: space.s }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

const REGISTRY: Registry = {
  button: (node, _, press) => <Button title={node.title} icon={node.icon} style={node.style} disabled={node.disabled} onPress={() => press(node.onPress)} />,
  menu: (node, _, press) => (
    <Button title={node.title} icon="ellipsis.circle" style="plain" onPress={() => ActionSheetIOS.showActionSheetWithOptions({
      options: ['Cancel', ...node.items.map((i) => i.title)], cancelButtonIndex: 0,
      destructiveButtonIndex: node.items.flatMap((item, i) => (item.destructive ? [i + 1] : [])),
    }, (i) => { const item = node.items[i - 1]; if (item) press(item.onPress); })} />
  ),
  sheet: (node, children, press) => <Sheet node={node} press={press}>{children}</Sheet>,
  column: (node, children) => <View style={flex(node)}>{children}</View>,
  row: (node, children) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }, flex(node)]}>{children}</View>,
  section: (node, children) => <Section title={node.title}><View style={{ paddingVertical: space.m, gap: space.s }}>{children}</View></Section>,
  spacer: (node) => <View style={{ height: node.size ?? space.m, width: node.size ?? space.m }} />,
  divider: () => <View style={{ height: 0.5, alignSelf: 'stretch', backgroundColor: color.line }} />,
  text: (node) => (
    <Text selectable accessibilityRole={node.style === 'title' || node.style === 'headline' ? 'header' : undefined}
      style={[TEXT[node.style ?? 'body'], { color: color[node.color ?? (node.style === 'caption' ? 'dim' : 'text')], textAlign: node.align, flexShrink: 1 }]}>
      {node.value}
    </Text>
  ),
  icon: (node) => (
    <View accessible={!!node.label} accessibilityLabel={node.label} accessibilityRole={node.label ? 'image' : undefined}>
      <Icon name={node.name as IconName} size={node.size} tint={color[node.color ?? 'tint']} />
    </View>
  ),
  image: (node) => (
    <Image source={{ uri: node.src }} resizeMode="contain" accessible={!!node.label} accessibilityLabel={node.label}
      style={{ height: node.height ?? 200, alignSelf: 'stretch', minWidth: node.height ?? 200 }} />
  ),
};

export function Rendered({ node, press }: { node: UiNode; press: Press }): ReactNode {
  const draw = REGISTRY[node.type] as (node: UiNode, children: ReactNode, press: Press) => ReactNode;
  return draw(node, 'children' in node ? node.children?.map((child, i) => <Rendered key={i} node={child} press={press} />) : null, press);
}
