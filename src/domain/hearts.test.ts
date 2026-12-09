import { describe, expect, it } from 'vitest'
import { applyHeartsAction, heartsCardPoints, heartsLegalCards, heartsPublicView, nextHeartsBotMove, startHearts, type HeartsState } from './hearts'
import type { PokerCard } from './pokerCards'

const card = (rank: PokerCard['rank'], suit: PokerCard['suit']): PokerCard => ({ id: `${rank}${suit[0]}`, rank, suit })
const seats = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]
const started = (): HeartsState => { const result = startHearts(seats, () => 0.37); if (!result.ok) throw new Error('start'); return result.state }
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

describe('hearts', () => {
  it('needs four players and deals 13 cards each, hiding hands and passes', () => {
    expect(startHearts(seats.slice(0, 3))).toEqual({ ok: false, error: 'player-count' })
    const state = started()
    expect(Object.values(state.hands).every((hand) => hand.length === 13)).toBe(true)
    expect(state.phase).toBe('passing')
    expect('hands' in heartsPublicView(state)).toBe(false)
  })

  it('exchanges three cards to the left once everyone has chosen and lets the 2 of clubs lead', () => {
    let state = started()
    const chosen: Record<string, string[]> = {}
    for (const seat of seats) {
      chosen[seat.id] = state.hands[seat.id].slice(0, 3).map((item) => item.id)
      const result = applyHeartsAction(state, seat.id, { type: 'pass', cardIds: chosen[seat.id] })
      expect(result.ok).toBe(true)
      if (result.ok) state = result.state
    }
    expect(state.phase).toBe('playing')
    expect(state.hands.b.map((item) => item.id)).toEqual(expect.arrayContaining(chosen.a))
    const leader = state.seats.find((seat) => state.hands[seat.id].some((item) => item.id === '2c'))!
    expect(state.activePlayerId).toBe(leader.id)
    expect(heartsLegalCards(state, leader.id).map((item) => item.id)).toEqual(['2c'])
  })

  it('forces following suit, blocks leading hearts before they are broken and gives the trick to the highest card of the suit', () => {
    const base = started()
    const state: HeartsState = { ...base, phase: 'playing', direction: 'none', tricksPlayed: 1, activePlayerId: 'a', trick: [], heartsBroken: false, hands: { a: [card(5, 'hearts'), card(9, 'clubs')], b: [card(3, 'clubs'), card(14, 'hearts')], c: [card(2, 'spades'), card(12, 'spades')], d: [card(13, 'clubs'), card(4, 'diamonds')] } }
    expect(applyHeartsAction(state, 'a', { type: 'play', cardId: '5h' })).toEqual({ ok: false, error: 'illegal-card' })
    let current = state
    for (const [id, cardId] of [['a', '9c'], ['b', '3c'], ['c', '12s'], ['d', '13c']] as const) {
      const result = applyHeartsAction(current, id, { type: 'play', cardId })
      expect(result.ok).toBe(true)
      if (result.ok) current = result.state
    }
    expect(current.lastTrick?.winnerId).toBe('d')
    expect(current.taken.d).toBe(13)
    expect(current.activePlayerId).toBe('d')
    expect(heartsCardPoints(card(12, 'spades'))).toBe(13)
  })

  it('shooting the moon gives 26 to everyone else', () => {
    const base = started()
    const state: HeartsState = { ...base, phase: 'playing', direction: 'none', tricksPlayed: 12, activePlayerId: 'a', trick: [{ playerId: 'b', card: card(2, 'clubs') }, { playerId: 'c', card: card(3, 'clubs') }, { playerId: 'd', card: card(4, 'clubs') }], taken: { a: 26, b: 0, c: 0, d: 0 }, hands: { a: [card(14, 'clubs')], b: [], c: [], d: [] } }
    const result = applyHeartsAction(state, 'a', { type: 'play', cardId: '14c' })
    expect(result.ok && result.state.lastHand).toEqual({ points: { a: 0, b: 26, c: 26, d: 26 }, moon: 'a' })
  })

  it('bots can play whole matches without getting stuck or breaking a rule', () => {
    for (const seed of [3, 11, 29]) {
      const random = seeded(seed)
      const result = startHearts(seats.map((seat) => ({ ...seat, bot: true as const })), random)
      if (!result.ok) throw new Error('start')
      let state = result.state
      for (let step = 0; step < 4000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') { const next = applyHeartsAction(state, 'a', { type: 'next-hand' }, random); if (!next.ok) throw new Error(next.error); state = next.state; continue }
        const move = nextHeartsBotMove(state)
        if (!move || 'wait' in move) throw new Error('bot sin jugada')
        const applied = applyHeartsAction(state, move.actorId, move.action, random)
        if (!applied.ok) throw new Error(`${applied.error} en ${state.phase}`)
        state = applied.state
      }
      expect(state.phase).toBe('finished')
      expect(state.winners.length).toBeGreaterThan(0)
    }
  })
})
