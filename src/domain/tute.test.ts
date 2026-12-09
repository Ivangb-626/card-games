import { describe, expect, it } from 'vitest'
import {
  applyTuteAction,
  canSingTute,
  legalTuteCards,
  singableSuits,
  startTute,
  tutePublicView,
  tuteSeatToBot,
  tuteSidePoints,
  LAST_TRICK_BONUS,
  type TuteCard,
  type TuteResult,
  type TuteSeat,
  type TuteState,
} from './tute'
import { chooseTutePlay, nextTuteBotAction } from './tuteBot'
import { CLASSIC_TUTE } from './variants'

const card = (id: string): TuteCard => {
  const [suit, rank] = id.split('-')
  return { id, suit: suit as TuteCard['suit'], rank: Number(rank) }
}
const cards = (spec: string) => spec ? spec.split(' ').map(card) : []

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: TuteResult): TuteState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const two: TuteSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bea', name: 'Bea' }]
const four: TuteSeat[] = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]

/** Partida de 2 con manos, mazo y turno fijados; el triunfo es la última carta del mazo (o copas sin mazo). */
function fixed(hands: { ana: string; bea: string }, deck: string, active = 'ana'): TuteState {
  const state = unwrap(startTute(two, seeded()))
  const deckCards = cards(deck)
  const trumpCard = deckCards[deckCards.length - 1] ?? card('copas-4')
  return {
    ...state,
    hands: { ana: cards(hands.ana), bea: cards(hands.bea) },
    deck: deckCards,
    trumpCard,
    trumpSuit: trumpCard.suit as TuteState['trumpSuit'],
    won: { ana: [], bea: [] },
    trick: [],
    songs: [],
    canSing: null,
    activePlayerId: active,
  }
}

describe('dealing', () => {
  it('deals 8 cards with 2 or 3 players and the whole deck with 4', () => {
    const duel = unwrap(startTute(two, seeded()))
    expect(Object.values(duel.hands).every((hand) => hand.length === 8)).toBe(true)
    expect(duel.deck).toHaveLength(24)
    expect(duel.trumpCard).toEqual(duel.deck[duel.deck.length - 1])
    const trio = unwrap(startTute([...two, { id: 'cris', name: 'Cris' }], seeded()))
    expect(trio.deck).toHaveLength(15)
    const pairs = unwrap(startTute(four, seeded()))
    expect(pairs.deck).toHaveLength(0)
    expect(Object.values(pairs.hands).every((hand) => hand.length === 10)).toBe(true)
    // Sin mazo, el triunfo es la última carta de quien reparte.
    expect(pairs.hands[pairs.dealerId]).toContainEqual(pairs.trumpCard)
    expect(pairs.sides).toEqual([['a', 'c'], ['b', 'd']])
  })

  it('rejects the wrong number of players', () => {
    expect(startTute(two.slice(0, 1), seeded())).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('playing', () => {
  it('plays freely while there is deck and must follow and win without it', () => {
    const withDeck = { ...fixed({ ana: 'oros-2', bea: 'bastos-1 oros-5 copas-2' }, 'espadas-4 copas-6', 'bea'), trick: [{ playerId: 'ana', card: card('oros-4') }] }
    expect(legalTuteCards(withDeck, 'bea')).toHaveLength(3)
    const noDeck = { ...withDeck, deck: [] }
    expect(legalTuteCards(noDeck, 'bea').map((item) => item.id)).toEqual(['oros-5'])
    expect(applyTuteAction(noDeck, 'bea', { type: 'play', cardId: 'bastos-1' })).toEqual({ ok: false, error: 'must-follow' })
  })

  it('lets the trick winner sing 20 or 40 once, before leading', () => {
    const state = fixed({ ana: 'oros-1 copas-12 copas-11 bastos-12 bastos-11', bea: 'oros-4 espadas-2' }, 'espadas-5 espadas-6 copas-6')
    expect(singableSuits(state.hands.ana, 'ana', state)).toEqual([])
    const led = unwrap(applyTuteAction(state, 'ana', { type: 'play', cardId: 'oros-1' }))
    const won = unwrap(applyTuteAction(led, 'bea', { type: 'play', cardId: 'oros-4' }))
    expect(won.activePlayerId).toBe('ana')
    expect(singableSuits(won.hands.ana, 'ana', won)).toEqual(['copas', 'bastos'])
    const sung = unwrap(applyTuteAction(won, 'ana', { type: 'sing', suit: 'copas' }))
    expect(sung.songs).toEqual([{ playerId: 'ana', suit: 'copas', points: 40 }])
    expect(applyTuteAction(sung, 'ana', { type: 'sing', suit: 'bastos' })).toEqual({ ok: false, error: 'cannot-sing' })
    expect(applyTuteAction(state, 'bea', { type: 'sing', suit: 'copas' })).toEqual({ ok: false, error: 'not-your-turn' })
  })

  it('ends the hand when someone sings tute', () => {
    const state = { ...fixed({ ana: 'oros-12 copas-12 espadas-12 bastos-12', bea: 'oros-4' }, 'espadas-5 copas-6'), canSing: 'ana' }
    expect(canSingTute(state.hands.ana, 'ana', state)).toBe(true)
    const ended = unwrap(applyTuteAction(state, 'ana', { type: 'tute' }))
    expect(ended.phase).toBe('hand-ended')
    expect(ended.lastHand).toMatchObject({ winner: 0, tuteBy: 'ana' })
    expect(ended.handsWon).toEqual([1, 0])
  })

  it('swaps the trump seven while there is deck', () => {
    const state = fixed({ ana: 'copas-7 oros-2', bea: 'oros-4' }, 'espadas-5 copas-1')
    const swapped = unwrap(applyTuteAction(state, 'ana', { type: 'swap-seven' }))
    expect(swapped.trumpCard.id).toBe('copas-7')
    expect(swapped.hands.ana.map((item) => item.id)).toEqual(['copas-1', 'oros-2'])
  })

  it('adds 10 for the last trick and counts songs', () => {
    const points = tuteSidePoints({ sides: [['ana'], ['bea']], won: { ana: cards('oros-1 oros-3'), bea: cards('copas-12') }, songs: [{ playerId: 'bea', suit: 'oros', points: 20 }] }, 'bea')
    expect(points).toEqual([21, 4 + 20 + LAST_TRICK_BONUS])
  })
})

describe('rooms', () => {
  it('hides the deck and the hands, and hands a removed seat to the machine', () => {
    const state = unwrap(startTute(two, seeded()))
    const view = tutePublicView(state) as Record<string, unknown>
    expect(view.deck).toBeUndefined()
    expect(view.hands).toBeUndefined()
    expect(view.handCounts).toEqual({ ana: 8, bea: 8 })
    expect(unwrap(tuteSeatToBot(state, 'bea')).seats[1].bot).toBe(true)
  })
})

describe('bot', () => {
  it('sings tute first, then the 40', () => {
    const tute = { ...fixed({ ana: 'oros-11 copas-11 espadas-11 bastos-11 copas-12', bea: 'oros-4' }, 'espadas-5 copas-6'), canSing: 'ana' }
    expect(chooseTutePlay(tute, 'ana')?.reason).toBe('tute')
    const forty = { ...fixed({ ana: 'oros-11 oros-12 copas-11 copas-12', bea: 'oros-4' }, 'espadas-5 copas-6'), canSing: 'ana' }
    expect(chooseTutePlay(forty, 'ana')).toMatchObject({ reason: 'sing', suit: 'copas', points: 40 })
  })

  it('plays whole matches to the end', () => {
    for (let seed = 1; seed <= 9; seed += 1) {
      const random = seeded(seed)
      const seats: TuteSeat[] = (seed % 3 === 0 ? four : seed % 2 ? two : [...two, { id: 'cris', name: 'Cris' }]).map((seat) => ({ ...seat, bot: true }))
      let state = unwrap(startTute(seats, random, { ...CLASSIC_TUTE, bestOf: 3 }))
      for (let step = 0; step < 3000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') {
          state = unwrap(applyTuteAction(state, seats[0].id, { type: 'next-hand' }, random))
          continue
        }
        const move = nextTuteBotAction(state, [], random)!
        state = unwrap(applyTuteAction(state, move.botId, move.action, random))
      }
      expect(state.phase).toBe('finished')
      expect(Math.max(...state.handsWon)).toBe(2)
    }
  })
})
