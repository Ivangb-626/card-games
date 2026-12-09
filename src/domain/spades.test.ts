import { describe, expect, it } from 'vitest'
import { applySpadesAction, botSpadesBid, legalSpadesCards, nextSpadesBotMove, spadesPublicView, spadesTrickWinner, startSpades, type SpadesState } from './spades'
import type { PokerCard } from './pokerCards'

const card = (rank: PokerCard['rank'], suit: PokerCard['suit']): PokerCard => ({ id: `${rank}${suit[0]}`, rank, suit })
const seats = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]
const started = (): SpadesState => { const result = startSpades(seats, () => 0.41); if (!result.ok) throw new Error('start'); return result.state }
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

describe('spades', () => {
  it('needs four players, deals 13 cards and starts with the bidding', () => {
    expect(startSpades(seats.slice(0, 2))).toEqual({ ok: false, error: 'player-count' })
    const state = started()
    expect(state.phase).toBe('bidding')
    expect(Object.values(state.hands).every((hand) => hand.length === 13)).toBe(true)
    expect('hands' in spadesPublicView(state)).toBe(false)
  })

  it('takes one bid per player in turn and then starts playing', () => {
    let state = started()
    expect(applySpadesAction(state, 'b', { type: 'bid', bid: 3 })).toEqual({ ok: false, error: 'not-your-turn' })
    expect(applySpadesAction(state, 'a', { type: 'bid', bid: 14 })).toEqual({ ok: false, error: 'invalid-bid' })
    for (const id of ['a', 'b', 'c', 'd']) { const result = applySpadesAction(state, id, { type: 'bid', bid: 3 }); expect(result.ok).toBe(true); if (result.ok) state = result.state }
    expect(state.phase).toBe('playing')
    expect(state.activePlayerId).toBe('a')
  })

  it('trumps win, spades cannot lead until broken and suit must be followed', () => {
    expect(spadesTrickWinner([{ playerId: 'a', card: card(14, 'hearts') }, { playerId: 'b', card: card(2, 'spades') }, { playerId: 'c', card: card(13, 'hearts') }, { playerId: 'd', card: card(3, 'spades') }])).toBe('d')
    expect(legalSpadesCards([card(5, 'spades'), card(9, 'clubs')], [], false).map((item) => item.id)).toEqual(['9c'])
    expect(legalSpadesCards([card(5, 'spades'), card(9, 'clubs')], [], true)).toHaveLength(2)
    expect(legalSpadesCards([card(5, 'spades'), card(9, 'clubs'), card(2, 'clubs')], [{ playerId: 'a', card: card(7, 'clubs') }], false).map((item) => item.id)).toEqual(['9c', '2c'])
  })

  it('scores contracts, overtricks, nil and the match end for a team', () => {
    const base = started()
    const finalTrick = [{ playerId: 'b', card: card(2, 'clubs') }, { playerId: 'c', card: card(3, 'clubs') }, { playerId: 'd', card: card(4, 'clubs') }]
    const state: SpadesState = { ...base, phase: 'playing', tricksPlayed: 12, activePlayerId: 'a', trick: finalTrick, scores: [240, 0], bids: { a: 4, b: 0, c: 3, d: 4 }, tricksWon: { a: 4, b: 0, c: 3, d: 5 }, hands: { a: [card(14, 'clubs')], b: [], c: [], d: [] } }
    const result = applySpadesAction(state, 'a', { type: 'play', cardId: '14c' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.tricksWon.a).toBe(5)
    expect(result.state.lastHand?.[0]).toMatchObject({ bid: 7, tricks: 8, nil: 0, bags: 1, points: 71 })
    expect(result.state.lastHand?.[1]).toMatchObject({ bid: 4, tricks: 5, nil: 100, points: 141 })
    expect(result.state.phase).toBe('finished')
    expect(result.state.winners).toEqual(['a', 'c'])
  })

  it('bots can play whole matches without getting stuck or breaking a rule', () => {
    for (const seed of [5, 17, 41]) {
      const random = seeded(seed)
      const result = startSpades(seats.map((seat) => ({ ...seat, bot: true as const })), random)
      if (!result.ok) throw new Error('start')
      let state = result.state
      for (let step = 0; step < 6000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') { const next = applySpadesAction(state, 'a', { type: 'next-hand' }, random); if (!next.ok) throw new Error(next.error); state = next.state; continue }
        const move = nextSpadesBotMove(state)
        if (!move || 'wait' in move) throw new Error('bot sin jugada')
        const applied = applySpadesAction(state, move.actorId, move.action, random)
        if (!applied.ok) throw new Error(`${applied.error} en ${state.phase}`)
        state = applied.state
      }
      expect(state.phase).toBe('finished')
      expect(state.winners).toHaveLength(2)
    }
    expect(botSpadesBid([card(14, 'spades'), card(13, 'spades'), card(14, 'hearts'), card(2, 'clubs')])).toBeGreaterThanOrEqual(2)
  })
})
