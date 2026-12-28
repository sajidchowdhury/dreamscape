/** Dreamscape design tokens (TS mirror of tokens.css). */

export const colors = {
  night950: '#0b1120',
  night900: '#101a30',
  night800: '#1b2a4a',
  sand50: '#f7f4ee',
  sand200: '#e6dcc8',
  river400: '#38bdf8',
  river500: '#0ea5e9',
  meadow400: '#34d399',
} as const;

export const motion = {
  durationFast: '150ms',
  durationBase: '240ms',
  durationCinematic: '2400ms',
  easeCinematic: 'cubic-bezier(0.65, 0, 0.35, 1)',
} as const;

export type ColorToken = keyof typeof colors;
