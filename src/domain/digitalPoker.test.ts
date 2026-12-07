import { describe, expect, it } from 'vitest'
import { CLASSIC_POKER } from './variants'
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

/** Mano a dos en la que nadie apuesta y se llega al showdown. */
function checkDown(state: DigitalPokerState): DigitalPokerState {
  let next = act(state, 'ana', { type: 'call' })
  next = act(next, 'beto', { type: 'check' })
  for (let street = 0; street < 3; street += 1) {
    next = act(next, 'beto', { type: 'check' })
    next = act(next, 'ana', { type: 'check' })
  }
  return next
}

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
    expect(state.showdown!.contenders).toEqual(['beto', 'carla'])
    const view = digitalPokerPublicView(state)
    expect(Object.keys(view.shown)).toEqual(['beto'])
    expect(view.shown.beto.value!.category).toBe('pair')
    expect(view.showdown).toEqual({ handNumber: 1, contenders: ['beto', 'carla'] })
  })

  it('shows every hand that reaches the showdown with the show-all variant', () => {
    const started = startDigitalPoker(seats, 'ana', undefined, Math.random, [], false, { ...CLASSIC_POKER, showAll: true })
    if (!started.ok) throw new Error(started.error)
    let state = rig(started.state, { beto: 'Ah Ad', carla: 'Kh Kd', ana: '2c 7d' }, '3s 8h 9c Jd 4s')
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    for (let street = 0; street < 3; street += 1) {
      state = act(state, 'beto', { type: 'check' })
      state = act(state, 'carla', { type: 'check' })
    }
    expect(Object.keys(digitalPokerPublicView(state).shown).sort()).toEqual(['beto', 'carla'])
  })

  it('lets each player show only their own hand, once, until the next hand', () => {
    let state = checkDown(rig(start(seats.slice(0, 2)), { ana: 'Ah Ad', beto: 'Kh Kd' }, '3s 8h 9c Jd 4s'))
    expect(Object.keys(digitalPokerPublicView(state).shown)).toEqual(['ana'])
    expect(applyDigitalPokerAction(state, 'ana', { type: 'show-hand' }, 0)).toEqual({ ok: false, error: 'nothing-to-show' })
    state = act(state, 'beto', { type: 'show-hand' })
    expect(digitalPokerPublicView(state).shown.beto.cards.map((card) => card.id)).toEqual(['Kh', 'Kd'])
    state = act(state, 'ana', { type: 'start-hand' })
    expect(digitalPokerPublicView(state).shown).toEqual({})
    expect(applyDigitalPokerAction(state, 'beto', { type: 'show-hand' }, 0)).toEqual({ ok: false, error: 'nothing-to-show' })
  })

  it('lets a player who folded or won without a showdown show their cards', () => {
    let state = rig(start(), { beto: 'Ah Ad', carla: 'Kh Kd', ana: '2c 7d' }, '3s 8h 9c Jd 4s')
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'fold' })
    expect(digitalPokerPublicView(state).shown).toEqual({})
    state = act(state, 'beto', { type: 'show-hand' })
    const view = digitalPokerPublicView(state)
    expect(Object.keys(view.shown)).toEqual(['beto'])
    // Sin cartas en la mesa no hay jugada de cinco cartas que indicar.
    expect(view.shown.beto.value).toBeNull()
    expect(applyDigitalPokerAction(state, 'dani', { type: 'show-hand' }, 0)).toEqual({ ok: false, error: 'nothing-to-show' })
  })

  it('cannot show the cards of a voided hand', () => {
    const state = act(start(), 'ana', { type: 'void-hand' })
    expect(applyDigitalPokerAction(state, 'beto', { type: 'show-hand' }, 0)).toEqual({ ok: false, error: 'nothing-to-show' })
    expect(digitalPokerPublicView(state).lastDeal).toBeNull()
  })

  it('runs out the board and shows every hand after an all-in', () => {
    let state = rig(start(seats.slice(0, 2)), { ana: 'Ah Kh', beto: 'Qc Qd' }, '2h 7h 9h 3c 4d')
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.deal!.board).toHaveLength(5)
    expect(state.deal!.shown).toEqual(['beto', 'ana'])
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

describe('digital poker hand hints', () => {
  it('starts with both hints on and lets only the host change them, with a log entry', () => {
    let state = start()
    expect(digitalPokerPublicView(state).hints).toEqual({ live: true, end: true })
    expect(applyDigitalPokerAction(state, 'beto', { type: 'set-hand-hints', live: false, end: true }, 0)).toEqual({ ok: false, error: 'not-host' })
    expect(applyDigitalPokerAction(state, 'ana', { type: 'set-hand-hints', live: true, end: true }, 0)).toEqual({ ok: false, error: 'invalid-action' })
    state = act(state, 'ana', { type: 'set-hand-hints', live: false, end: true })
    expect(digitalPokerPublicView(state).hints).toEqual({ live: false, end: true })
    expect(state.poker.log[state.poker.log.length - 1]).toMatchObject({ type: 'change-hints', actorId: 'ana', hints: { live: false, end: true } })
  })

  it('hides the hand names at the end of the hand when the end hint is off', () => {
    let state = rig(start(seats.slice(0, 2)), { ana: 'Ah Ad', beto: 'Kh Kd' }, '3s 8h 9c Jd 4s')
    state = act(state, 'ana', { type: 'set-hand-hints', live: true, end: false })
    state = checkDown(state)
    const view = digitalPokerPublicView(state)
    expect(view.shown.ana.cards).toHaveLength(2)
    expect(view.shown.ana.value).toBeNull()
  })
})


describe('Physical online poker room', () => {
  function startPhysical(): DigitalPokerState {
    const result = startDigitalPoker(seats, 'ana', undefined, Math.random, ['beto'], true)
    if (!result.ok) throw new Error(result.error)
    return result.state
  }

  it('deals no cards and ignores bots, since the cards are real', () => {
    const state = startPhysical()
    expect(state.poker.hand).not.toBeNull()
    expect(state.poker.mode).toBe('physical')
    expect(state.deal).toBeNull()
    expect(state.bots).toEqual([])
    expect(digitalPokerPrivateHands(state)).toEqual(Object.fromEntries(seats.map((seat) => [seat.id, []])))
  })

  it('waits for the host to award the pot at showdown', () => {
    let state = startPhysical()
    for (let guard = 0; state.poker.phase === 'betting' && guard < 40; guard += 1) {
      const active = state.poker.hand!.activePlayerId as string
      const seat = state.poker.hand!.seats[active]
      state = act(state, active, seat.bet === state.poker.hand!.currentBet ? { type: 'check' } : { type: 'call' })
    }
    expect(state.poker.phase).toBe('showdown')
    const contenders = state.poker.hand!.order
    expect(applyDigitalPokerAction(state, 'beto', { type: 'award-pots', winners: [[contenders[0]]] }, 0).ok).toBe(false)
    const awarded = act(state, 'ana', { type: 'award-pots', winners: [[contenders[0]]] })
    expect(awarded.poker.phase).toBe('between-hands')
  })
})

describe('digital poker variants: short deck, Omaha and Hi-Lo', () => {
  const startWith = (variants: Partial<typeof CLASSIC_POKER>, players = seats) => {
    const result = startDigitalPoker(players, 'ana', undefined, Math.random, [], false, { ...CLASSIC_POKER, ...variants })
    if (!result.ok) throw new Error(result.error)
    return result.state
  }

  it('deals four hole cards in Omaha and only 6 to ace with short deck', () => {
    const state = startWith({ omaha: true, shortDeck: true })
    expect(Object.values(state.deal!.holes).every((hole) => hole.length === 4)).toBe(true)
    expect([...state.deal!.deck, ...Object.values(state.deal!.holes).flat()].every((card) => card.rank >= 6)).toBe(true)
  })

  it('seats at most 7 players with short deck and Omaha together', () => {
    const nine = Array.from({ length: 9 }, (_, index) => ({ id: index === 0 ? 'ana' : `p${index}`, name: `P${index}` }))
    const result = startDigitalPoker(nine, 'ana', undefined, Math.random, [], false, { ...CLASSIC_POKER, omaha: true, shortDeck: true })
    expect(result).toEqual({ ok: false, error: 'player-count' })
    expect(startDigitalPoker(nine.slice(0, 7), 'ana', undefined, Math.random, [], false, { ...CLASSIC_POKER, omaha: true, shortDeck: true }).ok).toBe(true)
  })

  it('splits the pot between the best high hand and the best low hand in Hi-Lo', () => {
    let state = rig(startWith({ omaha: true, hiLo: true }), {
      beto: 'Ks Kh Qs Qh',
      carla: 'Ac 2d 5h 5d',
      ana: '9c 9d 4s 4h',
    }, '3h 7s Kd 8c Tc')
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    for (let street = 0; street < 3; street += 1) {
      state = act(state, 'beto', { type: 'check' })
      state = act(state, 'carla', { type: 'check' })
    }
    // Bote 40: beto (trío de reyes) se lleva la mitad alta y carla (8-7-3-2-A) la baja.
    expect(state.poker.lastResult!.pots).toEqual([
      { amount: 20, winners: ['beto'], half: 'high' },
      { amount: 20, winners: ['carla'], half: 'low' },
    ])
    expect(Object.keys(digitalPokerPublicView(state).shown).sort()).toEqual(['beto', 'carla'])
  })
})
