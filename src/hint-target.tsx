import { usePathname } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type ViewInstance } from 'react-native';

type Target = { label: string; path: string; view: ViewInstance };
/** Buttons and rows a hint bubble can point at. */
export const targets = new Set<Target>();

export function HintTarget({ label, children }: { label: string; children: ReactNode }) {
  const current = usePathname();
  // The screen it was mounted on: screens underneath stay mounted.
  const [path] = useState(current);
  const ref = useRef<ViewInstance>(null);
  useEffect(() => {
    if (!ref.current) return;
    const target = { label, path, view: ref.current };
    targets.add(target);
    return () => {
      targets.delete(target);
    };
  }, [label, path]);
  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}
