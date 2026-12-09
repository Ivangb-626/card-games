import { describe, expect, it } from 'vitest'
import { applyBlackjackAction, blackjackPublicView, handTotal, isBlackjack, startBlackjack } from './blackjack'
import type { PokerCard } from './pokerCards'

const card = (rank: PokerCard['rank'], suit: PokerCard['suit'] = 'spades'): PokerCard => ({ id: `${rank}${suit[0]}`, rank, suit })

describe('blackjack', () => {
  it('counts aces as eleven when possible and as one when needed', () => {
    expect(handTotal([card(14), card(9)])).toBe(20)
    expect(handTotal([card(14), card(9), card(5)])).toBe(15)
    expect(isBlackjack([card(14), card(10)])).toBe(true)
  })

  it('deals two cards and advances after stand', () => {
    const result = startBlackjack([{ id: 'a', name: 'A' }, { id: 'b', name: 'B', bot: true }], () => 0.4)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.hands.a).toHaveLength(2)
    const next = applyBlackjackAction(result.state, result.state.activePlayerId, { type: 'stand' }, () => 0.4)
    expect(next.ok).toBe(true)
  })

  it('does not expose the dealer hole card while the hand is active', () => {
    const result = startBlackjack([{ id: 'a', name: 'A' }], () => 0.2)
    expect(result.ok).toBe(true)
    if (result.ok) expect(blackjackPublicView(result.state).dealerHidden).toBe(result.state.phase === 'playing' ? 1 : 0)
  })
})
