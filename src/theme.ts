/** Semantic colours. Claude influences dark only; light uses iOS system colours. No React Native imports. */
export const dark = {
  bg: '#262624',
  surface: '#30302E',
  elevated: '#393937',
  text: '#FAF9F5',
  secondary: '#B0AEA5',
  line: '#41413D',
  accent: '#E08266',
  onAccent: '#141413',
  danger: '#FFB4AB',
  warn: '#E5B567',
} as const;

export const light: Record<keyof typeof dark, string> = {
  bg: 'systemBackground',
  surface: 'secondarySystemBackground',
  elevated: 'systemGray5',
  text: 'label',
  secondary: 'secondaryLabel',
  line: 'separator',
  accent: 'systemBlue',
  onAccent: 'white',
  danger: 'systemRed',
  warn: 'systemOrange',
};

export const syntax = {
  dark: { string: '#A8C686', keyword: '#E8906F', number: '#E5B567', function: '#C3A6E8', property: '#8FBCE6' },
  light: { string: 'systemRed', keyword: 'systemPink', number: 'systemOrange', function: 'systemIndigo', property: 'systemBlue' },
} as const;
