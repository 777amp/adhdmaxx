import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Keyboard, type View } from 'react-native';
import { keyboardOverlap } from './layout';

/** Bottom padding that keeps the content of `ref` above the keyboard. */
export function useKeyboardInset() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardWillChangeFrame', (e) => {
      ref.current?.measureInWindow((_x, y, _w, height) => {
        Keyboard.scheduleLayoutAnimation(e);
        setInset(keyboardOverlap(y, height, e.endCoordinates.screenY));
      });
    });
    return () => sub.remove();
  }, []);
  return { ref, inset };
}
