import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PERSONALIZATION,
  DEFAULT_ACCESS_SETTINGS,
  DEFAULT_PLAY_SETTINGS,
  effectiveSettings,
  gamesByDeck,
  moveGame,
  moveInOrder,
  newestSettings,
  readSettings,
  toggleFavorite,
  type AppSettings,
} from './appSettings'

const base: AppSettings = { language: 'es', animations: true, play: DEFAULT_PLAY_SETTINGS, access: DEFAULT_ACCESS_SETTINGS, ...DEFAULT_PERSONALIZATION, updatedAt: 10 }

describe('app settings', () => {
  it('keeps valid saved values and falls back on the rest', () => {
    expect(readSettings({ language: 'en', theme: 'light', felt: 'neon', cardBack: 'red', animations: 'no' }, base))
      .toEqual({ ...base, language: 'en', theme: 'light', cardBack: 'red' })
    expect(readSettings(null, base)).toBe(base)
  })

  it('keeps Italian and Basque and ignores unknown languages', () => {
    expect(readSettings({ language: 'eu' }, base).language).toBe('eu')
    expect(readSettings({ language: 'it' }, base).language).toBe('it')
    expect(readSettings({ language: 'fr' }, base).language).toBe('es')
  })

  it('reads the old home order and hide-physical settings', () => {
    const read = readSettings({ homeOrder: 'digital-first', hidePhysical: true }, base)
    expect(read.modeOrder).toEqual(['digital', 'physical', 'local', 'learn'])
    expect(read.hiddenModes).toEqual(['physical'])
  })

  it('completes partial orders and drops unknown entries', () => {
    expect(readSettings({ modeOrder: ['local', 'casino'] }, base).modeOrder).toEqual(['local', 'physical', 'digital', 'learn'])
    expect(readSettings({ deckOrder: ['english'] }, base).deckOrder).toEqual(['english', 'spanish', 'any'])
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

  it('applies only language and animations for guests', () => {
    const custom: AppSettings = { ...base, language: 'en', animations: false, theme: 'light', favorites: ['digital'], modeOrder: ['local', 'digital', 'physical'] }
    expect(effectiveSettings(custom, true)).toBe(custom)
    expect(effectiveSettings(custom, false)).toEqual({ ...base, language: 'en', animations: false })
  })
})

describe('ordering', () => {
  it('moves items up and down within bounds', () => {
    expect(moveInOrder(['a', 'b', 'c'], 'c', -1)).toEqual(['a', 'c', 'b'])
    expect(moveInOrder(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
  })

  it('moves a game only within its mode and deck', () => {
    const order = moveGame(base.gameOrder, 'digital-ratscrew', -1)
    expect(gamesByDeck({ ...base, gameOrder: order }, 'digital')).toEqual([
      { deck: 'spanish', games: ['digital', 'digital-brisca', 'digital-escoba', 'digital-tute', 'digital-cinquillo', 'digital-sieteymedio', 'digital-mus'] },
      { deck: 'english', games: ['digital-blackjack', 'digital-ocho', 'digital-hearts', 'digital-spades', 'digital-gin', 'digital-klondike', 'digital-ratscrew', 'digital-poker'] },
    ])
    expect(moveGame(base.gameOrder, 'digital', -1)).toEqual(base.gameOrder)
  })

  it('groups the games of a mode by deck in the chosen deck order', () => {
    expect(gamesByDeck({ ...base, deckOrder: ['english', 'spanish'] }, 'physical')).toEqual([
      { deck: 'english', games: ['physical-blackjack', 'physical-ocho', 'physical-hearts', 'physical-spades', 'physical-gin', 'physical-klondike', 'physical-poker'] },
      { deck: 'spanish', games: ['physical', 'physical-brisca', 'physical-escoba', 'physical-tute', 'physical-cinquillo', 'physical-sieteymedio', 'physical-mus'] },
    ])
    expect(gamesByDeck(base, 'local')).toEqual([
      { deck: 'spanish', games: ['chinchon-local', 'brisca-local', 'escoba-local', 'tute-local', 'cinquillo-local', 'sieteymedio-local', 'mus-local'] },
      { deck: 'english', games: ['blackjack-local', 'ocho-local', 'hearts-local', 'spades-local', 'gin-local', 'klondike-local', 'poker-local', 'ratscrew-local'] },
    ])
  })
})

describe('play settings', () => {
  it('are kept for guests and read safely', () => {
    const custom = { ...base, play: { ...DEFAULT_PLAY_SETTINGS, sounds: false } }
    expect(effectiveSettings(custom, false).play.sounds).toBe(false)
    expect(readSettings({ play: { sounds: 'no', vibrate: false } }, base).play).toEqual({ ...DEFAULT_PLAY_SETTINGS, vibrate: false })
  })
})
