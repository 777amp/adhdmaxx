import { selectionAsync } from 'expo-haptics';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { AccessibilityInfo, LayoutAnimation, PanResponder, ScrollView, Text, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isFolderDrop, moveTo, slotAt, type DropBounds } from './drag';
import { workspaceColor } from './launcher';
import { Action, font, Icon, space } from './ui';

export type ArrangeItem = { id: string; label: string; pinned?: boolean; lead: ReactNode };
type Drag = { id: string; x: number; y: number };

const EDGE = 90;

/** Edit mode: touch an app and drag it. One column draws rows, more draw a grid. */
export function ArrangeGrid({
  items,
  columns,
  onMove,
  onFolder,
  onSettings,
}: {
  items: ArrangeItem[];
  columns: number;
  onFolder: (id: string) => void;
  onMove: (ids: string[]) => void;
  onSettings: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  const [order, setOrder] = useState(items);
  // Pad by however much of the header overlaps: none when the screen already starts below it.
  const header = useHeaderHeight();
  const [page, setPage] = useState<ViewInstance | null>(null);
  const [top, setTop] = useState(0);
  const [given, setGiven] = useState(items.map((i) => i.id).join());
  const [drag, setDrag] = useState<Drag>();
  const [target, setTarget] = useState<ViewInstance | null>(null);
  const [over, setOver] = useState(false);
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
    timer: undefined as ReturnType<typeof setInterval> | undefined,
    motion: false,
    over: false,
    dropBounds: undefined as DropBounds | undefined,
    dropMeasure: 0,
    onFolder,
    items,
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
    let active = true;
    const change = (reduced: boolean) => {
      if (active) live.motion = !reduced;
    };
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', change);
    AccessibilityInfo.isReduceMotionEnabled().then(change, () => change(true));
    return () => {
      active = false;
      sub.remove();
      clearInterval(live.timer);
    };
  }, [live]);
  useEffect(() => {
    Object.assign(live, { order, cellWidth, cellHeight, columns, onMove, onFolder, items });
  });
  const measureDrop = useCallback(() => {
    const revision = ++live.dropMeasure;
    if (!target) {
      live.dropBounds = undefined;
      return;
    }
    target.measureInWindow((_x, y, _width, height) => {
      if (revision === live.dropMeasure && height > 0) live.dropBounds = { top: y, bottom: y + height };
    });
  }, [live, target]);
  // Measure during layout, before a gesture can begin. Late callbacks from
  // previous layout revisions cannot overwrite the current drop target.
  useLayoutEffect(() => {
    measureDrop();
    return () => { ++live.dropMeasure; };
  }, [measureDrop, header, top, width, live]);
  const [responder] = useState(() => {
    let held: { id: string; x: number; y: number; startX: number; startY: number; offset: number; dx: number; dy: number; pageY: number } | undefined;

    const place = () => {
      if (!held) return;
      const l = live;
      const x = held.startX + held.dx,
        y = held.startY + held.dy + l.offset - held.offset;
      setDrag({ id: held.id, x: x - held.x, y: y - held.y });
      const over = isFolderDrop(held.id, held.pageY, l.dropBounds);
      if (l.over !== over) {
        l.over = over;
        setOver(over);
        if (over) selectionAsync().catch(() => undefined);
      }
      if (over) return;
      const next = moveTo(l.order, held.id, slotAt(x, y, l.cellWidth, l.cellHeight, l.columns, l.order.length));
      if (next !== l.order) {
        if (l.motion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        l.order = next;
        setOrder(next);
      }
    };
    const end = (cancel = false, releaseY?: number) => {
      clearInterval(live.timer);
      const dropped = held && isFolderDrop(held.id, releaseY ?? held.pageY, live.dropBounds);
      if (held && (cancel || dropped)) {
        live.order = live.items;
        setOrder(live.items);
        if (!cancel) live.onFolder(held.id);
      } else if (held && live.order.some((item, i) => item.id !== live.items[i]?.id)) live.onMove(live.order.map((i) => i.id));
      live.over = false;
      setOver(false);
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
        selectionAsync().catch(() => undefined);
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
        clearInterval(live.timer);
        // Scrolls while the finger rests near the top or bottom.
        live.timer = setInterval(() => {
          const now = live;
          if (!held || now.over) return;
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
      onPanResponderRelease: (e) => end(false, e.nativeEvent.pageY),
      onPanResponderTerminate: () => end(true),
    });
  });
  const nudge = (id: string, by: number) => onMove(moveTo(order, id, order.findIndex((i) => i.id === id) + by).map((i) => i.id));

  return (
    <View ref={setPage} onLayout={() => page?.measureInWindow((_x, y) => setTop(y))} style={{ flex: 1, paddingTop: Math.max(0, header - top) }}>
      <View ref={setTarget} onLayout={measureDrop} collapsable={false} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center', backgroundColor: over ? workspaceColor.elevated : workspaceColor.bg }}>
        <Text style={[font.caption, { color: over ? workspaceColor.tint : workspaceColor.dim }]}>{over ? 'Release to choose a folder' : 'Drop an item here to choose a folder'}</Text>
      </View>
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
          <Text style={[font.caption, { color: workspaceColor.dim, textAlign: 'center', paddingTop: space.m }]}>Drag to rearrange. Pinned items stay first.</Text>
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
                        transform: [{ scale: lifted && live.motion ? 1.04 : 1 }],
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
