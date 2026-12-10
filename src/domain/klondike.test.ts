import { describe, expect, it } from 'vitest'
import { applyKlondikeAction, canPlaceKlondike, klondikePublicView, klondikeValidTargets, startKlondike, suggestKlondikeMove, type KlondikeState } from './klondike'
import type { PokerCard } from './pokerCards'

const card = (rank: PokerCard['rank'], suit: PokerCard['suit']): PokerCard => ({ id: `${rank}${suit[0]}`, rank, suit })
const seats = [{ id: 'p', name: 'P' }]
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const started = (draw?: 1 | 3): KlondikeState => { const result = startKlondike(seats, { draw }, seeded(7)); if (!result.ok) throw new Error('start'); return result.state }
const empty = (): KlondikeState => ({ ...started(), tableau: Array.from({ length: 7 }, () => []), stock: [], waste: [], foundations: { spades: [], hearts: [], diamonds: [], clubs: [] }, undo: [] })

describe('klondike', () => {
  it('deals the classic layout and hides face-down cards in the public view', () => {
    expect(startKlondike([...seats, { id: 'q', name: 'Q' }])).toEqual({ ok: false, error: 'player-count' })
    const state = started()
    expect(state.tableau.map((column) => column.length)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(state.tableau.every((column) => column.filter((entry) => entry.up).length === 1 && column[column.length - 1].up)).toBe(true)
    expect(state.stock).toHaveLength(24)
    expect(state.draw).toBe(3)
    expect(started(1).draw).toBe(1)
    const view = klondikePublicView(state)
    expect(view.tableau[6].filter((entry) => entry.card === null)).toHaveLength(6)
    expect('stock' in view).toBe(false)
  })

  it('draws cards to the waste and recycles it when the stock runs out, with undo', () => {
    let state = started()
    const first = applyKlondikeAction(state, 'p', { type: 'draw' })
    expect(first.ok && first.state.waste).toHaveLength(3)
    if (first.ok) state = first.state
    const back = applyKlondikeAction(state, 'p', { type: 'undo' })
    expect(back.ok && back.state.waste).toHaveLength(0)
    let recycled = state
    for (let i = 0; i < 8; i += 1) { const next = applyKlondikeAction(recycled, 'p', { type: 'draw' }); if (next.ok) recycled = next.state }
    expect(recycled.stock.length + recycled.waste.length).toBe(24)
    expect(applyKlondikeAction({ ...empty() }, 'p', { type: 'draw' })).toEqual({ ok: false, error: 'nothing-to-draw' })
    expect(applyKlondikeAction(empty(), 'p', { type: 'undo' })).toEqual({ ok: false, error: 'nothing-to-undo' })
  })

  it('only allows red on black descending in the tableau, kings in empty columns and ascending suits on foundations', () => {
    const state = { ...empty(), tableau: [[{ card: card(9, 'spades'), up: true }], [{ card: card(8, 'hearts'), up: true }], [], [{ card: card(13, 'clubs'), up: true }, { card: card(12, 'hearts'), up: true }], [], [], []] }
    expect(canPlaceKlondike(state, [card(8, 'hearts')], 't0')).toBe(true)
    expect(canPlaceKlondike(state, [card(8, 'clubs')], 't0')).toBe(false)
    expect(canPlaceKlondike(state, [card(8, 'spades')], 't1')).toBe(false)
    expect(canPlaceKlondike(state, [card(13, 'diamonds')], 't2')).toBe(true)
    expect(canPlaceKlondike(state, [card(12, 'diamonds')], 't2')).toBe(false)
    expect(canPlaceKlondike(state, [card(14, 'hearts')], 'fhearts')).toBe(true)
    expect(canPlaceKlondike(state, [card(2, 'hearts')], 'fhearts')).toBe(false)
    const moved = applyKlondikeAction(state, 'p', { type: 'move', from: 't1', to: 't0' })
    expect(moved.ok && moved.state.tableau[0].map((entry) => entry.card.id)).toEqual(['9s', '8h'])
    expect(applyKlondikeAction(state, 'p', { type: 'move', from: 't1', to: 't3' })).toEqual({ ok: false, error: 'illegal-move' })
    expect(applyKlondikeAction(state, 'p', { type: 'move', from: 'x', to: 't3' })).toEqual({ ok: false, error: 'invalid-pile' })
  })

  it('lists every valid destination of the selection, to highlight them on the board', () => {
    const state = { ...empty(), tableau: [[{ card: card(9, 'spades'), up: true }], [{ card: card(8, 'hearts'), up: true }], [], [{ card: card(13, 'clubs'), up: true }, { card: card(12, 'hearts'), up: true }], [], [], []] }
    expect(klondikeValidTargets(state, card(8, 'hearts'), 1, 't1')).toEqual(['t0'])
    expect(klondikeValidTargets(state, card(12, 'hearts'), 2, 't3')).toEqual([])
    expect(klondikeValidTargets({ ...state, foundations: { ...state.foundations, hearts: [card(14, 'hearts')] } }, card(2, 'hearts'), 1, 'waste')).toEqual(['fhearts'])
  })

  it('moves runs, turns the card underneath face up and detects the win', () => {
    const state: KlondikeState = { ...empty(), tableau: [[{ card: card(5, 'clubs'), up: false }, { card: card(7, 'hearts'), up: true }, { card: card(6, 'spades'), up: true }], [{ card: card(8, 'clubs'), up: true }], [], [], [], [], []] }
    expect(applyKlondikeAction(state, 'p', { type: 'move', from: 't0', to: 't1', count: 3 })).toEqual({ ok: false, error: 'illegal-move' })
    const ok = applyKlondikeAction(state, 'p', { type: 'move', from: 't0', to: 't1', count: 2 })
    expect(ok.ok && ok.state.tableau[0][0].up).toBe(true)
    expect(ok.ok && ok.state.tableau[1]).toHaveLength(3)
    const suitRun = (suit: PokerCard['suit'], count: number) => Array.from({ length: count }, (_, i) => card((i === 0 ? 14 : i + 1) as PokerCard['rank'], suit))
    const almost: KlondikeState = { ...empty(), foundations: { spades: suitRun('spades', 13), hearts: suitRun('hearts', 13), diamonds: suitRun('diamonds', 13), clubs: suitRun('clubs', 12) }, tableau: [[{ card: card(13, 'clubs'), up: true }], [], [], [], [], [], []] }
    const won = applyKlondikeAction(almost, 'p', { type: 'move', from: 't0', to: 'fclubs' })
    expect(won.ok && won.state).toMatchObject({ phase: 'finished', won: true })
    expect(applyKlondikeAction(won.ok ? won.state : almost, 'p', { type: 'draw' })).toEqual({ ok: false, error: 'not-playing' })
  })

  it('an automatic player following the suggestions never breaks a rule', () => {
    for (const seed of [1, 4, 9]) {
      const result = startKlondike(seats, { draw: 1 }, seeded(seed))
      if (!result.ok) throw new Error('start')
      let state = result.state
      for (let step = 0; step < 600 && state.phase === 'playing'; step += 1) {
        const action = suggestKlondikeMove(state)
        if (!action) break
        const next = applyKlondikeAction(state, 'p', action)
        if (!next.ok) throw new Error(`${next.error}: ${JSON.stringify(action)}`)
        state = next.state
      }
      expect(state.moves).toBeGreaterThan(10)
    }
  })

  it('giving up ends the game as a loss', () => {
    const lost = applyKlondikeAction(started(), 'p', { type: 'give-up' })
    expect(lost.ok && lost.state).toMatchObject({ phase: 'finished', won: false })
  })
})
