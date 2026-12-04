import { describe, expect, it } from 'vitest'
import {
  applyDigitalPokerAction,
  digitalPokerPrivateHands,
  digitalPokerPublicView,
  startDigitalPoker,
  type DigitalPokerAction,
  type DigitalPokerState,
} from './digitalPoker'
import { pokerCardFromId, type PokerCard } from './pokerCards'
import type { PokerSeat } from './poker'

const seats: PokerSeat[] = [
  { id: 'ana', name: 'Ana' },
  { id: 'beto', name: 'Beto' },
  { id: 'carla', name: 'Carla' },
]

function cards(ids: string): PokerCard[] {
  return ids.split(' ').map((id) => pokerCardFromId(id)!)
}

function start(players = seats): DigitalPokerState {
  const result = startDigitalPoker(players, 'ana')
  if (!result.ok) throw new Error(result.error)
  return result.state
}

function act(state: DigitalPokerState, playerId: string, action: DigitalPokerAction): DigitalPokerState {
  const result = applyDigitalPokerAction(state, playerId, action, 0)
  if (!result.ok) throw new Error(`${playerId} ${action.type}: ${result.error}`)
  return result.state
}

/** Fija las cartas de cada jugador y las de la mesa para que el showdown sea predecible. */
function rig(state: DigitalPokerState, holes: Record<string, string>, board: string): DigitalPokerState {
  const deal = state.deal!
  return {
    ...state,
    deal: {
      ...deal,
      holes: Object.fromEntries(Object.entries(holes).map(([id, ids]) => [id, cards(ids)])),
      board: deal.board.slice(0, 0),
      deck: cards(board),
    },
  }
}

describe('digital poker dealing', () => {
  it('deals two private cards to each player from a single deck', () => {
    const state = start()
    const holes = state.deal!.holes
    expect(Object.keys(holes)).toEqual(['beto', 'carla', 'ana'])
    const all = [...Object.values(holes).flat(), ...state.deal!.deck]
    expect(all).toHaveLength(52)
    expect(new Set(all.map((card) => card.id)).size).toBe(52)
    expect(state.deal!.board).toEqual([])
  })

  it('reveals the flop, turn and river as the betting rounds end', () => {
    let state = start()
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    expect(state.poker.hand!.street).toBe('flop')
    expect(state.deal!.board).toHaveLength(3)
    for (const id of ['beto', 'carla', 'ana']) state = act(state, id, { type: 'check' })
    expect(state.deal!.board).toHaveLength(4)
    for (const id of ['beto', 'carla', 'ana']) state = act(state, id, { type: 'check' })
    expect(state.deal!.board).toHaveLength(5)
    expect(state.deal!.deck).toHaveLength(52 - 6 - 5)
  })

  it('keeps the cards secret in the public view and gives each player only their own', () => {
    const state = start()
    const view = digitalPokerPublicView(state)
    expect(JSON.stringify(view)).not.toContain(state.deal!.holes.ana[0].id + '"')
    expect(view).not.toHaveProperty('deal')
    const hands = digitalPokerPrivateHands(state)
    expect(hands.ana).toEqual(state.deal!.holes.ana)
    expect(Object.keys(hands)).toEqual(['ana', 'beto', 'carla'])
  })

  it('hides the state kept to undo a move', () => {
    const state = act(start(), 'ana', { type: 'call' })
    expect(state.poker.undo).not.toBeNull()
    expect(digitalPokerPublicView(state).poker.undo).toEqual({ playerId: 'ana', at: 0 })
  })

  it('deals a new deck on every hand, also after voiding one', () => {
    let state = start()
    const first = state.deal!
    state = act(state, 'ana', { type: 'void-hand' })
    expect(state.deal!.closed).toBe(true)
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.deal!.closed).toBe(false)
    expect(state.deal).not.toBe(first)
    expect(state.poker.hand!.number).toBe(first.handNumber)
  })
})

describe('digital poker showdown', () => {
  it('pays the best hand and shows only the winning hand', () => {
    let state = rig(start(), { beto: 'Ah Ad', carla: 'Kh Kd', ana: '2c 7d' }, '3s 8h 9c Jd 4s')
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    for (let street = 0; street < 3; street += 1) {
      state = act(state, 'beto', { type: 'check' })
      state = act(state, 'carla', { type: 'check' })
    }
    expect(state.poker.phase).toBe('between-hands')
    expect(state.poker.players.map((player) => player.stack)).toEqual([1000, 1020, 980])
    expect(state.showdown).toMatchObject({ contenders: ['beto', 'carla'], shown: ['beto'] })
    const view = digitalPokerPublicView(state)
    expect(view.showdown!.hands.beto.value.category).toBe('pair')
    expect(view.showdown!.hands).not.toHaveProperty('carla')
  })

  it('lets a loser show their hand afterwards, once', () => {
    let state = rig(start(seats.slice(0, 2)), { ana: 'Ah Ad', beto: 'Kh Kd' }, '3s 8h 9c Jd 4s')
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'check' })
    for (let street = 0; street < 3; street += 1) {
      state = act(state, 'beto', { type: 'check' })
      state = act(state, 'ana', { type: 'check' })
    }
    expect(state.showdown!.shown).toEqual(['ana'])
    expect(applyDigitalPokerAction(state, 'ana', { type: 'show-hand' }, 0)).toEqual({ ok: false, error: 'nothing-to-show' })
    state = act(state, 'beto', { type: 'show-hand' })
    expect(digitalPokerPublicView(state).showdown!.hands.beto.cards.map((card) => card.id)).toEqual(['Kh', 'Kd'])
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.showdown).toBeNull()
  })

  it('runs out the board and shows every hand after an all-in', () => {
    let state = rig(start(seats.slice(0, 2)), { ana: 'Ah Kh', beto: 'Qc Qd' }, '2h 7h 9h 3c 4d')
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.deal!.board).toHaveLength(5)
    expect(state.showdown!.shown).toEqual(['beto', 'ana'])
    expect(state.showdown!.values.ana.category).toBe('flush')
    expect(state.poker.phase).toBe('finished')
    expect(state.poker.players.find((player) => player.id === 'ana')!.stack).toBe(2000)
  })

  it('splits a tied pot', () => {
    let state = rig(start(seats.slice(0, 2)), { ana: 'Ah 2c', beto: 'Ad 3c' }, 'Kh Qd Js Tc 5h')
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.poker.players.map((player) => player.stack)).toEqual([1000, 1000])
    expect(state.poker.lastResult!.pots[0].winners.sort()).toEqual(['ana', 'beto'])
  })

  it('gives the pot without a showdown when everybody else folds', () => {
    let state = act(start(), 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'fold' })
    expect(state.poker.phase).toBe('between-hands')
    expect(state.showdown).toBeNull()
    expect(state.deal!.closed).toBe(true)
    expect(digitalPokerPrivateHands(state).carla).toHaveLength(2)
  })
})
