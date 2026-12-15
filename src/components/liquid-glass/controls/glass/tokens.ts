// Theme colors shared by every canvas glass control; light/dark match the hero slider.
export type GlassThemeName = 'light' | 'dark'

export type GlassTokens = {
  /** Page color the glass refracts where nothing is drawn beneath it. */
  surface: string
  track: string
  accent: string
  accentDeep: string
  frostCenter: string
  frostEdge: string
  text: string
  textMuted: string
  well: string
}

export const glassTokens: Record<GlassThemeName, GlassTokens> = {
  light: {
    surface: '#e3e9e7',
    track: '#c5d0cd',
    accent: '#567d7b',
    accentDeep: '#385756',
    frostCenter: '#f6faf9',
    frostEdge: '#dfe7e5',
    text: '#243033',
    textMuted: '#5c6e72',
    well: 'rgba(36, 48, 51, 0.055)',
  },
  dark: {
    surface: '#171d20',
    track: '#313d42',
    accent: '#84b0ad',
    accentDeep: '#4a706e',
    frostCenter: '#263035',
    frostEdge: '#1a2226',
    text: '#e4eae9',
    textMuted: '#92a3a6',
    well: 'rgba(228, 234, 233, 0.065)',
  },
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h.slice(0, 6), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
