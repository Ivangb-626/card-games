import { describe, expect, it } from 'vitest'
import type { ChinchonCard, SpanishSuit } from './chinchon'
import { applyMusAction, musLanceWinner, musPares, musPublicView, musStrength, musTotal, nextMusBotMove, startMus, type MusState } from './mus'

const c = (rank: number, suit: SpanishSuit = 'oros'): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })
const hand = (...cards: [number, SpanishSuit?][]) => cards.map(([rank, suit]) => c(rank, suit ?? 'oros'))
const seats = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }]
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const started = (setup = {}): MusState => { const result = startMus(seats, setup, seeded(5)); if (!result.ok) throw new Error('start'); return result.state }
const apply = (state: MusState, id: string, action: Parameters<typeof applyMusAction>[2]) => { const result = applyMusAction(state, id, action, seeded(9)); if (!result.ok) throw new Error(result.error); return result.state }

describe('mus', () => {
  it('counts threes as kings and twos as aces', () => {
    expect(musStrength(c(3))).toBe(musStrength(c(12)))
    expect(musStrength(c(2))).toBe(musStrength(c(1)))
    expect(musTotal(hand([3], [12], [2], [7]))).toBe(10 + 10 + 1 + 7)
    expect(musPares(hand([12], [3], [5], [6])).type).toBe(1)
    expect(musPares(hand([12, 'copas'], [3], [12], [6])).type).toBe(2)
    expect(musPares(hand([12], [3], [5], [5, 'copas'])).type).toBe(3)
  })

  it('decides each lance and gives ties to whoever is closer to the mano', () => {
    const hands = { a: hand([12], [11], [7], [4]), b: hand([3], [11], [7], [5]), c: hand([6], [5], [4], [1]), d: hand([12], [12, 'copas'], [10], [10, 'copas']) }
    expect(musLanceWinner('grande', false, ['a', 'b', 'c', 'd'], hands)).toBe('d')
    expect(musLanceWinner('chica', false, ['a', 'b', 'c', 'd'], hands)).toBe('c')
    expect(musLanceWinner('pares', false, ['a', 'd'], hands)).toBe('d')
    expect(musLanceWinner('juego', false, ['a', 'b', 'd'], { ...hands, a: hand([12], [11], [10], [1]), b: hand([12], [11], [10], [2]) })).toBe('a')
  })

  it('deals four cards to each player and keeps hands hidden in the public view', () => {
    expect(startMus(seats.slice(0, 3))).toEqual({ ok: false, error: 'player-count' })
    const state = started()
    expect(Object.values(state.hands).every((cards) => cards.length === 4)).toBe(true)
    expect(state.phase).toBe('mus')
    expect('hands' in musPublicView(state)).toBe(false)
  })

  it('goes to the discard when all four say mus and to the lances when someone cuts', () => {
    let state = started()
    for (const id of ['a', 'b', 'c', 'd']) state = apply(state, id, { type: 'mus' })
    expect(state.phase).toBe('discard')
    const thrown = state.hands.a.slice(0, 2).map((card) => card.id)
    state = apply(state, 'a', { type: 'discard', cardIds: thrown })
    expect(state.hands.a).toHaveLength(4)
    expect(state.hands.a.some((card) => thrown.includes(card.id))).toBe(false)
    for (const id of ['b', 'c', 'd']) state = apply(state, id, { type: 'discard', cardIds: [] })
    expect(state.phase).toBe('mus')
    expect(state.musRounds).toBe(1)
    state = apply(state, 'a', { type: 'no-mus' })
    expect(state.phase).toBe('lance')
    expect(state.lance).toBe('grande')
  })

  it('pays one stone when everyone passes and the stake when a bet is accepted or rejected', () => {
    const base = apply(started(), 'a', { type: 'no-mus' })
    let passed = base
    for (const id of ['a', 'b', 'c', 'd']) passed = apply(passed, id, { type: 'pass' })
    expect(passed.results[0]).toMatchObject({ lance: 'grande', how: 'pass', stones: 1 })
    expect(passed.lance).toBe('chica')
    const bet = apply(base, 'a', { type: 'bet', amount: 2 })
    expect(bet.activePlayerId).toBe('b')
    expect(() => apply(bet, 'a', { type: 'accept' })).toThrow()
    const rejected = apply(bet, 'b', { type: 'reject' })
    expect(rejected.results[0]).toMatchObject({ how: 'rejected', winnerTeam: 0, stones: 1 })
    expect(rejected.stones[0]).toBe(1)
    const raised = apply(apply(bet, 'b', { type: 'bet', amount: 2 }), 'c', { type: 'reject' })
    expect(raised.results[0]).toMatchObject({ how: 'rejected', winnerTeam: 1, stones: 2 })
    const accepted = apply(apply(bet, 'b', { type: 'bet', amount: 3 }), 'c', { type: 'accept' })
    expect(accepted.results[0]).toMatchObject({ how: 'accepted', stones: 5 })
  })

  it('an accepted órdago wins the game and the match when it is the first to reach the target', () => {
    const base = apply(started({ bestOf: 1 }), 'a', { type: 'no-mus' })
    const accepted = apply(apply(base, 'a', { type: 'ordago' }), 'b', { type: 'accept' })
    expect(accepted.gameWinner).not.toBeNull()
    expect(accepted.phase).toBe('finished')
    expect(accepted.winners).toHaveLength(2)
    expect(accepted.revealed).not.toBeNull()
  })

  it('bots can play whole matches without getting stuck or breaking a rule', () => {
    for (const seed of [3, 12, 27]) {
      const random = seeded(seed)
      const result = startMus(seats.map((seat) => ({ ...seat, bot: true as const })), { target: 30, bestOf: 1 }, random)
      if (!result.ok) throw new Error('start')
      let state = result.state
      for (let step = 0; step < 6000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') { const next = applyMusAction(state, 'a', { type: 'next-hand' }, random); if (!next.ok) throw new Error(next.error); state = next.state; continue }
        const move = nextMusBotMove(state)
        if (!move || 'wait' in move) throw new Error('bot sin jugada')
        const applied = applyMusAction(state, move.actorId, move.action, random)
        if (!applied.ok) throw new Error(`${applied.error} en ${state.phase}/${state.lance} con ${JSON.stringify(move.action)}`)
        state = applied.state
      }
      expect(state.phase).toBe('finished')
      expect(state.winners).toHaveLength(2)
    }
  })
})
