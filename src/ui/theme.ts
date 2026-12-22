/** Sfondo scuro bluastro e verde smeraldo. */
export const COLORS = {
  bg: '#0D1117',
  surface: '#1E2433',
  raised: '#2A3346',
  border: '#30363D',
  text: '#F1F5F9',
  muted: '#94A3B8',
  accent: '#10B981',
  onAccent: '#03150E',
  sale: '#34D399',
  restock: '#60A5FA',
  debt: '#F59E0B',
  danger: '#F87171',
  scrim: 'rgba(3, 6, 12, 0.72)',
} as const;

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const RADIUS = { sm: 10, md: 14, lg: 22, pill: 999 } as const;
export const DISPLAY_FONT = 'BricolageGrotesque_700Bold';

/** Colore pieno → sfondo tenue dello stesso colore. */
export const tint = (hex: string) => `${hex}26`;
