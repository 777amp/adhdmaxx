import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { endHint, moveHint, placeBubble, targetFor, useHint, type Rect } from './hint';
import { targets } from './hint-target';
import { Action, color, font, size, space } from './ui';

/** The current test step as a bubble beside the button it names, or at the bottom. */
export function HintBar() {
  const hint = useHint();
  const path = usePathname();
  const screen = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [rect, setRect] = useState<Rect>();
  const [small, setSmall] = useState(false);
  const done = !!hint && hint.index === hint.steps.length;
  const step = hint && !done ? hint.steps[hint.index]! : '';
  useEffect(() => {
    // Polled: targets move with scrolling and screen transitions.
    const find = () => {
      const here = [...targets].filter((t) => t.path === path);
      const label = targetFor(step, here.map((t) => t.label));
      const target = here.reverse().find((t) => t.label === label);
      if (!target) return setRect(undefined);
      target.view.measureInWindow((x, y, width, height) => {
        const visible = width > 0 && y >= 0 && y + height <= screen.height;
        setRect((old) => (!visible ? undefined : old?.x === x && old?.y === y && old?.width === width && old?.height === height ? old : { x, y, width, height }));
      });
    };
    find();
    if (!step) return;
    const timer = setInterval(find, 300);
    return () => clearInterval(timer);
  }, [step, path, screen.height]);
  if (!hint || path === '/testing') return null;
  const at = rect && !small ? placeBubble(rect, screen) : undefined;
  const arrow = at ? <View style={{ marginLeft: at.arrow, width: 12, height: 12, marginVertical: -6, zIndex: 1, backgroundColor: color.tint, transform: [{ rotate: '45deg' }] }} /> : null;
  const count = done ? 'Pass if' : `${hint.index + 1}/${hint.steps.length}`;
  return (
    <FullWindowOverlay>
      <View pointerEvents="box-none" style={{ flex: 1 }}>
        <View pointerEvents="box-none" style={{ position: 'absolute', ...(at ? { left: at.left, width: at.width, ...('top' in at ? { top: Math.max(at.top, top) } : { bottom: at.bottom }) } : { right: space.s, bottom: bottom + space.s, width: small ? undefined : Math.min(300, screen.width - 16) }) }}>
          {at?.below ? arrow : null}
          <View style={{ backgroundColor: color.elevated, borderColor: color.tint, borderWidth: 1, borderRadius: size.radius, paddingHorizontal: space.s }}>
            {small ? (
              <Action title={`Show hint ${count}`} icon="questionmark.bubble" onPress={() => setSmall(false)} />
            ) : (
              <>
                <Text maxFontSizeMultiplier={1.4} style={[font.body, { fontSize: 15, color: color.text, paddingTop: space.s }]}>
                  {done ? hint.pass : step}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text maxFontSizeMultiplier={1.4} style={[font.caption, { color: color.dim, flex: 1 }]}>
                    {count}
                  </Text>
                  <Action title="Previous step" icon="chevron.left" onPress={() => moveHint(-1)} />
                  <Action title="Next step" icon="chevron.right" onPress={() => moveHint(1)} />
                  <Action title="Minimize hint" icon="chevron.down" onPress={() => setSmall(true)} />
                  <Action title="Close hint" icon="xmark" onPress={endHint} />
                </View>
              </>
            )}
          </View>
          {at && !at.below ? arrow : null}
        </View>
      </View>
    </FullWindowOverlay>
  );
}
