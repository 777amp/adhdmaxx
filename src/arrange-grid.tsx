import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { LayoutAnimation, PanResponder, ScrollView, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { moveTo, slotAt } from './drag';
import { workspaceColor } from './launcher';
import { Action, font, Icon, space } from './ui';

export type ArrangeItem = { id: string; label: string; pinned?: boolean; lead: ReactNode };
type Drag = { id: string; x: number; y: number };

const EDGE = 90;

/** Edit mode: touch an app and drag it. One column draws rows, more draw a grid. */
export function ArrangeGrid({ items, columns, onMove, onSettings }: { items: ArrangeItem[]; columns: number; onMove: (ids: string[]) => void; onSettings: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const [order, setOrder] = useState(items);
  // Pad by however much of the header overlaps: none when the screen already starts below it.
  const header = useHeaderHeight();
  const [page, setPage] = useState<ViewInstance | null>(null);
  const [top, setTop] = useState(0);
  const [given, setGiven] = useState(items.map((i) => i.id).join());
  const [drag, setDrag] = useState<Drag>();
  const [width, setWidth] = useState(0);
  const grid = columns > 1;
  const cellHeight = grid ? 104 : 56;
  const cellWidth = width / columns;
  // Read by the responder, which is created once.
  const [live] = useState(() => ({
    order,
    cellWidth,
    cellHeight,
    columns,
    onMove,
    offset: 0,
    height: 0,
    content: 0,
    top: 0,
    scroll: null as ScrollViewInstance | null,
    frame: null as ViewInstance | null,
  }));
  // The stored order changed (a save finished, or an app was added): take it.
  const incoming = items.map((i) => i.id).join();
  if (incoming !== given) {
    setGiven(incoming);
    setOrder(items);
  }
  useEffect(() => {
    Object.assign(live, { order, cellWidth, cellHeight, columns, onMove });
  });
  const [responder] = useState(() => {
    let held: { id: string; x: number; y: number; startX: number; startY: number; offset: number; dx: number; dy: number; pageY: number } | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    const place = () => {
      if (!held) return;
      const l = live;
      const x = held.startX + held.dx,
        y = held.startY + held.dy + l.offset - held.offset;
      setDrag({ id: held.id, x: x - held.x, y: y - held.y });
      const next = moveTo(l.order, held.id, slotAt(x, y, l.cellWidth, l.cellHeight, l.columns, l.order.length));
      if (next !== l.order) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        l.order = next;
        setOrder(next);
      }
    };
    const end = () => {
      clearInterval(timer);
      if (held) live.onMove(live.order.map((i) => i.id));
      held = undefined;
      setDrag(undefined);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const l = live;
        const { locationX: x, locationY: y } = e.nativeEvent;
        const slot = slotAt(x, y, l.cellWidth, l.cellHeight, l.columns, l.order.length);
        const item = l.order[slot];
        // Empty space below the last app starts nothing.
        if (!item || y >= Math.ceil(l.order.length / l.columns) * l.cellHeight) return;
        held = {
          id: item.id,
          x: x - (slot % l.columns) * l.cellWidth,
          y: y - Math.floor(slot / l.columns) * l.cellHeight,
          startX: x,
          startY: y,
          offset: l.offset,
          dx: 0,
          dy: 0,
          pageY: e.nativeEvent.pageY,
        };
        live.frame?.measureInWindow((_x, top) => {
          live.top = top;
        });
        clearInterval(timer);
        // Scrolls while the finger rests near the top or bottom.
        timer = setInterval(() => {
          const now = live;
          if (!held) return;
          const at = held.pageY - now.top;
          const step = at < EDGE ? -8 : at > now.height - EDGE ? 8 : 0;
          const offset = Math.min(Math.max(0, now.content - now.height), Math.max(0, now.offset + step));
          if (offset === now.offset) return;
          now.offset = offset;
          now.scroll?.scrollTo({ y: offset, animated: false });
          place();
        }, 16);
        place();
      },
      onPanResponderMove: (e, g) => {
        if (!held) return;
        held.dx = g.dx;
        held.dy = g.dy;
        held.pageY = e.nativeEvent.pageY;
        place();
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  });
  const nudge = (id: string, by: number) => onMove(moveTo(order, id, order.findIndex((i) => i.id === id) + by).map((i) => i.id));

  return (
    <View ref={setPage} onLayout={() => page?.measureInWindow((_x, y) => setTop(y))} style={{ flex: 1, paddingTop: Math.max(0, header - top) }}>
      <View
        ref={(v) => {
          Object.assign(live, { frame: v });
        }}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={(v) => {
            Object.assign(live, { scroll: v });
          }}
          scrollEnabled={false}
          onLayout={(e) => {
            Object.assign(live, { height: e.nativeEvent.layout.height });
          }}
          onContentSizeChange={(_, h) => {
            Object.assign(live, { content: h });
          }}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: bottom + space.l }}
        >
          <Text style={[font.caption, { color: workspaceColor.dim, textAlign: 'center', paddingTop: space.m }]}>Drag apps to move them. Pinned apps stay first.</Text>
          <Action title="Workspace settings" onPress={onSettings} />
          <View {...responder.panHandlers} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: Math.ceil(order.length / columns) * cellHeight }}>
            {width
              ? order.map((item, i) => {
                  const lifted = drag?.id === item.id;
                  return (
                    <View
                      key={item.id}
                      pointerEvents="none"
                      accessible
                      accessibilityLabel={item.label}
                      accessibilityActions={[
                        { name: 'earlier', label: 'Move earlier' },
                        { name: 'later', label: 'Move later' },
                      ]}
                      onAccessibilityAction={(e) => nudge(item.id, e.nativeEvent.actionName === 'earlier' ? -1 : 1)}
                      style={{
                        position: 'absolute',
                        left: lifted ? drag.x : (i % columns) * cellWidth,
                        top: lifted ? drag.y : Math.floor(i / columns) * cellHeight,
                        width: cellWidth,
                        height: cellHeight,
                        flexDirection: grid ? 'column' : 'row',
                        alignItems: 'center',
                        justifyContent: grid ? 'center' : 'flex-start',
                        gap: space.s,
                        zIndex: lifted ? 1 : 0,
                        transform: [{ scale: lifted ? 1.1 : 1 }],
                        opacity: lifted ? 0.85 : 1,
                      }}
                    >
                      {item.lead}
                      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontSize: grid ? 12 : 16, color: workspaceColor.text, flex: grid ? undefined : 1 }}>
                        {item.label}
                      </Text>
                      {grid ? null : <Icon name="line.3.horizontal" size={16} tint={workspaceColor.dim} />}
                    </View>
                  );
                })
              : null}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
