import { describe, expect, it } from 'vitest'
import {
  applySieteAction,
  bustChance,
  formatHalves,
  handTotal,
  outcomeFor,
  sietePublicView,
  sieteSeatToBot,
  sieteWinners,
  startSiete,
  type SieteCard,
  type SieteResult,
  type SieteSeat,
  type SieteState,
} from './sieteYMedio'
import { chooseSietePlay, nextSieteBotAction } from './sieteYMedioBot'
import { CLASSIC_SIETE_Y_MEDIO } from './variants'

const card = (id: string): SieteCard => {
  const [suit, rank] = id.split('-')
  return { id, suit: suit as SieteCard['suit'], rank: Number(rank) }
}
const cards = (spec: string) => spec ? spec.split(' ').map(card) : []

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: SieteResult): SieteState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const two: SieteSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bea', name: 'Bea' }]

/** Mano con cartas, banca y mazo fijados. */
function fixed(hands: { ana: string; bea: string }, bank: string, deck: string): SieteState {
  const state = unwrap(startSiete(two, seeded()))
  return { ...state, hands: { ana: cards(hands.ana), bea: cards(hands.bea) }, bank: cards(bank), deck: cards(deck), activePlayerId: 'ana', done: [] }
}

describe('values', () => {
  it('counts figures as a half and writes halves', () => {
    expect(handTotal(cards('oros-7 copas-12'))).toBe(15)
    expect(handTotal(cards('oros-4 copas-11'))).toBe(9)
    expect(formatHalves(15, 'y medio')).toBe('7 y medio')
    expect(formatHalves(1, 'y medio')).toBe('½')
    expect(formatHalves(10, 'y medio')).toBe('5')
  })

  it('gives ties to the bank and 2 points for seven and a half', () => {
    expect(outcomeFor(cards('oros-7 copas-12'), 13)).toBe('seven-and-half')
    expect(outcomeFor(cards('oros-6'), 12)).toBe('lost')
    expect(outcomeFor(cards('oros-6 copas-10'), 12)).toBe('won')
    expect(outcomeFor(cards('oros-6'), 16)).toBe('won')
    expect(outcomeFor(cards('oros-7 copas-1'), 16)).toBe('lost')
  })
})

describe('playing', () => {
  it('deals one card each and one to the bank', () => {
    const state = unwrap(startSiete(two, seeded()))
    expect(Object.values(state.hands).map((hand) => hand.length)).toEqual([1, 1])
    expect(state.bank).toHaveLength(1)
    expect(state.deck).toHaveLength(37)
    expect(startSiete([], seeded())).toEqual({ ok: false, error: 'player-count' })
  })

  it('hits and stands in turn, then the bank draws below six and a half', () => {
    const state = fixed({ ana: 'oros-5', bea: 'copas-4' }, 'bastos-3', 'espadas-12 oros-2 bastos-2 copas-1 espadas-7')
    expect(applySieteAction(state, 'bea', { type: 'hit' })).toEqual({ ok: false, error: 'not-your-turn' })
    const hit = unwrap(applySieteAction(state, 'ana', { type: 'hit' }))
    expect(handTotal(hit.hands.ana)).toBe(11)
    const stood = unwrap(applySieteAction(hit, 'ana', { type: 'stand' }))
    expect(stood.activePlayerId).toBe('bea')
    const beaHit = unwrap(applySieteAction(stood, 'bea', { type: 'hit' }))
    const ended = unwrap(applySieteAction(beaHit, 'bea', { type: 'stand' }))
    // Banca: 3 + 2 + 1 = 6, pide el 7 y se pasa.
    expect(ended.phase).toBe('hand-ended')
    expect(ended.lastHand).toEqual({ bank: 26, outcomes: { ana: 'won', bea: 'won' } })
    expect(ended.scores).toEqual({ ana: 1, bea: 1 })
  })

  it('ends the turn on a bust or on seven and a half', () => {
    const state = fixed({ ana: 'oros-7', bea: 'copas-4' }, 'bastos-6', 'espadas-12 oros-5')
    const exact = unwrap(applySieteAction(state, 'ana', { type: 'hit' }))
    expect(exact.activePlayerId).toBe('bea')
    const bust = unwrap(applySieteAction({ ...state, deck: cards('oros-5') }, 'ana', { type: 'hit' }))
    expect(bust.activePlayerId).toBe('bea')
    expect(sietePublicView(bust).shown.ana).toHaveLength(2)
  })

  it('finishes after the agreed hands, with shared wins on ties', () => {
    const state = { ...fixed({ ana: 'oros-7', bea: 'copas-4' }, 'bastos-7', ''), hand: 10, scores: { ana: 4, bea: 4 } }
    const afterAna = unwrap(applySieteAction(state, 'ana', { type: 'stand' }))
    const ended = unwrap(applySieteAction(afterAna, 'bea', { type: 'stand' }))
    expect(ended.phase).toBe('finished')
    expect(ended.winners).toEqual(['ana', 'bea'])
    expect(sieteWinners({ a: 3, b: 5 })).toEqual(['b'])
  })
})

describe('rooms and hints', () => {
  it('hides the first card and the deck', () => {
    const state = fixed({ ana: 'oros-3 copas-2', bea: 'copas-4' }, 'bastos-6', 'espadas-1')
    const view = sietePublicView(state) as ReturnType<typeof sietePublicView> & Record<string, unknown>
    expect(view.deck).toBeUndefined()
    expect(view.shown.ana.map((item) => item.id)).toEqual(['copas-2'])
    expect(view.hidden).toEqual({ ana: 1, bea: 1 })
    expect(unwrap(sieteSeatToBot(state, 'bea')).seats[1].bot).toBe(true)
  })

  it('estimates the chance of going bust from what one can see', () => {
    const view = sietePublicView(fixed({ ana: 'oros-7', bea: 'copas-4' }, 'bastos-6', ''))
    // Con 7, solo no se pasa con una figura: se ven el 7 propio y el 6 de la banca, y de las 38 que quedan, 26 pasan.
    expect(bustChance(view, cards('oros-7'))).toBeCloseTo(26 / 38)
  })
})

describe('bot', () => {
  it('hits up to five and stands from five and a half', () => {
    expect(chooseSietePlay(fixed({ ana: 'oros-5', bea: 'copas-4' }, 'bastos-6', 'espadas-1'), 'ana')?.action.type).toBe('hit')
    expect(chooseSietePlay(fixed({ ana: 'oros-5 copas-10', bea: 'copas-4' }, 'bastos-6', 'espadas-1'), 'ana')?.action.type).toBe('stand')
  })

  it('plays whole matches to the end', () => {
    for (let seed = 1; seed <= 6; seed += 1) {
      const random = seeded(seed)
      const seats = Array.from({ length: seed }, (_, index) => ({ id: `p${index}`, name: `P${index}`, bot: true as const }))
      let state = unwrap(startSiete(seats, random, { ...CLASSIC_SIETE_Y_MEDIO, hands: 5 }))
      for (let step = 0; step < 500 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') {
          state = unwrap(applySieteAction(state, seats[0].id, { type: 'next-hand' }, random))
          continue
        }
        const move = nextSieteBotAction(state, [], random)!
        state = unwrap(applySieteAction(state, move.botId, move.action, random))
      }
      expect(state.phase).toBe('finished')
      expect(state.hand).toBe(5)
      expect(state.winners.length).toBeGreaterThan(0)
    }
  })
})
