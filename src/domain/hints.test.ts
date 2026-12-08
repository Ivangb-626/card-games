import { describe, expect, it } from 'vitest'
import type { ChinchonCard } from './chinchon'
import { startDigitalGame, type DigitalChinchonState, type DigitalResult, type DigitalSeat } from './digitalChinchon'
import { startDigitalPoker } from './digitalPoker'
import { startBrisca, type BriscaState } from './brisca'
import { briscaHint, chinchonHint, pokerHint, ratscrewHint } from './hints'
import { pokerCard } from './pokerCards'
import { startRatscrew, type RatscrewState } from './ratscrew'

const cards = (spec: string): ChinchonCard[] => spec.split(' ').map((item) => {
  const [suit, rank] = item.split('-')
  return { id: item, suit: suit as ChinchonCard['suit'], rank: Number(rank) }
})

const seats: DigitalSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'bot', name: 'Bot 1', bot: true }]

function seededRandom(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: DigitalResult): DigitalChinchonState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

/** Turno de Ana con su mano y el descarte fijados, pasada la primera vuelta. */
function anaTurn(hand: string, discardTop: string, extra: Partial<DigitalChinchonState> = {}): DigitalChinchonState {
  const state = unwrap(startDigitalGame(seats, 'ana', seededRandom()))
  return { ...state, activePlayerId: 'ana', hasDrawn: false, hands: { ...state.hands, ana: cards(hand) }, discard: cards(discardTop), turnsCompleted: state.turnOrder.length, ...extra }
}

describe('chinchonHint', () => {
  it('suggests taking a discard that completes a meld', () => {
    const state = anaTurn('oros-1 oros-2 copas-5 copas-6 espadas-12 bastos-3 bastos-11', 'copas-7')
    expect(chinchonHint(state, 'ana')).toMatchObject({ type: 'draw-discard', top: { id: 'copas-7' } })
  })

  it('suggests the discard that leaves fewest loose points, or closing', () => {
    const discard = anaTurn('copas-5 copas-6 copas-7 oros-1 espadas-1 bastos-1 oros-12 espadas-6', 'bastos-4', { hasDrawn: true })
    expect(chinchonHint(discard, 'ana')).toMatchObject({ type: 'discard', card: { id: 'oros-12' }, loose: 6 })
    const close = anaTurn('copas-5 copas-6 copas-7 oros-1 espadas-1 bastos-1 oros-12 espadas-2', 'bastos-4', { hasDrawn: true })
    expect(chinchonHint(close, 'ana')).toMatchObject({ type: 'close', card: { id: 'oros-12' } })
  })

  it('waits when it is not the player’s turn', () => {
    expect(chinchonHint(anaTurn('oros-1 oros-2 oros-3 copas-5 copas-6 espadas-12 bastos-3', 'copas-7', { activePlayerId: 'bot' }), 'ana')).toEqual({ type: 'wait' })
  })
})

describe('pokerHint', () => {
  it('gives the decision and the chance of winning on the player’s turn', () => {
    const started = startDigitalPoker([{ id: 'ana', name: 'Ana' }, { id: 'bot', name: 'Bot' }], 'ana', { startingStack: 1000, smallBlind: 10, bigBlind: 20 }, seededRandom(), ['bot'])
    if (!started.ok) throw new Error(started.error)
    const state = started.state
    const active = state.poker.hand!.activePlayerId!
    const other = active === 'ana' ? 'bot' : 'ana'
    const deal = { ...state.deal!, holes: { ...state.deal!.holes, [active]: [pokerCard(14, 'spades'), pokerCard(14, 'hearts')] } }
    const hint = pokerHint({ ...state, deal }, active, seededRandom(3))
    expect(hint.type).not.toBe('wait')
    if (hint.type !== 'wait') {
      expect(hint.equity).toBeGreaterThan(0.7)
      expect(['bet', 'raise', 'all-in', 'call']).toContain(hint.type)
    }
    expect(pokerHint(state, other)).toEqual({ type: 'wait' })
  })
})

describe('ratscrewHint', () => {
  const base = (): RatscrewState => {
    const started = startRatscrew([{ id: 'ana', name: 'Ana' }, { id: 'bot', name: 'Bot', bot: true }], seededRandom())
    if (!started.ok) throw new Error(started.error)
    return { ...started.state, activePlayerId: 'ana' }
  }

  it('says to slap a double or a sandwich, even out of turn', () => {
    expect(ratscrewHint({ ...base(), activePlayerId: 'bot', pile: [pokerCard(5, 'hearts'), pokerCard(5, 'clubs')] }, 'ana')).toEqual({ type: 'slap', reason: 'double' })
    expect(ratscrewHint({ ...base(), pile: [pokerCard(5, 'hearts'), pokerCard(13, 'clubs'), pokerCard(5, 'clubs')] }, 'ana')).toEqual({ type: 'slap', reason: 'sandwich' })
  })

  it('says to play on your turn and to wait otherwise', () => {
    expect(ratscrewHint({ ...base(), pile: [pokerCard(5, 'hearts'), pokerCard(6, 'clubs')] }, 'ana')).toEqual({ type: 'play', challenge: 0 })
    expect(ratscrewHint({ ...base(), activePlayerId: 'bot', pile: [pokerCard(6, 'clubs')] }, 'ana')).toEqual({ type: 'wait' })
  })
})

describe('briscaHint', () => {
  const brisca = (hand: string, deck: string, trick: string[] = []): BriscaState => {
    const started = startBrisca([{ id: 'ana', name: 'Ana' }, { id: 'bot', name: 'Bot', bot: true }], seededRandom())
    if (!started.ok) throw new Error(started.error)
    const deckCards = cards(deck)
    return {
      ...started.state,
      activePlayerId: 'ana',
      hands: { ana: cards(hand), bot: cards('oros-5') },
      deck: deckCards,
      trumpSuit: deckCards[deckCards.length - 1].suit as BriscaState['trumpSuit'],
      trick: trick.map((id, index) => ({ playerId: index % 2 ? 'ana' : 'bot', card: cards(id)[0] })),
    }
  }

  it('suggests swapping the seven, then trumping a rich trick', () => {
    expect(briscaHint(brisca('copas-7 oros-4 bastos-5', 'espadas-2 copas-1'), 'ana')).toMatchObject({ type: 'swap-seven', card: { id: 'copas-1' } })
    expect(briscaHint(brisca('copas-4 bastos-5 espadas-6', 'espadas-2 copas-6', ['oros-1']), 'ana')).toMatchObject({ type: 'win-trump', card: { id: 'copas-4' }, trickPoints: 11 })
  })

  it('waits out of turn', () => {
    expect(briscaHint({ ...brisca('oros-1', 'copas-6'), activePlayerId: 'bot' }, 'ana')).toEqual({ type: 'wait' })
  })
})
