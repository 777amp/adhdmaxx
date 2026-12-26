import { useMemo } from 'react';
import { PlatformColor, Text, TextInput, type TextInputProps } from 'react-native';
import { highlight, type Kind } from './highlight';
import { color, font, size, space } from './ui';

const TINT: Record<Kind, ReturnType<typeof PlatformColor>> = {
  comment: color.dim, string: PlatformColor('systemRed'), keyword: PlatformColor('systemPink'),
  number: PlatformColor('systemOrange'), function: PlatformColor('systemIndigo'), property: color.tint,
};

/** A code editor whose text is colored by language. The text goes in as children, not `value`. */
export function CodeField({ code, path, style, ...props }: Omit<TextInputProps, 'value' | 'children'> & { code: string; path: string }) {
  const spans = useMemo(() => highlight(code, path), [code, path]);
  return (
    <TextInput {...props} multiline
      style={[font.code, { color: color.text, backgroundColor: color.fill, padding: space.m, borderRadius: size.radius }, style]}>
      {spans.map((s, i) => <Text key={i} style={{ color: s.kind ? TINT[s.kind] : color.text }}>{s.text}</Text>)}
    </TextInput>
  );
}
