import { describe, expect, it } from 'vitest'
import {
  applyBriscaAction,
  briscaSeatToBot,
  briscaPoints,
  briscaPublicView,
  canSwapSeven,
  createBriscaDeck,
  handWinner,
  legalBriscaCards,
  sidePoints,
  startBrisca,
  winningPlay,
  BRISCA_TOTAL_POINTS,
  type BriscaCard,
  type BriscaResult,
  type BriscaSeat,
  type BriscaState,
} from './brisca'
import { chooseBriscaPlay, nextBriscaBotAction } from './briscaBot'
import { CLASSIC_BRISCA } from './variants'

const card = (id: string): BriscaCard => {
  const [suit, rank] = id.split('-')
  return { id, suit: suit as BriscaCard['suit'], rank: Number(rank) }
}
const cards = (spec: string) => spec.split(' ').map(card)

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: BriscaResult): BriscaState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const two: BriscaSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bea', name: 'Bea' }]
const four: BriscaSeat[] = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]

/** Partida de 2 con manos, mazo y turno fijados. */
function table(hands: Record<string, string>, deck: string, extra: Partial<BriscaState> = {}): BriscaState {
  const state = unwrap(startBrisca(two, seeded()))
  const deckCards = deck ? cards(deck) : []
  return {
    ...state,
    hands: Object.fromEntries(Object.entries(hands).map(([id, spec]) => [id, spec ? cards(spec) : []])),
    deck: deckCards,
    trumpSuit: deckCards.length ? deckCards[deckCards.length - 1].suit as BriscaState['trumpSuit'] : state.trumpSuit,
    activePlayerId: 'ana',
    trick: [],
    ...extra,
  }
}

/** Juega la partida entera con la máquina por todos. */
function playOut(state: BriscaState, random = seeded(3)): BriscaState {
  let current = state
  for (let step = 0; step < 500 && current.phase !== 'finished'; step += 1) {
    if (current.phase === 'hand-ended') {
      current = unwrap(applyBriscaAction(current, current.seats[0].id, { type: 'next-hand' }, random))
      continue
    }
    const choice = chooseBriscaPlay(current, current.activePlayerId, 'normal', random)!
    current = unwrap(applyBriscaAction(current, current.activePlayerId, choice.action, random))
  }
  return current
}

describe('brisca deck and points', () => {
  it('has 40 cards worth 120 points, and 39 with three players', () => {
    expect(createBriscaDeck(2)).toHaveLength(40)
    expect(createBriscaDeck(3)).toHaveLength(39)
    expect(createBriscaDeck(2).reduce((sum, item) => sum + briscaPoints(item), 0)).toBe(BRISCA_TOTAL_POINTS)
    expect(createBriscaDeck(3).reduce((sum, item) => sum + briscaPoints(item), 0)).toBe(BRISCA_TOTAL_POINTS)
  })

  it('ranks the ace and the three above the king', () => {
    expect(winningPlay([{ playerId: 'a', card: card('oros-12') }, { playerId: 'b', card: card('oros-3') }], 'copas')?.playerId).toBe('b')
    expect(winningPlay([{ playerId: 'a', card: card('oros-3') }, { playerId: 'b', card: card('oros-1') }], 'copas')?.playerId).toBe('b')
  })

  it('lets trumps win and other suits lose to the led suit', () => {
    const trick = [{ playerId: 'a', card: card('oros-1') }, { playerId: 'b', card: card('copas-2') }, { playerId: 'c', card: card('bastos-1') }]
    expect(winningPlay(trick, 'copas')?.playerId).toBe('b')
    expect(winningPlay(trick, 'espadas')?.playerId).toBe('a')
  })
})

describe('startBrisca', () => {
  it('deals 3 cards each and leaves the trump card at the bottom', () => {
    const state = unwrap(startBrisca(two, seeded()))
    expect(Object.values(state.hands).map((hand) => hand.length)).toEqual([3, 3])
    expect(state.deck).toHaveLength(34)
    expect(state.trumpSuit).toBe(state.deck[state.deck.length - 1].suit)
  })

  it('plays in pairs with four players and deals six with its variant', () => {
    const state = unwrap(startBrisca(four, seeded(), { ...CLASSIC_BRISCA, sixCards: true }))
    expect(state.sides).toEqual([['a', 'c'], ['b', 'd']])
    expect(Object.values(state.hands).every((hand) => hand.length === 6)).toBe(true)
  })

  it('rejects one player or five', () => {
    expect(startBrisca(two.slice(0, 1), seeded())).toEqual({ ok: false, error: 'player-count' })
    expect(startBrisca([...four, { id: 'e', name: 'E' }], seeded())).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('playing tricks', () => {
  it('gives the trick to the winner, who draws first and leads', () => {
    let state = table({ ana: 'oros-12 copas-4 bastos-5', bea: 'oros-1 espadas-6 bastos-4' }, 'espadas-2 espadas-3 copas-7')
    state = unwrap(applyBriscaAction(state, 'ana', { type: 'play', cardId: 'oros-12' }))
    expect(state.activePlayerId).toBe('bea')
    state = unwrap(applyBriscaAction(state, 'bea', { type: 'play', cardId: 'oros-1' }))
    expect(state.lastTrick?.winnerId).toBe('bea')
    expect(state.activePlayerId).toBe('bea')
    expect(state.hands.bea.map((item) => item.id)).toContain('espadas-2')
    expect(state.hands.ana.map((item) => item.id)).toContain('espadas-3')
    expect(sidePoints(state)).toEqual([0, 15])
  })

  it('rejects playing out of turn or a card not in hand', () => {
    const state = table({ ana: 'oros-12', bea: 'oros-1' }, 'copas-7')
    expect(applyBriscaAction(state, 'bea', { type: 'play', cardId: 'oros-1' })).toEqual({ ok: false, error: 'not-your-turn' })
    expect(applyBriscaAction(state, 'ana', { type: 'play', cardId: 'oros-1' })).toEqual({ ok: false, error: 'card-not-in-hand' })
  })

  it('does not force following suit while there is deck', () => {
    const state = table({ ana: 'oros-12 bastos-4', bea: 'oros-1 copas-2 espadas-5' }, 'espadas-2 copas-7', {
      trick: [{ playerId: 'ana', card: card('oros-4') }],
      activePlayerId: 'bea',
    })
    expect(legalBriscaCards(state, 'bea')).toHaveLength(3)
  })
})

describe('arrastre', () => {
  const arrastre = { ...CLASSIC_BRISCA, arrastre: true }

  it('forces following suit and winning once the deck is gone', () => {
    const state = table({ ana: 'bastos-4', bea: 'oros-12 oros-2 copas-2' }, '', {
      trumpSuit: 'copas', variants: arrastre, trick: [{ playerId: 'ana', card: card('oros-11') }], activePlayerId: 'bea',
    })
    expect(legalBriscaCards(state, 'bea').map((item) => item.id)).toEqual(['oros-12'])
    expect(applyBriscaAction(state, 'bea', { type: 'play', cardId: 'copas-2' })).toEqual({ ok: false, error: 'must-follow' })
  })

  it('forces trumping without the suit', () => {
    const state = table({ ana: 'bastos-4', bea: 'espadas-12 copas-2' }, '', {
      trumpSuit: 'copas', variants: arrastre, trick: [{ playerId: 'ana', card: card('oros-11') }], activePlayerId: 'bea',
    })
    expect(legalBriscaCards(state, 'bea').map((item) => item.id)).toEqual(['copas-2'])
  })
})

describe('seven swap', () => {
  it('swaps the trump seven for the trump card while there is deck', () => {
    const state = table({ ana: 'copas-7 oros-4 bastos-5', bea: 'oros-1 espadas-6 bastos-4' }, 'espadas-2 copas-1')
    expect(canSwapSeven(state, 'ana')).toBe(true)
    const swapped = unwrap(applyBriscaAction(state, 'ana', { type: 'swap-seven' }))
    expect(swapped.hands.ana.map((item) => item.id)).toContain('copas-1')
    expect(swapped.deck[swapped.deck.length - 1].id).toBe('copas-7')
    expect(canSwapSeven({ ...state, variants: { ...CLASSIC_BRISCA, sevenSwap: false } }, 'ana')).toBe(false)
    expect(canSwapSeven({ ...state, deck: cards('copas-1') }, 'ana')).toBe(false)
  })
})

describe('hands and match', () => {
  it('gives the hand to whoever has more points and a draw to nobody', () => {
    expect(handWinner([70, 50])).toBe(0)
    expect(handWinner([60, 60])).toBeNull()
    expect(handWinner([50, 40, 30])).toBe(0)
  })

  it('plays a whole match with every card counted', () => {
    for (const seats of [two, two.concat({ id: 'cris', name: 'Cris' }), four]) {
      const start = unwrap(startBrisca(seats, seeded(11)))
      const finished = playOut(start)
      expect(finished.phase).toBe('finished')
      expect(finished.winner).not.toBeNull()
      expect(finished.handsWon[finished.winner!]).toBe(2)
      expect(finished.lastHand!.points.reduce((sum, value) => sum + value, 0)).toBe(BRISCA_TOTAL_POINTS)
    }
  })

  it('deals a new hand with the next starter', () => {
    const state = table({ ana: 'oros-1', bea: 'oros-2' }, '')
    const ended = unwrap(applyBriscaAction(unwrap(applyBriscaAction(state, 'ana', { type: 'play', cardId: 'oros-1' })), 'bea', { type: 'play', cardId: 'oros-2' }))
    expect(ended.phase).toBe('hand-ended')
    expect(applyBriscaAction(state, 'ana', { type: 'next-hand' })).toEqual({ ok: false, error: 'hand-not-ended' })
    const next = unwrap(applyBriscaAction(ended, 'bea', { type: 'next-hand' }, seeded()))
    expect(next.hand).toBe(2)
    expect(next.starterId).not.toBe(ended.starterId)
    expect(next.hands[next.starterId]).toHaveLength(3)
  })
})

describe('public view', () => {
  it('hides the deck and hands but shows the trump card', () => {
    const state = unwrap(startBrisca(two, seeded()))
    const view = briscaPublicView(state) as unknown as Record<string, unknown>
    expect(view.deck).toBeUndefined()
    expect(view.hands).toBeUndefined()
    expect(view.deckCount).toBe(34)
    expect(view.trumpCard).toEqual(state.deck[33])
  })
})

describe('brisca bot', () => {
  it('swaps the seven first', () => {
    const state = table({ ana: 'copas-7 oros-4 bastos-5', bea: 'oros-1' }, 'espadas-2 copas-1')
    expect(chooseBriscaPlay(state, 'ana')?.reason).toBe('swap-seven')
  })

  it('does not swap the seven for a worse trump card', () => {
    const state = table({ ana: 'copas-7 oros-4 bastos-5', bea: 'oros-1' }, 'espadas-2 copas-4')
    expect(canSwapSeven(state, 'ana')).toBe(true)
    expect(chooseBriscaPlay(state, 'ana')?.reason).not.toBe('swap-seven')
  })

  it('leads its cheapest card and wins cheaply in suit', () => {
    const lead = table({ ana: 'oros-1 bastos-4 copas-2', bea: 'oros-5' }, 'espadas-2 copas-6')
    expect(chooseBriscaPlay(lead, 'ana')).toMatchObject({ reason: 'lead-low', card: { id: 'bastos-4' } })
    const follow = table({ ana: 'oros-1 oros-12 bastos-4', bea: 'oros-5' }, 'espadas-2 copas-6', { trick: [{ playerId: 'bea', card: card('oros-11') }] })
    expect(chooseBriscaPlay(follow, 'ana')).toMatchObject({ reason: 'win-cheap', card: { id: 'oros-12' } })
  })

  it('trumps a valuable trick and lets a worthless one go', () => {
    const rich = table({ ana: 'copas-4 bastos-5 espadas-6', bea: 'oros-5' }, 'espadas-2 copas-6', { trick: [{ playerId: 'bea', card: card('oros-1') }] })
    expect(chooseBriscaPlay(rich, 'ana')).toMatchObject({ reason: 'win-trump', card: { id: 'copas-4' } })
    const poor = table({ ana: 'copas-4 bastos-5 espadas-6', bea: 'oros-5' }, 'espadas-2 copas-6', { trick: [{ playerId: 'bea', card: card('oros-4') }] })
    expect(chooseBriscaPlay(poor, 'ana')).toMatchObject({ reason: 'dump-low' })
  })

  it('only moves bots and absent players', () => {
    const state = table({ ana: 'oros-1', bea: 'oros-2' }, 'copas-7')
    expect(nextBriscaBotAction(state)).toBeNull()
    expect(nextBriscaBotAction(state, ['ana'])?.botId).toBe('ana')
    const bots = { ...state, seats: state.seats.map((seat) => ({ ...seat, bot: true as const })) }
    expect(nextBriscaBotAction(bots)?.botId).toBe('ana')
  })
})

describe('expelling', () => {
  it('hands the seat to the machine', () => {
    const state = table({ ana: 'oros-1', bea: 'oros-2' }, 'copas-7')
    const expelled = unwrap(briscaSeatToBot(state, 'ana'))
    expect(expelled.seats.find((seat) => seat.id === 'ana')?.bot).toBe(true)
    expect(nextBriscaBotAction(expelled)?.botId).toBe('ana')
    expect(briscaSeatToBot(state, 'nadie')).toEqual({ ok: false, error: 'unknown-player' })
  })
})
