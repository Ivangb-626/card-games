import { describe, expect, it } from 'vitest'
import { applyOchoAction, ochoCardPoints, ochoPublicView, ochoWinners, startOcho, type OchoState } from './ocho'
import type { PokerCard } from './pokerCards'

const card = (rank: PokerCard['rank'], suit: PokerCard['suit']): PokerCard => ({ id: `${rank}${suit[0]}`, rank, suit })
const base = (): OchoState => {
  const started = startOcho([{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], () => 0.3)
  if (!started.ok) throw new Error('start')
  return started.state
}

describe('ocho loco', () => {
  it('deals 7 cards to two players and shows the counts only', () => {
    const state = base()
    expect(state.hands.a).toHaveLength(7)
    expect(ochoPublicView(state).counts).toEqual({ a: 7, b: 7 })
    expect('hands' in ochoPublicView(state)).toBe(false)
  })

  it('only accepts cards of the same suit or rank, and eights with a suit', () => {
    const state: OchoState = { ...base(), discard: [card(5, 'hearts')], suit: 'hearts', hands: { a: [card(9, 'spades'), card(5, 'clubs'), card(8, 'diamonds')], b: [card(2, 'clubs')] }, activePlayerId: 'a' }
    expect(applyOchoAction(state, 'a', { type: 'play', cardId: '9s' })).toEqual({ ok: false, error: 'not-playable' })
    expect(applyOchoAction(state, 'a', { type: 'play', cardId: '8d' })).toEqual({ ok: false, error: 'suit-required' })
    const wild = applyOchoAction(state, 'a', { type: 'play', cardId: '8d', suit: 'spades' })
    expect(wild.ok && wild.state.suit).toBe('spades')
    expect(applyOchoAction(state, 'b', { type: 'draw' })).toEqual({ ok: false, error: 'not-your-turn' })
    expect(applyOchoAction(state, 'a', { type: 'draw' })).toEqual({ ok: false, error: 'has-playable' })
  })

  it('draws until a playable card shows up and scores the hand when someone goes out', () => {
    const state: OchoState = { ...base(), discard: [card(5, 'hearts')], suit: 'hearts', stock: [card(2, 'clubs'), card(7, 'hearts')], hands: { a: [card(9, 'spades')], b: [card(8, 'clubs'), card(13, 'clubs')] }, activePlayerId: 'a' }
    const drawn = applyOchoAction(state, 'a', { type: 'draw' })
    expect(drawn.ok && drawn.state.hands.a.map((item) => item.id)).toEqual(['9s', '2c', '7h'])
    const final: OchoState = { ...state, hands: { a: [card(5, 'clubs')], b: [card(8, 'clubs'), card(13, 'clubs')] } }
    const out = applyOchoAction(final, 'a', { type: 'play', cardId: '5c' })
    expect(out.ok && out.state.lastHand?.points).toEqual({ a: 0, b: 60 })
    expect(out.ok && out.state.phase).toBe('hand-ended')
  })

  it('ends the match at 100 points and the lowest score wins', () => {
    const state: OchoState = { ...base(), discard: [card(5, 'hearts')], suit: 'hearts', scores: { a: 10, b: 70 }, hands: { a: [card(5, 'clubs')], b: [card(8, 'clubs'), card(13, 'clubs')] }, activePlayerId: 'a' }
    const out = applyOchoAction(state, 'a', { type: 'play', cardId: '5c' })
    expect(out.ok && out.state.phase).toBe('finished')
    expect(out.ok && out.state.winners).toEqual(['a'])
    expect(ochoCardPoints(card(8, 'spades'))).toBe(50)
    expect(ochoWinners({ a: 3, b: 3, c: 9 })).toEqual(['a', 'b'])
  })
})
