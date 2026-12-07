import { describe, expect, it } from 'vitest'
import { closingArrangement, closingPoints, createSpanishDeck, isChinchon, type ChinchonCard } from './chinchon'
import { startDigitalGame } from './digitalChinchon'
import { createPhysicalGame, isPlayerEliminated, getBustRoundPoints } from './physicalGame'
import {
  CLASSIC_CHINCHON,
  defaultVariants,
  isClassic,
  MAX_FAVORITE_VARIANTS,
  readChinchonVariants,
  readVariantPresets,
  withDefaultVariants,
  withFavoriteVariants,
  withoutFavoriteVariants,
} from './variants'

const card = (suit: ChinchonCard['suit'], rank: number): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })
const joker = (index = 1): ChinchonCard => ({ id: `comodin-${index}`, suit: 'comodin', rank: 0 })
const seats = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }]

describe('Chinchón variants', () => {
  it('reads unknown values as the classic rules and never mixes no jokers with joker chinchón', () => {
    expect(readChinchonVariants(null)).toEqual(CLASSIC_CHINCHON)
    expect(readChinchonVariants({ eliminationScore: 77, closeOnlyAtZero: 'yes' })).toEqual(CLASSIC_CHINCHON)
    expect(readChinchonVariants({ noJokers: true, jokerChinchon: true })).toMatchObject({ noJokers: true, jokerChinchon: false })
    expect(isClassic('chinchon', readChinchonVariants({ eliminationScore: 51 }))).toBe(false)
  })

  it('deals a 40-card deck without jokers', () => {
    expect(createSpanishDeck(false)).toHaveLength(40)
    const started = startDigitalGame(seats, 'ana', Math.random, { ...CLASSIC_CHINCHON, noJokers: true })
    if (!started.ok) throw new Error(started.error)
    const cards = [...started.state.deck, ...started.state.discard, ...Object.values(started.state.hands).flat()]
    expect(cards).toHaveLength(40)
    expect(cards.some((item) => item.suit === 'comodin')).toBe(false)
  })

  it('values a chinchón with a joker at −50 only with the variant', () => {
    const hand = [card('oros', 1), card('oros', 2), joker(), card('oros', 4), card('oros', 5), card('oros', 6), card('oros', 7)]
    const arrangement = closingArrangement(hand)!
    expect(isChinchon(hand)).toBe(false)
    expect(closingPoints(hand, arrangement)).toBe(-10)
    const rules = { ...CLASSIC_CHINCHON, jokerChinchon: true }
    expect(isChinchon(hand, rules)).toBe(true)
    expect(closingPoints(hand, arrangement, rules)).toBe(-50)
  })

  it('only lets players close with no loose cards when closing at 0', () => {
    const hand = [card('oros', 1), card('oros', 2), card('oros', 3), card('copas', 5), card('espadas', 5), card('bastos', 5), card('copas', 2)]
    expect(closingArrangement(hand)).not.toBeNull()
    expect(closingArrangement(hand, {}, { ...CLASSIC_CHINCHON, closeOnlyAtZero: true })).toBeNull()
  })

  it('knocks players out at the chosen score on the scoreboard', () => {
    const created = createPhysicalGame(['Ana', 'Beto'], 51)
    if (!created.ok) throw new Error(created.error)
    const game = { ...created.game, scores: { 'player-1': 51, 'player-2': 40 } }
    expect(isPlayerEliminated(game, 'player-1')).toBe(true)
    expect(isPlayerEliminated(game, 'player-2')).toBe(false)
    expect(getBustRoundPoints(game, 'player-2')).toBe(11)
  })

  it('stores the variants with a digital game and keeps classic games as they were', () => {
    const classic = startDigitalGame(seats, 'ana')
    const custom = startDigitalGame(seats, 'ana', Math.random, { ...CLASSIC_CHINCHON, eliminationScore: 151 })
    if (!classic.ok || !custom.ok) throw new Error('start failed')
    expect(classic.state.variants).toBeUndefined()
    expect(custom.state.variants?.eliminationScore).toBe(151)
    expect(custom.state.scoreboard.eliminationScore).toBe(151)
  })
})

describe('saved variant combinations', () => {
  const noJokers = { ...CLASSIC_CHINCHON, noJokers: true }

  it('saves a default and named favourites, replacing a favourite with the same name', () => {
    let presets = withDefaultVariants({}, 'chinchon', noJokers)
    presets = withFavoriteVariants(presets, 'chinchon', 'La de casa', noJokers)
    presets = withFavoriteVariants(presets, 'chinchon', 'La de casa', CLASSIC_CHINCHON)
    expect(defaultVariants('chinchon', presets)).toEqual(noJokers)
    expect(presets.chinchon?.favorites).toEqual([{ name: 'La de casa', variants: CLASSIC_CHINCHON }])
    presets = withoutFavoriteVariants(presets, 'chinchon', 'La de casa')
    expect(presets.chinchon?.favorites).toEqual([])
  })

  it('keeps at most the allowed number of favourites and reads them back safely', () => {
    let presets = {}
    for (let index = 0; index < MAX_FAVORITE_VARIANTS + 2; index += 1) presets = withFavoriteVariants(presets, 'chinchon', `F${index}`, noJokers)
    const read = readVariantPresets(JSON.parse(JSON.stringify(presets)))
    expect(read.chinchon?.favorites).toHaveLength(MAX_FAVORITE_VARIANTS)
    expect(readVariantPresets({ chinchon: { default: 'x', favorites: [{ name: '' }, 3] } })).toEqual({ chinchon: { default: CLASSIC_CHINCHON, favorites: [] } })
  })

  it('stores the classic rules as no default', () => {
    expect(withDefaultVariants({}, 'chinchon', CLASSIC_CHINCHON).chinchon?.default).toBeNull()
  })
})

describe('dealer on the scoreboard (Fase 10)', () => {
  it('draws a dealer and passes the deal to the next player still in the game each round', async () => {
    const { closeRound, drawDealer, setRoundScore, startNextRound } = await import('./physicalGame')
    const created = createPhysicalGame(['Ana', 'Beto', 'Carla'])
    if (!created.ok) throw new Error(created.error)
    let game = drawDealer(created.game, () => 0)
    expect(game.dealerId).toBe('player-1')
    for (const id of ['player-1', 'player-2', 'player-3']) {
      const scored = setRoundScore(game, id, id === 'player-2' ? 70 : 5)
      if (!scored.ok) throw new Error(scored.error)
      game = scored.game
    }
    game = { ...game, scores: { ...game.scores, 'player-2': 40 } }
    const closed = closeRound(game)
    if (!closed.ok) throw new Error(closed.error)
    // Beto llega a 110 y queda fuera: reparte Carla.
    const next = startNextRound(closed.game)
    if (!next.ok) throw new Error(next.error)
    expect(next.game.dealerId).toBe('player-3')
  })
})
