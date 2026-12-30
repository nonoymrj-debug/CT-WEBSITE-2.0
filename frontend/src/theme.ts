export const THEME_PREFERENCES_KEY = 'faraday-tech:ui-preferences:v1'

export const THEMES = {
  'cyber-blue': {
    name: 'Cyber Blue',
    background: '#07111f',
    surface: '#0c192b',
    raised: '#11233a',
    line: '#1d3856',
    text: '#f1f7ff',
    muted: '#91a8c4',
    primary: '#4b9fff',
    onPrimary: '#07111f',
    secondary: '#41d9c1',
    glow: 'rgba(75, 159, 255, .18)',
  },
  'cyberpunk-neon': {
    name: 'Cyberpunk Neon',
    background: '#130a20',
    surface: '#1b1030',
    raised: '#291642',
    line: '#51276b',
    text: '#fff2ff',
    muted: '#c19aca',
    primary: '#f34fdb',
    onPrimary: '#130a20',
    secondary: '#42e6ec',
    glow: 'rgba(243, 79, 219, .18)',
  },
  'matrix-green': {
    name: 'Matrix Green',
    background: '#06120b',
    surface: '#0b1c11',
    raised: '#10291a',
    line: '#1d4b2b',
    text: '#eaffef',
    muted: '#9bc6a6',
    primary: '#3bdf70',
    onPrimary: '#06120b',
    secondary: '#a5f35d',
    glow: 'rgba(59, 223, 112, .16)',
  },
  'galactic-space': {
    name: 'Galactic Space',
    background: '#0a0c20',
    surface: '#11142d',
    raised: '#1a2042',
    line: '#343c72',
    text: '#f4f4ff',
    muted: '#a5acd2',
    primary: '#8e8bff',
    onPrimary: '#0a0c20',
    secondary: '#51d5ff',
    glow: 'rgba(142, 139, 255, .2)',
  },
  holographic: {
    name: 'Holographic',
    background: '#101423',
    surface: '#171d30',
    raised: '#222b43',
    line: '#3c4a65',
    text: '#f7f8ff',
    muted: '#aab7ca',
    primary: '#9a8cff',
    onPrimary: '#101423',
    secondary: '#58ddcf',
    glow: 'rgba(154, 140, 255, .17)',
  },
  'midnight-black': {
    name: 'Midnight Black',
    background: '#090a0d',
    surface: '#111318',
    raised: '#191c22',
    line: '#30343c',
    text: '#f5f6f8',
    muted: '#a4aab4',
    primary: '#a7c9ff',
    onPrimary: '#090a0d',
    secondary: '#83dec8',
    glow: 'rgba(167, 201, 255, .12)',
  },
  'arctic-white': {
    name: 'Arctic White',
    background: '#f2f7fc',
    surface: '#ffffff',
    raised: '#e8f1fa',
    line: '#cfdeec',
    text: '#172a3e',
    muted: '#526a80',
    primary: '#176ac3',
    onPrimary: '#ffffff',
    secondary: '#087e79',
    glow: 'rgba(23, 106, 195, .12)',
  },
  'crimson-technology': {
    name: 'Crimson Technology',
    background: '#180b11',
    surface: '#241019',
    raised: '#351720',
    line: '#5a2935',
    text: '#fff3f5',
    muted: '#d1a4ad',
    primary: '#f15f78',
    onPrimary: '#180b11',
    secondary: '#ffb36b',
    glow: 'rgba(241, 95, 120, .17)',
  },
  'quantum-purple': {
    name: 'Quantum Purple',
    background: '#100a1c',
    surface: '#19112a',
    raised: '#26183d',
    line: '#49306d',
    text: '#faf5ff',
    muted: '#bba9d1',
    primary: '#b27aff',
    onPrimary: '#100a1c',
    secondary: '#6fd7ff',
    glow: 'rgba(178, 122, 255, .18)',
  },
  'emerald-tech': {
    name: 'Emerald Tech',
    background: '#071612',
    surface: '#0d211a',
    raised: '#153126',
    line: '#285541',
    text: '#effff7',
    muted: '#a1c6b2',
    primary: '#48d59a',
    onPrimary: '#071612',
    secondary: '#a2df73',
    glow: 'rgba(72, 213, 154, .16)',
  },
  'solar-flare': {
    name: 'Solar Flare',
    background: '#1b1108',
    surface: '#2a1a0b',
    raised: '#3c250d',
    line: '#68441b',
    text: '#fff8eb',
    muted: '#d1b58c',
    primary: '#ffad3d',
    onPrimary: '#1b1108',
    secondary: '#ff6c59',
    glow: 'rgba(255, 173, 61, .16)',
  },
  'minimal-professional': {
    name: 'Minimal Professional',
    background: '#f3f5f8',
    surface: '#ffffff',
    raised: '#e9eef4',
    line: '#d6dee8',
    text: '#192536',
    muted: '#536477',
    primary: '#285f9e',
    onPrimary: '#ffffff',
    secondary: '#267d75',
    glow: 'rgba(40, 95, 158, .1)',
  },
} as const

export type ThemeId = keyof typeof THEMES

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

const validThemeIds = new Set<string>(Object.keys(THEMES))

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && validThemeIds.has(value)
}

function browserStorage(): StorageLike | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

export function readThemePreference(storage: StorageLike | undefined = browserStorage()): ThemeId {
  if (!storage) return 'cyber-blue'

  try {
    const stored = storage.getItem(THEME_PREFERENCES_KEY)
    if (!stored) return 'cyber-blue'
    const parsed: unknown = JSON.parse(stored)
    if (typeof parsed === 'object' && parsed !== null && 'version' in parsed && parsed.version === 1 && 'theme' in parsed && isThemeId(parsed.theme)) {
      return parsed.theme
    }
  } catch {
    // Corrupted or unavailable local preferences must not block app startup.
  }

  return 'cyber-blue'
}

export function saveThemePreference(theme: ThemeId, storage: StorageLike | undefined = browserStorage()): boolean {
  if (!storage || !isThemeId(theme)) return false

  try {
    storage.setItem(THEME_PREFERENCES_KEY, JSON.stringify({ version: 1, theme }))
    return true
  } catch {
    return false
  }
}
