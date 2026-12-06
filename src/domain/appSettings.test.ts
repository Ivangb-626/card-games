import { describe, expect, it } from 'vitest'
import { newestSettings, readSettings, toggleFavorite, type AppSettings } from './appSettings'

const base: AppSettings = { language: 'es', animations: true, theme: 'system', felt: 'classic', cardBack: 'classic', cardFace: 'classic', homeOrder: 'physical-first', hidePhysical: false, favorites: [], updatedAt: 10 }

describe('app settings', () => {
  it('keeps valid saved values and falls back on the rest', () => {
    expect(readSettings({ language: 'en', theme: 'light', felt: 'neon', cardBack: 'red', animations: 'no' }, base))
      .toEqual({ ...base, language: 'en', theme: 'light', cardBack: 'red' })
    expect(readSettings(null, base)).toBe(base)
  })

  it('keeps the most recently changed copy, preferring the device on a tie', () => {
    const remote = { ...base, felt: 'blue' as const, updatedAt: 20 }
    expect(newestSettings(base, remote)).toBe(remote)
    expect(newestSettings({ ...base, updatedAt: 20 }, remote).felt).toBe('classic')
    expect(newestSettings(base, null)).toBe(base)
  })

  it('keeps only known, unique favourites and toggles them', () => {
    expect(readSettings({ favorites: ['digital', 'casino', 'digital', 'ratscrew-local'] }, base).favorites).toEqual(['digital', 'ratscrew-local'])
    expect(toggleFavorite(['digital'], 'digital-poker')).toEqual(['digital', 'digital-poker'])
    expect(toggleFavorite(['digital', 'digital-poker'], 'digital')).toEqual(['digital-poker'])
  })
})
