import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isThemeId,
  readThemePreference,
  saveThemePreference,
  THEMES,
  THEME_PREFERENCES_KEY,
} from '../src/theme.ts'

class MemoryStorage {
  private readonly values = new Map<string, string>()

  getItem(key: string) {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string) {
    this.values.set(key, value)
  }
}

function relativeLuminance(hex: string) {
  const channels = hex.slice(1).match(/.{2}/g)?.map((channel) => Number.parseInt(channel, 16) / 255) ?? []
  const [red, green, blue] = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0)
}

function contrastRatio(first: string, second: string) {
  const values = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a)
  return ((values[0] ?? 0) + 0.05) / ((values[1] ?? 0) + 0.05)
}

test('theme catalog contains all twelve approved choices with complete palette tokens', () => {
  assert.equal(Object.keys(THEMES).length, 12)
  for (const theme of Object.values(THEMES)) {
    assert.ok(theme.name.length > 0)
    for (const token of ['background', 'surface', 'raised', 'line', 'text', 'muted', 'primary', 'onPrimary', 'secondary', 'glow'] as const) {
      assert.ok(theme[token].length > 0, `${theme.name} has ${token}`)
    }
  }
});

test('theme text and primary controls meet contrast targets', () => {
  for (const theme of Object.values(THEMES)) {
    assert.ok(contrastRatio(theme.text, theme.background) >= 4.5, `${theme.name} text on background`)
    assert.ok(contrastRatio(theme.text, theme.surface) >= 4.5, `${theme.name} text on surface`)
    assert.ok(contrastRatio(theme.muted, theme.background) >= 4.5, `${theme.name} muted text on background`)
    assert.ok(contrastRatio(theme.muted, theme.surface) >= 4.5, `${theme.name} muted text on surface`)
    assert.ok(contrastRatio(theme.muted, theme.raised) >= 4.5, `${theme.name} muted text on raised surface`)
    assert.ok(contrastRatio(theme.primary, theme.surface) >= 4.5, `${theme.name} accent text on surface`)
    assert.ok(contrastRatio(theme.secondary, theme.surface) >= 4.5, `${theme.name} secondary text on surface`)
    assert.ok(contrastRatio(theme.onPrimary, theme.primary) >= 4.5, `${theme.name} primary button label`)
  }
})

test('theme preference writes and reads a versioned, allow-listed value', () => {
  const storage = new MemoryStorage()
  assert.equal(saveThemePreference('arctic-white', storage), true)
  assert.deepEqual(JSON.parse(storage.getItem(THEME_PREFERENCES_KEY) ?? '{}'), { version: 1, theme: 'arctic-white' })
  assert.equal(readThemePreference(storage), 'arctic-white')
  assert.equal(isThemeId('arctic-white'), true)
  assert.equal(isThemeId('unknown-theme'), false)
});

test('missing, corrupt and invalid stored preferences use Cyber Blue', () => {
  const storage = new MemoryStorage()
  assert.equal(readThemePreference(storage), 'cyber-blue')
  storage.setItem(THEME_PREFERENCES_KEY, '{bad json')
  assert.equal(readThemePreference(storage), 'cyber-blue')
  storage.setItem(THEME_PREFERENCES_KEY, JSON.stringify({ version: 999, theme: 'browser-css' }))
  assert.equal(readThemePreference(storage), 'cyber-blue')
  storage.setItem(THEME_PREFERENCES_KEY, JSON.stringify({ version: 999, theme: 'arctic-white' }))
  assert.equal(readThemePreference(storage), 'cyber-blue')
  assert.equal(readThemePreference(undefined), 'cyber-blue')
});

test('unavailable local storage does not stop the preview from loading', () => {
  const blockedStorage = {
    getItem() { throw new Error('storage blocked') },
    setItem() { throw new Error('storage blocked') },
  }
  assert.equal(readThemePreference(blockedStorage), 'cyber-blue')
  assert.equal(saveThemePreference('cyber-blue', blockedStorage), false)
});
