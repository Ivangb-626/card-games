import { describe, expect, it } from 'vitest'
import {
  applyEscobaAction,
  captureOptions,
  createEscobaDeck,
  dealEscobas,
  escobaHandPoints,
  escobaMatchWinner,
  escobaPublicView,
  escobaSeatToBot,
  escobaTallies,
  escobaValue,
  startEscoba,
  type EscobaCard,
  type EscobaResult,
  type EscobaSeat,
  type EscobaState,
} from './escoba'
import { chooseEscobaPlay, nextEscobaBotAction } from './escobaBot'
import { CLASSIC_ESCOBA } from './variants'

const card = (id: string): EscobaCard => {
  const [suit, rank] = id.split('-')
  return { id, suit: suit as EscobaCard['suit'], rank: Number(rank) }
}
const cards = (spec: string) => spec ? spec.split(' ').map(card) : []
const ids = (list: EscobaCard[]) => list.map((item) => item.id)

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: EscobaResult): EscobaState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const two: EscobaSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bea', name: 'Bea' }]
const four: EscobaSeat[] = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]

/** Partida de 2 con manos, mesa, mazo y turno fijados. */
function fixed(hands: { ana: string; bea: string }, table: string, deck = '', active = 'ana'): EscobaState {
  const state = unwrap(startEscoba(two, seeded()))
  return {
    ...state,
    hands: { ana: cards(hands.ana), bea: cards(hands.bea) },
    table: cards(table),
    deck: cards(deck),
    captured: { ana: [], bea: [] },
    escobas: { ana: 0, bea: 0 },
    lastCapturerId: null,
    lastMove: null,
    activePlayerId: active,
  }
}

describe('cards', () => {
  it('uses the 40-card Spanish deck with face cards worth 8, 9 and 10', () => {
    const deck = createEscobaDeck()
    expect(deck).toHaveLength(40)
    expect(new Set(ids(deck)).size).toBe(40)
    expect(cards('oros-1 copas-7 espadas-10 bastos-11 oros-12').map(escobaValue)).toEqual([1, 7, 8, 9, 10])
  })

  it('finds every group that adds up to 15 with the played card', () => {
    const options = captureOptions(cards('oros-5 copas-3 espadas-10 bastos-2'), card('copas-7'))
    expect(options.map(ids)).toEqual([['oros-5', 'copas-3'], ['espadas-10']])
    expect(captureOptions(cards('oros-5'), card('copas-12'))).toEqual([[card('oros-5')]])
    expect(captureOptions(cards('oros-1'), card('copas-12'))).toEqual([])
  })

  it('gives the dealer an escoba when the table adds up to 15, or two with 30 in two groups', () => {
    expect(dealEscobas(cards('oros-1 copas-2 espadas-5 bastos-7'))).toBe(1)
    expect(dealEscobas(cards('oros-12 copas-5 espadas-12 bastos-3'))).toBe(0)
    expect(dealEscobas(cards('oros-12 copas-5 espadas-11 bastos-6'))).toBe(2)
    expect(dealEscobas(cards('oros-12 copas-12 espadas-11 bastos-1'))).toBe(0)
  })
})

describe('dealing', () => {
  it('deals 3 cards each and 4 to the table (unless the dealer swept them), the next player starts', () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const state = unwrap(startEscoba(four, seeded(seed)))
      expect(Object.values(state.hands).every((hand) => hand.length === 3)).toBe(true)
      const swept = state.lastMove?.card === null
      expect(state.table).toHaveLength(swept ? 0 : 4)
      expect(state.deck).toHaveLength(24)
      expect(state.sides).toEqual([['a', 'c'], ['b', 'd']])
      const dealer = four.findIndex((seat) => seat.id === state.dealerId)
      expect(state.activePlayerId).toBe(four[(dealer + 1) % 4].id)
      if (swept) expect(state.escobas[state.dealerId]).toBeGreaterThan(0)
    }
  })

  it('rejects the wrong number of players', () => {
    expect(startEscoba(two.slice(0, 1), seeded())).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('playing', () => {
  it('captures cards that add up to 15 and counts a sweep as an escoba', () => {
    const state = fixed({ ana: 'copas-7 oros-1 oros-2', bea: 'bastos-4 bastos-5 bastos-6' }, 'oros-5 copas-3')
    const after = unwrap(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'copas-7', capture: ['oros-5', 'copas-3'] }))
    expect(after.table).toEqual([])
    expect(ids(after.captured.ana)).toEqual(['copas-7', 'oros-5', 'copas-3'])
    expect(after.escobas.ana).toBe(1)
    expect(after.lastCapturerId).toBe('ana')
    expect(after.activePlayerId).toBe('bea')
  })

  it('leaves the card on the table without a capture and rejects wrong sums', () => {
    const state = fixed({ ana: 'copas-7 oros-1 oros-2', bea: 'bastos-4' }, 'oros-5 copas-3')
    expect(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'copas-7', capture: ['oros-5'] })).toEqual({ ok: false, error: 'wrong-sum' })
    expect(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'copas-7', capture: ['bastos-1'] })).toEqual({ ok: false, error: 'not-on-table' })
    expect(applyEscobaAction(state, 'bea', { type: 'play', cardId: 'bastos-4', capture: [] })).toEqual({ ok: false, error: 'not-your-turn' })
    const after = unwrap(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'oros-1', capture: [] }))
    expect(ids(after.table)).toEqual(['oros-5', 'copas-3', 'oros-1'])
    expect(after.escobas.ana).toBe(0)
  })

  it('deals 3 more cards when the hands run out, and the next player keeps playing', () => {
    const state = fixed({ ana: 'oros-1', bea: 'copas-1' }, 'oros-12', 'espadas-1 espadas-2 espadas-3 espadas-4 espadas-5 espadas-6', 'bea')
    const after = unwrap(applyEscobaAction(state, 'bea', { type: 'play', cardId: 'copas-1', capture: [] }))
    expect(after.activePlayerId).toBe('ana')
    expect(after.hands.ana).toHaveLength(1)
    const dealt = unwrap(applyEscobaAction(after, 'ana', { type: 'play', cardId: 'oros-1', capture: [] }))
    expect(dealt.hands.ana).toHaveLength(3)
    expect(dealt.hands.bea).toHaveLength(3)
    expect(dealt.deck).toHaveLength(0)
    expect(dealt.activePlayerId).toBe('bea')
    expect(dealt.phase).toBe('playing')
  })

  it('gives the leftovers to the last capturer and scores the hand at the end', () => {
    const state = { ...fixed({ ana: 'oros-4', bea: 'copas-2' }, 'oros-1 espadas-12'), captured: { ana: cards('oros-7 copas-7 oros-3'), bea: cards('bastos-7') }, lastCapturerId: 'bea', escobas: { ana: 1, bea: 0 } }
    const afterAna = unwrap(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'oros-4', capture: [] }))
    const end = unwrap(applyEscobaAction(afterAna, 'bea', { type: 'play', cardId: 'copas-2', capture: [] }))
    expect(end.phase).toBe('hand-ended')
    expect(end.table).toEqual([])
    // Bea se lleva oros-1, espadas-12, oros-4 y copas-2: 5 cartas contra 3, pero Ana tiene más oros y sietes.
    expect(end.lastHand?.tallies.map((tally) => tally.cards)).toEqual([3, 5])
    expect(end.lastHand?.points).toEqual([
      { escobas: 1, cards: 0, oros: 0, sevenOfOros: 1, sevens: 1, total: 3 },
      { escobas: 0, cards: 1, oros: 0, sevenOfOros: 0, sevens: 0, total: 1 },
    ])
    expect(end.scores).toEqual([3, 1])
    const next = unwrap(applyEscobaAction(end, 'ana', { type: 'next-hand' }))
    expect(next.hand).toBe(2)
    expect(next.dealerId).not.toBe(end.dealerId)
    expect(next.scores).toEqual([3, 1])
  })

  it('finishes the match when a side reaches the target alone', () => {
    const state = { ...fixed({ ana: 'oros-4', bea: '' }, ''), scores: [20, 18], captured: { ana: cards('oros-7'), bea: [] } }
    const end = unwrap(applyEscobaAction(state, 'ana', { type: 'play', cardId: 'oros-4', capture: [] }))
    expect(end.phase).toBe('finished')
    expect(end.winner).toBe(0)
  })
})

describe('scoring', () => {
  it('gives nothing on ties and uses the primera when chosen', () => {
    const tallies = escobaTallies({ sides: [['a'], ['b']], escobas: { a: 0, b: 2 }, captured: { a: cards('oros-7 copas-6 espadas-1 bastos-5'), b: cards('oros-1 copas-7 espadas-7 bastos-12') } })
    expect(escobaHandPoints(tallies, CLASSIC_ESCOBA).map((points) => points.total)).toEqual([1, 2 + 1])
    // Primera: A 21+18+16+15 = 70; B 16+21+21+10 = 68.
    expect(tallies.map((tally) => tally.primera)).toEqual([70, 68])
    expect(escobaHandPoints(tallies, { ...CLASSIC_ESCOBA, primera: true }).map((points) => points.sevens)).toEqual([1, 0])
  })

  it('needs a single leader at or above the target', () => {
    expect(escobaMatchWinner([21, 20], 21)).toBe(0)
    expect(escobaMatchWinner([22, 22], 21)).toBeNull()
    expect(escobaMatchWinner([14, 3], 15)).toBeNull()
  })
})

describe('rooms', () => {
  it('hides the deck and the hands in the public view', () => {
    const state = unwrap(startEscoba(two, seeded()))
    const view = escobaPublicView(state) as Record<string, unknown>
    expect(view.deck).toBeUndefined()
    expect(view.hands).toBeUndefined()
    expect(view.handCounts).toEqual({ ana: 3, bea: 3 })
  })

  it('turns a removed player into a bot', () => {
    const state = unwrap(escobaSeatToBot(unwrap(startEscoba(two, seeded())), 'bea'))
    expect(state.seats[1].bot).toBe(true)
  })
})

describe('bot', () => {
  it('prefers an escoba, then the seven of coins', () => {
    const sweep = fixed({ ana: 'copas-7 oros-2', bea: 'bastos-4' }, 'oros-5 copas-3')
    expect(chooseEscobaPlay(sweep, 'ana')).toMatchObject({ reason: 'escoba', card: { id: 'copas-7' } })
    // Con el rey se lleva el 5; con el as, el 7 de oros, el 4 y el 3.
    const seven = fixed({ ana: 'copas-1 bastos-12', bea: 'bastos-4' }, 'oros-7 espadas-4 copas-3 espadas-5')
    expect(chooseEscobaPlay(seven, 'ana')).toMatchObject({ reason: 'capture', card: { id: 'copas-1' } })
  })

  it('drops a card that leaves no easy escoba', () => {
    const state = fixed({ ana: 'oros-7 bastos-12 copas-2', bea: 'bastos-4' }, 'espadas-6')
    // 6 + 12(10) = 16: nadie suma 15 con una carta; con el 2 quedarían 8, y con el 7 de oros, 13.
    expect(chooseEscobaPlay(state, 'ana')).toMatchObject({ reason: 'drop-safe', card: { id: 'bastos-12' } })
  })

  it('plays whole games to the end', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const random = seeded(seed)
      const seats: EscobaSeat[] = (seed % 3 === 0 ? four : seed % 2 ? two : [...two, { id: 'cris', name: 'Cris' }]).map((seat) => ({ ...seat, bot: true }))
      let state = unwrap(startEscoba(seats, random))
      for (let step = 0; step < 2000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') {
          state = unwrap(applyEscobaAction(state, seats[0].id, { type: 'next-hand' }, random))
          continue
        }
        const move = nextEscobaBotAction(state, [], random)!
        state = unwrap(applyEscobaAction(state, move.botId, move.action, random))
        const inPlay = state.deck.length + state.table.length + Object.values(state.hands).flat().length + Object.values(state.captured).flat().length
        expect(inPlay).toBe(40)
      }
      expect(state.phase).toBe('finished')
      expect(Math.max(...state.scores)).toBeGreaterThanOrEqual(CLASSIC_ESCOBA.target)
    }
  })
})
