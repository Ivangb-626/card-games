import { describe, expect, it } from 'vitest'
import {
  applyCinquilloAction,
  canPlace,
  cinquilloMatchWinner,
  cinquilloPublicView,
  cinquilloSeatToBot,
  emptyTable,
  lineCards,
  placeCard,
  startCinquillo,
  type CinquilloCard,
  type CinquilloResult,
  type CinquilloSeat,
  type CinquilloState,
} from './cinquillo'
import { chooseCinquilloPlay, nextCinquilloBotAction } from './cinquilloBot'
import { CLASSIC_CINQUILLO } from './variants'

const card = (id: string): CinquilloCard => {
  const [suit, rank] = id.split('-')
  return { id, suit: suit as CinquilloCard['suit'], rank: Number(rank) }
}
const cards = (spec: string) => spec ? spec.split(' ').map(card) : []

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: CinquilloResult): CinquilloState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const three: CinquilloSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bea', name: 'Bea' }, { id: 'cris', name: 'Cris' }]
const tableWith = (spec: string) => cards(spec).reduce(placeCard, emptyTable())

/** Partida de 3 con manos y mesa fijadas. */
function fixed(hands: { ana: string; bea: string; cris: string }, table: string, active = 'ana'): CinquilloState {
  const state = unwrap(startCinquillo(three, seeded()))
  return { ...state, hands: { ana: cards(hands.ana), bea: cards(hands.bea), cris: cards(hands.cris) }, table: tableWith(table), activePlayerId: active }
}

describe('dealing', () => {
  it('deals the whole deck and lets the holder of the 5 of coins start', () => {
    for (const players of [3, 4, 5, 6]) {
      const seats = Array.from({ length: players }, (_, index) => ({ id: `p${index}`, name: `P${index}` }))
      const state = unwrap(startCinquillo(seats, seeded(players)))
      const sizes = Object.values(state.hands).map((hand) => hand.length)
      expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(40)
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1)
      expect(state.hands[state.activePlayerId].some((item) => item.id === 'oros-5')).toBe(true)
    }
    expect(startCinquillo(three.slice(0, 2), seeded())).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('placing cards', () => {
  it('opens with the 5 of coins, then fives open suits and lines grow one by one', () => {
    expect(canPlace(emptyTable(), card('copas-5'))).toBe(false)
    expect(canPlace(emptyTable(), card('oros-5'))).toBe(true)
    const table = tableWith('oros-5 oros-6 oros-4')
    expect(canPlace(table, card('copas-5'))).toBe(true)
    expect(canPlace(table, card('oros-7'))).toBe(true)
    expect(canPlace(table, card('oros-3'))).toBe(true)
    expect(canPlace(table, card('oros-2'))).toBe(false)
    expect(canPlace(table, card('copas-6'))).toBe(false)
    // Después del 7 va la sota.
    expect(canPlace(tableWith('oros-5 oros-6 oros-7'), card('oros-10'))).toBe(true)
    expect(lineCards(table, 'oros').map((item) => item.id)).toEqual(['oros-4', 'oros-5', 'oros-6'])
  })

  it('forces a play when possible and passes otherwise', () => {
    const state = fixed({ ana: 'oros-7 copas-1', bea: 'bastos-1', cris: 'espadas-1' }, 'oros-5 oros-6')
    expect(applyCinquilloAction(state, 'ana', { type: 'pass' })).toEqual({ ok: false, error: 'must-play' })
    expect(applyCinquilloAction(state, 'ana', { type: 'play', cardId: 'copas-1' })).toEqual({ ok: false, error: 'cannot-play-card' })
    const played = unwrap(applyCinquilloAction(state, 'ana', { type: 'play', cardId: 'oros-7' }))
    expect(played.activePlayerId).toBe('bea')
    const passed = unwrap(applyCinquilloAction(played, 'bea', { type: 'pass' }))
    expect(passed.activePlayerId).toBe('cris')
    expect(passed.lastMove).toEqual({ playerId: 'bea', card: null })
  })

  it('ends the hand when someone runs out and scores the cards left', () => {
    const state = fixed({ ana: 'oros-7', bea: 'bastos-1 bastos-2', cris: 'espadas-1' }, 'oros-5 oros-6')
    const ended = unwrap(applyCinquilloAction(state, 'ana', { type: 'play', cardId: 'oros-7' }))
    expect(ended.phase).toBe('hand-ended')
    expect(ended.lastHand).toEqual({ winnerId: 'ana', cardsLeft: { ana: 0, bea: 2, cris: 1 } })
    expect(ended.scores).toEqual({ ana: 0, bea: 2, cris: 1 })
    const next = unwrap(applyCinquilloAction(ended, 'bea', { type: 'next-hand' }))
    expect(next.hand).toBe(2)
    expect(next.table).toEqual(emptyTable())
  })

  it('finishes the match when someone reaches the target and one player has fewest points', () => {
    expect(cinquilloMatchWinner({ a: 25, b: 3, c: 10 }, 25)).toBe('b')
    expect(cinquilloMatchWinner({ a: 25, b: 3, c: 3 }, 25)).toBeNull()
    expect(cinquilloMatchWinner({ a: 24, b: 3, c: 10 }, 25)).toBeNull()
  })
})

describe('rooms', () => {
  it('hides the hands and hands a removed seat to the machine', () => {
    const state = unwrap(startCinquillo(three, seeded()))
    const view = cinquilloPublicView(state) as Record<string, unknown>
    expect(view.hands).toBeUndefined()
    expect(Object.values(view.handCounts as Record<string, number>).reduce((sum, count) => sum + count, 0)).toBe(40)
    expect(unwrap(cinquilloSeatToBot(state, 'bea')).seats[1].bot).toBe(true)
  })
})

describe('bot', () => {
  it('plays the card that brings its own cards closer, and passes when stuck', () => {
    const state = fixed({ ana: 'oros-7 oros-10 copas-5 bastos-3', bea: 'espadas-1', cris: 'espadas-2' }, 'oros-5 oros-6')
    expect(chooseCinquilloPlay(state, 'ana')).toMatchObject({ reason: 'unlock', card: { id: 'oros-7' } })
    const stuck = fixed({ ana: 'bastos-3', bea: 'espadas-1', cris: 'espadas-2' }, 'oros-5')
    expect(chooseCinquilloPlay(stuck, 'ana')).toMatchObject({ reason: 'pass' })
  })

  it('plays whole matches to the end', () => {
    for (let seed = 1; seed <= 8; seed += 1) {
      const random = seeded(seed)
      const seats = Array.from({ length: 3 + (seed % 4) }, (_, index) => ({ id: `p${index}`, name: `P${index}`, bot: true as const }))
      let state = unwrap(startCinquillo(seats, random, { ...CLASSIC_CINQUILLO, target: 15 }))
      for (let step = 0; step < 5000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') {
          state = unwrap(applyCinquilloAction(state, seats[0].id, { type: 'next-hand' }, random))
          continue
        }
        const move = nextCinquilloBotAction(state, [], random)!
        state = unwrap(applyCinquilloAction(state, move.botId, move.action, random))
      }
      expect(state.phase).toBe('finished')
      expect(state.winner).not.toBeNull()
    }
  })
})
