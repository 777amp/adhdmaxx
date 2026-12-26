/** Native component registry. A schema type without an entry here fails the typecheck. */
import type { ReactNode } from 'react';
import { Image, Text, View, type ViewStyle } from 'react-native';
import { color, font, Icon, Section, space, type IconName } from './ui';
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
type Registry = { [K in NodeType]: (node: Of<K>, children: ReactNode) => ReactNode };

const flex = (node: Of<'column'> | Of<'row'>) =>
  ({ gap: node.gap ?? space.s, padding: node.padding, alignItems: node.align ? ALIGN[node.align] : undefined });

const REGISTRY: Registry = {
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

export function Rendered({ node }: { node: UiNode }): ReactNode {
  const draw = REGISTRY[node.type] as (node: UiNode, children: ReactNode) => ReactNode;
  return draw(node, 'children' in node ? node.children?.map((child, i) => <Rendered key={i} node={child} />) : null);
}
