/** N-E05: SwiftUI menus and controls. Null when this build has no Expo UI, so callers draw their fallback. */
import { requireOptionalNativeModule } from 'expo';
import type { ReactNode } from 'react';
import { ActionSheetIOS, View } from 'react-native';
import { color } from './ui';

export type MenuItem = { title: string; onPress: string; icon?: string; destructive?: boolean };

// Required only when the native side exists: importing it without one throws.
export const swift: typeof import('@expo/ui/swift-ui') | null = requireOptionalNativeModule('ExpoUI') ? require('@expo/ui/swift-ui') : null;

export function actionSheet(items: MenuItem[], pick: (item: MenuItem) => void) {
  ActionSheetIOS.showActionSheetWithOptions(
    {
      options: ['Cancel', ...items.map((i) => i.title)],
      cancelButtonIndex: 0,
      destructiveButtonIndex: items.flatMap((item, i) => (item.destructive ? [i + 1] : [])),
    },
    (i) => {
      const item = items[i - 1];
      if (item) pick(item);
    },
  );
}

const buttons = (ui: NonNullable<typeof swift>, items: MenuItem[], pick: (item: MenuItem) => void) =>
  items.map((item, i) => (
    <ui.Button key={i} label={item.title} systemImage={item.icon as never} role={item.destructive ? 'destructive' : undefined} onPress={() => pick(item)} />
  ));

export function NativeMenu({ ui, title, items, pick }: { ui: NonNullable<typeof swift>; title: string; items: MenuItem[]; pick: (item: MenuItem) => void }) {
  return (
    <ui.Host matchContents>
      <ui.Menu label={title} systemImage="ellipsis.circle">
        {buttons(ui, items, pick)}
      </ui.Menu>
    </ui.Host>
  );
}

export function NativeContextMenu({ ui, items, pick, children }: { ui: NonNullable<typeof swift>; items: MenuItem[]; pick: (item: MenuItem) => void; children: ReactNode }) {
  return (
    <ui.Host matchContents={{ vertical: true }} style={{ alignSelf: 'stretch' }}>
      <ui.ContextMenu>
        <ui.ContextMenu.Items>{buttons(ui, items, pick)}</ui.ContextMenu.Items>
        <ui.ContextMenu.Trigger>
          <ui.RNHostView matchContents>
            <View>{children}</View>
          </ui.RNHostView>
        </ui.ContextMenu.Trigger>
      </ui.ContextMenu>
    </ui.Host>
  );
}

export type ChartKind = 'bar' | 'line' | 'area' | 'point' | 'pie';
const SLICES = [color.tint, color.warn, color.danger, color.dim, color.text, color.line];

export function NativeChart({ ui, kind, data, height }: { ui: NonNullable<typeof swift>; kind: ChartKind; data: { x: string; y: number }[]; height: number }) {
  return (
    <ui.Host style={{ height, alignSelf: 'stretch' }}>
      <ui.Chart type={kind} data={kind === 'pie' ? data.map((d, i) => ({ ...d, color: SLICES[i % SLICES.length] })) : data} showGrid showLegend={kind === 'pie'} />
    </ui.Host>
  );
}

/** Edit mode shows drag handles. Without it a drag scrolls the screen and moving needs a long press. */
export function NativeReorder({ ui, items, move }: { ui: NonNullable<typeof swift>; items: string[]; move: (from: number[], to: number) => void }) {
  const { environment, listStyle, scrollDisabled } = require('@expo/ui/swift-ui/modifiers') as typeof import('@expo/ui/swift-ui/modifiers');
  return (
    <ui.Host style={{ height: items.length * 48 + 24, alignSelf: 'stretch' }}>
      <ui.List modifiers={[listStyle('plain'), scrollDisabled(), environment('editMode', 'active')]}>
        <ui.List.ForEach data={items} keyExtractor={(item) => item} recycling={false} onMove={move}>
          {({ item }) => <ui.Text>{item}</ui.Text>}
        </ui.List.ForEach>
      </ui.List>
    </ui.Host>
  );
}
