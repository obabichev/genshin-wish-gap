import { createTheme, type MantineColorsTuple } from '@mantine/core';

const gold: MantineColorsTuple = [
  '#fdf9f0',
  '#f6edd6',
  '#eee0bb',
  '#e5d19d',
  '#dcc383',
  '#d3b672',
  '#bf9f5a',
  '#a2844a',
  '#86693a',
  '#6b522c',
];

// Mantine's dark palette, re-tinted to the navy of Genshin's menus.
// 0 = text, 4 = borders, 6 = inputs, 7 = body.
const dark: MantineColorsTuple = [
  '#ece5d8',
  '#cfc8b9',
  '#a9a395',
  '#7f7d80',
  '#4a5068',
  '#343a52',
  '#262c42',
  '#1b2033',
  '#151a29',
  '#0e121e',
];

export const theme = createTheme({
  fontFamily: 'Nunito, "Segoe UI", system-ui, -apple-system, sans-serif',
  headings: { fontFamily: 'Nunito, "Segoe UI", system-ui, sans-serif', fontWeight: '800' },
  primaryColor: 'gold',
  primaryShade: 5,
  autoContrast: true,
  luminanceThreshold: 0.45,
  colors: { gold, dark },
  defaultRadius: 'md',
  components: {
    Tooltip: { defaultProps: { withArrow: true, multiline: true, maw: 320, color: 'dark.6' } },
    SegmentedControl: { defaultProps: { radius: 'xl' } },
    Button: { defaultProps: { radius: 'xl' } },
  },
});
