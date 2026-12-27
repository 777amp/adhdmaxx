import { usePathname } from 'expo-router';
import { useState } from 'react';
import { PanResponder, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { endHint, moveHint, useHint } from './hint';
import { Action, color, font, Icon, size, space } from './ui';

/** Floats the current test step over every screen, sheets included. Drag the title to move it. */
export function HintBar() {
  const hint = useHint();
  const path = usePathname();
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [y, setY] = useState(() => height * 0.45);
  const [small, setSmall] = useState(false);
  const [drag] = useState(() => ({ from: 0, y: height * 0.45 }));
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        drag.from = drag.y;
      },
      onPanResponderMove: (_, g) => {
        drag.y = drag.from + g.dy;
        setY(drag.y);
      },
    }),
  );
  if (!hint || path === '/testing') return null;
  const done = hint.index === hint.steps.length;
  return (
    <FullWindowOverlay>
      <View pointerEvents="box-none" style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            left: space.s,
            right: space.s,
            top: Math.min(Math.max(y, top), height - bottom - size.touch * 3),
            backgroundColor: color.elevated,
            borderColor: color.tint,
            borderWidth: 1,
            borderRadius: size.radius,
            paddingHorizontal: space.s,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View {...pan.panHandlers} accessibilityLabel="Move test hint" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: size.touch }}>
              <Icon name="line.3.horizontal" size={14} tint={color.dim} />
              <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[font.caption, { color: color.dim, flex: 1 }]}>
                {done ? 'Pass if' : `Step ${hint.index + 1}/${hint.steps.length}`} · {hint.title}
              </Text>
            </View>
            <Action title="Previous step" icon="chevron.left" onPress={() => moveHint(-1)} />
            <Action title="Next step" icon="chevron.right" onPress={() => moveHint(1)} />
            <Action title={small ? 'Show hint' : 'Minimize hint'} icon={small ? 'chevron.down' : 'chevron.up'} onPress={() => setSmall(!small)} />
            <Action title="Close hint" icon="xmark" onPress={endHint} />
          </View>
          {small ? null : (
            <Text maxFontSizeMultiplier={1.4} style={[font.body, { fontSize: 15, color: color.text, paddingBottom: space.s }]}>
              {done ? hint.pass : hint.steps[hint.index]}
            </Text>
          )}
        </View>
      </View>
    </FullWindowOverlay>
  );
}
