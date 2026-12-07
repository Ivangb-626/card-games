import { describe, expect, it } from 'vitest'
import {
  applyPokerAction,
  pokerAvailableActions,
  pokerPots,
  pokerStandings,
  startPokerGame,
  type PokerAction,
  type PokerConfig,
  type PokerMode,
  type PokerResult,
  type PokerSeat,
  type PokerState,
} from './poker'
import {
  adjustChips,
  CHIP_COLORS,
  CHIP_DENOMINATIONS,
  chipBreakdown,
  chipCountsTotal,
  emptyChipCounts,
  applyExchange,
  combineChips,
  combineOptions,
  exchangeChip,
  exchangeOptions,
  exchangeWays,
  fewestChips,
  splitChips,
  toChipCounts,
} from './pokerChips'

const seats: PokerSeat[] = [
  { id: 'ana', name: 'Ana' },
  { id: 'beto', name: 'Beto' },
  { id: 'carla', name: 'Carla' },
]
const dani: PokerSeat = { id: 'dani', name: 'Dani' }

function unwrap(result: PokerResult): PokerState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

function start(players = seats, config?: PokerConfig, mode?: PokerMode): PokerState {
  return unwrap(startPokerGame(players, 'ana', config, mode))
}

function act(state: PokerState, playerId: string, action: PokerAction, now = 0): PokerState {
  return unwrap(applyPokerAction(state, playerId, action, now))
}

function errorOf(state: PokerState, playerId: string, action: PokerAction, now = 0): string | null {
  const result = applyPokerAction(state, playerId, action, now)
  return result.ok ? null : result.error
}

function last<T>(items: T[]): T {
  return items[items.length - 1]
}

function stackOf(state: PokerState, id: string): number {
  return state.players.find((player) => player.id === id)!.stack
}

/** Anula la primera mano, fija los stacks y vuelve a empezar con el botón en el primer asiento. */
function withStacks(state: PokerState, stacks: Record<string, number>): PokerState {
  let next = act(state, 'ana', { type: 'void-hand' })
  for (const [playerId, stack] of Object.entries(stacks)) {
    next = act(next, 'ana', { type: 'adjust-stack', playerId, stack, reason: 'test' })
  }
  return act(next, 'ana', { type: 'start-hand' })
}

function checkToShowdown(state: PokerState): PokerState {
  let next = state
  while (next.phase === 'betting') next = act(next, next.hand!.activePlayerId!, { type: 'check' })
  return next
}

describe('poker setup', () => {
  it('starts the first hand with the button, blinds and first player to act', () => {
    const state = start()
    expect(state.phase).toBe('betting')
    expect(state.hand).toMatchObject({
      number: 1,
      buttonId: 'ana',
      smallBlindId: 'beto',
      bigBlindId: 'carla',
      street: 'preflop',
      order: ['beto', 'carla', 'ana'],
      currentBet: 20,
      activePlayerId: 'ana',
    })
    expect(state.players.map((player) => player.stack)).toEqual([1000, 990, 980])
  })

  it('validates players and configuration', () => {
    expect(startPokerGame([seats[0]], 'ana')).toEqual({ ok: false, error: 'player-count' })
    const ten = Array.from({ length: 10 }, (_, index) => ({ id: `p${index}`, name: `P${index}` }))
    expect(startPokerGame(ten, 'p0')).toEqual({ ok: false, error: 'player-count' })
    expect(startPokerGame([seats[0], seats[0]], 'ana')).toEqual({ ok: false, error: 'invalid-player' })
    expect(startPokerGame(seats, 'zoe')).toEqual({ ok: false, error: 'invalid-player' })
    for (const config of [
      { startingStack: 1000, smallBlind: 20, bigBlind: 10 },
      { startingStack: 1000, smallBlind: 10, bigBlind: 25 },
      { startingStack: 10, smallBlind: 10, bigBlind: 20 },
      { startingStack: 1000, smallBlind: 0, bigBlind: 20 },
      { startingStack: 1000, smallBlind: 10.5, bigBlind: 20 },
    ]) {
      expect(startPokerGame(seats, 'ana', config)).toEqual({ ok: false, error: 'invalid-config' })
    }
  })

  it('in heads-up the button posts the small blind, acts first preflop and last after the flop', () => {
    let state = start(seats.slice(0, 2))
    expect(state.hand).toMatchObject({ buttonId: 'ana', smallBlindId: 'ana', bigBlindId: 'beto', activePlayerId: 'ana' })
    state = act(state, 'ana', { type: 'call' })
    expect(state.hand!.activePlayerId).toBe('beto')
    state = act(state, 'beto', { type: 'check' })
    expect(state.hand).toMatchObject({ street: 'flop', activePlayerId: 'beto', currentBet: 0 })
  })

  it('posts a short big blind all-in and still asks the others for the full big blind', () => {
    let state = withStacks(start(), { carla: 15 })
    expect(state.hand!.seats.carla).toMatchObject({ bet: 15, allIn: true })
    expect(state.hand!.currentBet).toBe(20)
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.hand!.street).toBe('flop')
    expect(pokerPots(state.hand!)).toEqual([
      { amount: 45, eligible: ['beto', 'carla', 'ana'] },
      { amount: 10, eligible: ['beto', 'ana'] },
    ])
  })
})

describe('poker betting', () => {
  it('moves to the flop after the big blind checks its option and resets the bets', () => {
    let state = start()
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.hand!.activePlayerId).toBe('carla')
    expect(pokerAvailableActions(state, 'carla')).toEqual({
      canCheck: true,
      callAmount: 0,
      raise: { kind: 'raise', min: 40, max: 1000 },
      canAllIn: true,
    })
    state = act(state, 'carla', { type: 'check' })
    expect(state.hand).toMatchObject({ street: 'flop', currentBet: 0, minRaise: 20, activePlayerId: 'beto' })
    expect(Object.values(state.hand!.seats).map((seat) => seat.bet)).toEqual([0, 0, 0])
    expect(pokerPots(state.hand!)).toEqual([{ amount: 60, eligible: ['beto', 'carla', 'ana'] }])
    expect(pokerAvailableActions(state, 'beto')!.raise).toEqual({ kind: 'bet', min: 20, max: 980 })
  })

  it('enforces the minimum raise as the last full raise', () => {
    let state = start()
    expect(errorOf(state, 'ana', { type: 'raise', to: 30 })).toBe('invalid-amount')
    state = act(state, 'ana', { type: 'raise', to: 100 })
    expect(state.hand).toMatchObject({ currentBet: 100, minRaise: 80 })
    expect(errorOf(state, 'beto', { type: 'raise', to: 150 })).toBe('invalid-amount')
    state = act(state, 'beto', { type: 'raise', to: 180 })
    expect(pokerAvailableActions(state, 'carla')).toMatchObject({ callAmount: 160, raise: { min: 260, max: 1000 } })
  })

  it('rejects actions out of turn or that do not fit the current bet', () => {
    const state = start()
    expect(errorOf(state, 'beto', { type: 'call' })).toBe('not-your-turn')
    expect(errorOf(state, 'ana', { type: 'check' })).toBe('invalid-action')
    expect(errorOf(state, 'ana', { type: 'bet', to: 100 })).toBe('invalid-action')
    expect(errorOf(state, 'ana', { type: 'raise', to: 1001 })).toBe('invalid-amount')
    expect(errorOf(state, 'zoe', { type: 'fold' })).toBe('not-a-player')
    expect(pokerAvailableActions(state, 'beto')).toBeNull()
  })

  it('does not reopen the betting after an incomplete all-in raise', () => {
    let state = withStacks(start(), { carla: 170 })
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    state = act(state, 'beto', { type: 'bet', to: 100 })
    state = act(state, 'carla', { type: 'all-in' })
    expect(state.hand).toMatchObject({ currentBet: 150, minRaise: 100 })
    expect(pokerAvailableActions(state, 'ana')!.raise).not.toBeNull()
    state = act(state, 'ana', { type: 'call' })
    expect(pokerAvailableActions(state, 'beto')).toEqual({ canCheck: false, callAmount: 50, raise: null, canAllIn: false })
    expect(errorOf(state, 'beto', { type: 'raise', to: 400 })).toBe('cannot-raise')
    state = act(state, 'beto', { type: 'call' })
    expect(state.hand!.street).toBe('turn')
  })

  it('reopens the betting when several incomplete all-ins add up to a full raise', () => {
    let state = withStacks(start([...seats, dani]), { carla: 170, dani: 230 })
    for (const id of ['dani', 'ana', 'beto']) state = act(state, id, { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    state = act(state, 'beto', { type: 'bet', to: 100 })
    state = act(state, 'carla', { type: 'all-in' })
    state = act(state, 'dani', { type: 'all-in' })
    state = act(state, 'ana', { type: 'call' })
    expect(state.hand!.currentBet).toBe(210)
    expect(pokerAvailableActions(state, 'beto')!.raise).toEqual({ kind: 'raise', min: 310, max: 980 })
  })

  it('does not let a player raise when nobody else can call', () => {
    let state = withStacks(start(), { ana: 100, beto: 300, carla: 500 })
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'all-in' })
    expect(pokerAvailableActions(state, 'carla')).toMatchObject({ raise: null, canAllIn: false, callAmount: 280 })
    expect(errorOf(state, 'carla', { type: 'all-in' })).toBe('cannot-raise')
  })
})

describe('poker pots and showdown', () => {
  function sidePotShowdown(): PokerState {
    let state = withStacks(start(), { ana: 100, beto: 300, carla: 500 })
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'all-in' })
    return act(state, 'carla', { type: 'call' })
  }

  it('builds the main pot and side pots and goes straight to the showdown when nobody can bet', () => {
    const state = sidePotShowdown()
    expect(state.phase).toBe('showdown')
    expect(state.hand!.street).toBe('preflop')
    expect(pokerPots(state.hand!)).toEqual([
      { amount: 300, eligible: ['beto', 'carla', 'ana'] },
      { amount: 400, eligible: ['beto', 'carla'] },
    ])
    expect(stackOf(state, 'carla')).toBe(200)
  })

  it('returns the part of a bet that nobody called', () => {
    let state = withStacks(start(seats.slice(0, 2)), { beto: 300 })
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    expect(state.phase).toBe('showdown')
    expect(stackOf(state, 'ana')).toBe(700)
    expect(pokerPots(state.hand!)).toEqual([{ amount: 600, eligible: ['beto', 'ana'] }])
  })

  it('lets only the admin award each pot to eligible players and pays them', () => {
    const state = sidePotShowdown()
    expect(errorOf(state, 'beto', { type: 'award-pots', winners: [['beto'], ['beto']] })).toBe('not-host')
    expect(errorOf(state, 'ana', { type: 'award-pots', winners: [['ana']] })).toBe('invalid-winners')
    expect(errorOf(state, 'ana', { type: 'award-pots', winners: [['ana'], ['ana']] })).toBe('invalid-winners')
    expect(errorOf(state, 'ana', { type: 'award-pots', winners: [[], ['beto']] })).toBe('invalid-winners')

    const done = act(state, 'ana', { type: 'award-pots', winners: [['ana'], ['carla']] }, 5)
    expect(done.phase).toBe('between-hands')
    expect(done.players.map((player) => [player.stack, player.status])).toEqual([
      [300, 'playing'], [0, 'busted'], [600, 'playing'],
    ])
    expect(done.lastResult!.awards).toEqual([{ playerId: 'carla', amount: 400 }, { playerId: 'ana', amount: 300 }])
    expect(done.lastResult).toMatchObject({
      uncontested: false,
      players: [
        { playerId: 'beto', before: 300, after: 0, folded: false },
        { playerId: 'carla', before: 500, after: 600, folded: false },
        { playerId: 'ana', before: 100, after: 300, folded: false },
      ],
    })
    expect(last(done.log)).toMatchObject({ type: 'award-pots', actorId: 'ana', at: 5, handNumber: 1 })
  })

  it('splits a tied pot and gives the odd chip to the first winner left of the button', () => {
    let state = start(seats, { startingStack: 1000, smallBlind: 5, bigBlind: 10 })
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'fold' })
    state = checkToShowdown(state)
    expect(state.hand!.street).toBe('river')
    state = act(state, 'ana', { type: 'award-pots', winners: [['ana', 'carla']] })
    expect(state.players.map((player) => player.stack)).toEqual([1002, 995, 1003])
  })

  it('gives the pot to the last player standing and the admin starts the next hand', () => {
    let state = start()
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'fold' })
    expect(state.phase).toBe('between-hands')
    expect(stackOf(state, 'carla')).toBe(1010)
    expect(state.lastResult!.awards).toEqual([{ playerId: 'carla', amount: 30 }])
    expect(state.lastResult).toMatchObject({
      uncontested: true,
      players: [
        { playerId: 'beto', before: 1000, after: 990, folded: true },
        { playerId: 'carla', before: 1000, after: 1010, folded: false },
        { playerId: 'ana', before: 1000, after: 1000, folded: true },
      ],
    })
    expect(pokerStandings(state).map((player) => player.id)).toEqual(['carla', 'ana', 'beto'])

    expect(errorOf(state, 'beto', { type: 'start-hand' })).toBe('not-host')
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.hand).toMatchObject({ number: 2, buttonId: 'beto', smallBlindId: 'carla', bigBlindId: 'ana', activePlayerId: 'beto' })
  })
})

describe('poker undo', () => {
  it('undoes the last own move within 10 seconds', () => {
    const before = start()
    const raised = act(before, 'ana', { type: 'raise', to: 100 }, 1_000)
    expect(errorOf(raised, 'beto', { type: 'undo' }, 2_000)).toBe('undo-unavailable')
    expect(errorOf(raised, 'ana', { type: 'undo' }, 11_001)).toBe('undo-unavailable')
    const undone = act(raised, 'ana', { type: 'undo' }, 11_000)
    expect(undone).toEqual(before)
  })

  it('cannot undo after another player acts or a new street starts', () => {
    let state = act(start(), 'ana', { type: 'call' }, 0)
    state = act(state, 'beto', { type: 'call' }, 1)
    expect(errorOf(state, 'ana', { type: 'undo' }, 2)).toBe('undo-unavailable')
    state = act(state, 'carla', { type: 'check' }, 2)
    expect(state.hand!.street).toBe('flop')
    expect(errorOf(state, 'carla', { type: 'undo' }, 3)).toBe('undo-unavailable')
  })

  it('keeps the undo available when someone only asks for a rebuy', () => {
    const state = withStacks(start([...seats, dani]), { dani: 0 })
    expect(state.hand!.order).toEqual(['beto', 'carla', 'ana'])
    const moved = act(state, 'ana', { type: 'call' }, 0)
    const requested = act(moved, 'dani', { type: 'request-rebuy' }, 1)
    expect(requested.undo).toEqual(moved.undo)
    expect(act(requested, 'ana', { type: 'undo' }, 2).rebuyRequests).toEqual(['dani'])
  })
})

describe('poker admin', () => {
  it('blocks every action while paused and records the pause', () => {
    let state = start()
    expect(errorOf(state, 'beto', { type: 'pause' })).toBe('not-host')
    state = act(state, 'ana', { type: 'pause' }, 7)
    expect(errorOf(state, 'ana', { type: 'call' })).toBe('paused')
    expect(pokerAvailableActions(state, 'ana')).toBeNull()
    state = act(state, 'ana', { type: 'resume' }, 8)
    expect(state.log.map((entry) => [entry.type, entry.at])).toEqual([['pause', 7], ['resume', 8]])
    expect(state.hand!.activePlayerId).toBe('ana')
  })

  it('lets the admin only check or fold for an absent player', () => {
    let state = act(start(), 'ana', { type: 'call' })
    expect(errorOf(state, 'ana', { type: 'act-for-absent', playerId: 'carla', move: 'fold' })).toBe('not-your-turn')
    expect(errorOf(state, 'ana', { type: 'act-for-absent', playerId: 'beto', move: 'check' })).toBe('invalid-action')
    state = act(state, 'ana', { type: 'act-for-absent', playerId: 'beto', move: 'fold' })
    expect(state.hand!.seats.beto.folded).toBe(true)
    expect(last(state.log)).toMatchObject({ type: 'act-for-absent', playerId: 'beto', move: 'fold' })
    state = act(state, 'ana', { type: 'act-for-absent', playerId: 'carla', move: 'check' })
    expect(state.hand!.street).toBe('flop')
  })

  it('corrects stacks between hands with a reason', () => {
    let state = start()
    expect(errorOf(state, 'ana', { type: 'adjust-stack', playerId: 'beto', stack: 500, reason: 'x' })).toBe('invalid-phase')
    state = act(state, 'ana', { type: 'void-hand' })
    expect(errorOf(state, 'ana', { type: 'adjust-stack', playerId: 'beto', stack: 500, reason: '  ' })).toBe('reason-required')
    expect(errorOf(state, 'ana', { type: 'adjust-stack', playerId: 'beto', stack: -1, reason: 'x' })).toBe('invalid-amount')
    state = act(state, 'ana', { type: 'adjust-stack', playerId: 'beto', stack: 500, reason: 'Error al contar' })
    expect(stackOf(state, 'beto')).toBe(500)
    expect(last(state.log)).toMatchObject({ type: 'adjust-stack', playerId: 'beto', previousStack: 1000, stack: 500, reason: 'Error al contar' })
  })

  it('changes the blinds between hands from the next hand on', () => {
    let state = start()
    expect(errorOf(state, 'ana', { type: 'change-blinds', smallBlind: 25 })).toBe('invalid-phase')
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'fold' })
    expect(errorOf(state, 'beto', { type: 'change-blinds', smallBlind: 25 })).toBe('not-host')
    expect(errorOf(state, 'ana', { type: 'change-blinds', smallBlind: 0 })).toBe('invalid-config')
    expect(errorOf(state, 'ana', { type: 'change-blinds', smallBlind: 600 })).toBe('invalid-config')
    expect(errorOf(state, 'ana', { type: 'change-blinds', smallBlind: 10 })).toBe('invalid-action')
    state = act(state, 'ana', { type: 'change-blinds', smallBlind: 25 }, 9)
    expect(state.config).toEqual({ startingStack: 1000, smallBlind: 25, bigBlind: 50 })
    expect(last(state.log)).toMatchObject({
      type: 'change-blinds',
      at: 9,
      previousBlinds: { smallBlind: 10, bigBlind: 20 },
      blinds: { smallBlind: 25, bigBlind: 50 },
    })
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.hand).toMatchObject({ currentBet: 50, minRaise: 50, smallBlindId: 'carla', bigBlindId: 'ana' })
    expect(state.hand!.seats.carla.bet).toBe(25)
    expect(pokerAvailableActions(state, 'beto')!.raise!.min).toBe(100)
  })

  it('lets the admin settle a hand by hand, correcting the pot and paying anyone seated', () => {
    let state = act(start(), 'ana', { type: 'raise', to: 100 })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'fold' })
    expect(errorOf(state, 'ana', { type: 'settle-manually', pot: 220, payouts: { ana: 220 }, reason: 'x' })).toBe('invalid-phase')
    state = checkToShowdown(state)
    expect(errorOf(state, 'beto', { type: 'settle-manually', pot: 220, payouts: { ana: 220 }, reason: 'x' })).toBe('not-host')
    expect(errorOf(state, 'ana', { type: 'settle-manually', pot: 220, payouts: { ana: 220 }, reason: ' ' })).toBe('reason-required')
    expect(errorOf(state, 'ana', { type: 'settle-manually', pot: 220, payouts: { ana: 200 }, reason: 'x' })).toBe('invalid-amount')
    expect(errorOf(state, 'ana', { type: 'settle-manually', pot: 220, payouts: { zoe: 220 }, reason: 'x' })).toBe('invalid-player')
    expect(errorOf(state, 'ana', { type: 'settle-manually', pot: 220, payouts: { ana: -1, beto: 221 }, reason: 'x' })).toBe('invalid-amount')

    // El bote real es 220, pero faltaban 30 fichas de Carla por contar.
    state = act(state, 'ana', { type: 'settle-manually', pot: 250, payouts: { ana: 150, carla: 100, beto: 0 }, reason: 'Bote mal contado' }, 4)
    expect(state.phase).toBe('between-hands')
    expect(state.players.map((player) => player.stack)).toEqual([1050, 900, 1080])
    expect(state.lastResult).toMatchObject({
      manual: true,
      uncontested: false,
      pots: [{ amount: 250, winners: ['ana', 'carla'] }],
      awards: [{ playerId: 'carla', amount: 100 }, { playerId: 'ana', amount: 150 }],
    })
    expect(last(state.log)).toMatchObject({
      type: 'settle-manually',
      at: 4,
      previousPot: 220,
      pot: 250,
      payouts: { ana: 150, carla: 100 },
      reason: 'Bote mal contado',
    })
  })

  it('brings back a player without chips when the manual settlement pays them', () => {
    let state = withStacks(start(), { carla: 0 })
    expect(state.hand!.order).toEqual(['beto', 'ana'])
    state = checkToShowdown(act(state, 'ana', { type: 'call' }))
    state = act(state, 'ana', { type: 'settle-manually', pot: 40, payouts: { ana: 20, carla: 20 }, reason: 'Devolución' })
    expect(state.players.find((player) => player.id === 'carla')).toMatchObject({ stack: 20, status: 'playing' })
    expect(state.lastResult!.players.map((row) => row.playerId)).toEqual(['beto', 'ana', 'carla'])
  })

  it('lets the admin correct a bet made by mistake during the betting round', () => {
    let state = act(start(), 'ana', { type: 'raise', to: 500 })
    expect(errorOf(state, 'beto', { type: 'correct-bet', playerId: 'ana', bet: 50 })).toBe('not-host')
    expect(errorOf(state, 'ana', { type: 'correct-bet', playerId: 'ana', bet: 1001 })).toBe('invalid-amount')
    expect(errorOf(state, 'ana', { type: 'correct-bet', playerId: 'ana', bet: 500 })).toBe('invalid-action')
    // Ana quería subir a 50, no a 500.
    state = act(state, 'ana', { type: 'correct-bet', playerId: 'ana', bet: 50 }, 7)
    expect(stackOf(state, 'ana')).toBe(950)
    expect(state.hand).toMatchObject({ currentBet: 50, activePlayerId: 'beto' })
    expect(state.hand!.seats.ana).toMatchObject({ bet: 50, committed: 50 })
    expect(last(state.log)).toMatchObject({ type: 'correct-bet', playerId: 'ana', previousBet: 500, bet: 50, at: 7 })
    state = act(state, 'beto', { type: 'call' })
    // Si se corrige al alza, quien ya había igualado vuelve a hablar.
    state = act(state, 'ana', { type: 'correct-bet', playerId: 'ana', bet: 80 })
    expect(state.hand!.currentBet).toBe(80)
    state = act(state, 'carla', { type: 'call' })
    expect(state.hand!.activePlayerId).toBe('beto')
    expect(pokerAvailableActions(state, 'beto')!.callAmount).toBe(30)
    state = checkToShowdown(act(state, 'beto', { type: 'call' }))
    expect(errorOf(state, 'ana', { type: 'correct-bet', playerId: 'ana', bet: 10 })).toBe('invalid-phase')
  })

  it('voids a hand returning every bet and keeping the button', () => {
    let state = act(start(), 'ana', { type: 'raise', to: 300 })
    state = act(state, 'ana', { type: 'void-hand' })
    expect(state.phase).toBe('between-hands')
    expect(state.players.map((player) => player.stack)).toEqual([1000, 1000, 1000])
    expect(last(state.log)).toMatchObject({ type: 'void-hand', handNumber: 1 })
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.hand).toMatchObject({ number: 1, buttonId: 'ana' })
  })

  it('expels a player whose chips leave the table and whose bet stays in the pot', () => {
    let state = act(start(), 'ana', { type: 'raise', to: 100 })
    state = act(state, 'beto', { type: 'call' })
    expect(errorOf(state, 'ana', { type: 'expel', playerId: 'ana' })).toBe('invalid-player')
    state = act(state, 'ana', { type: 'expel', playerId: 'carla' })
    const carla = state.players.find((player) => player.id === 'carla')!
    expect(carla).toMatchObject({ stack: 0, status: 'expelled' })
    expect(state.hand!.street).toBe('flop')
    expect(pokerPots(state.hand!)).toEqual([{ amount: 220, eligible: ['beto', 'ana'] }])
    expect(errorOf(state, 'carla', { type: 'fold' })).toBe('not-a-player')
    expect(last(pokerStandings(state)).id).toBe('carla')
  })

  it('keeps the uncalled bet of an expelled player in the pot', () => {
    let state = withStacks(start([...seats, dani]), { beto: 60, carla: 30 })
    state = act(state, 'dani', { type: 'call' })
    state = act(state, 'ana', { type: 'call' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'carla', { type: 'check' })
    state = act(state, 'beto', { type: 'check' })
    state = act(state, 'carla', { type: 'check' })
    state = act(state, 'dani', { type: 'bet', to: 300 })
    state = act(state, 'ana', { type: 'expel', playerId: 'dani' })
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'beto', { type: 'all-in' })
    state = act(state, 'carla', { type: 'all-in' })
    expect(state.phase).toBe('showdown')
    expect(stackOf(state, 'dani')).toBe(0)
    expect(pokerPots(state.hand!)).toEqual([
      { amount: 110, eligible: ['beto', 'carla'] },
      { amount: 320, eligible: ['beto'] },
    ])
  })

  it('gives the pot to the remaining player when the admin expels the only rival', () => {
    let state = start([...seats.slice(0, 2), dani])
    state = act(state, 'ana', { type: 'fold' })
    state = act(state, 'ana', { type: 'expel', playerId: 'dani' })
    expect(state.phase).toBe('between-hands')
    expect(stackOf(state, 'beto')).toBe(1020)
  })

  it('approves rebuys between hands in the physical mode', () => {
    let state = act(start(seats.slice(0, 2)), 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'ana', { type: 'award-pots', winners: [['ana']] })
    expect(errorOf(state, 'ana', { type: 'start-hand' })).toBe('not-enough-players')
    expect(errorOf(state, 'ana', { type: 'request-rebuy' })).toBe('invalid-player')
    expect(errorOf(state, 'ana', { type: 'approve-rebuy', playerId: 'beto' })).toBe('no-request')
    state = act(state, 'beto', { type: 'request-rebuy' })
    expect(errorOf(state, 'beto', { type: 'request-rebuy' })).toBe('already-requested')
    state = act(state, 'ana', { type: 'approve-rebuy', playerId: 'beto' })
    expect(state.players[1]).toMatchObject({ stack: 1000, status: 'playing', rebuys: 1 })
    expect(state.rebuyRequests).toEqual([])
    expect(act(state, 'ana', { type: 'start-hand' }).hand!.number).toBe(2)
  })

  it('eliminates players without rebuys and ends the digital game with one player left', () => {
    let state = act(start(seats.slice(0, 2), undefined, 'digital'), 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'ana', { type: 'award-pots', winners: [['beto']] })
    expect(state.phase).toBe('finished')
    expect(errorOf(state, 'ana', { type: 'request-rebuy' })).toBe('invalid-phase')
    expect(pokerStandings(state).map((player) => player.id)).toEqual(['beto', 'ana'])
  })

  it('lets new players ask to join and seats them between hands after approval', () => {
    let state = start()
    expect(errorOf(state, 'dani', { type: 'request-join', name: ' ' })).toBe('name-empty')
    expect(errorOf(state, 'dani', { type: 'request-join', name: 'ANA' })).toBe('name-duplicate')
    expect(errorOf(state, 'ana', { type: 'request-join', name: 'Otra' })).toBe('invalid-player')
    state = act(state, 'dani', { type: 'request-join', name: ' Dani ' })
    expect(state.joinRequests).toEqual([dani])
    expect(errorOf(state, 'ana', { type: 'approve-join', playerId: 'dani' })).toBe('invalid-phase')
    state = act(state, 'ana', { type: 'void-hand' })
    state = act(state, 'ana', { type: 'approve-join', playerId: 'dani' })
    expect(last(state.players)).toMatchObject({ id: 'dani', stack: 1000, status: 'playing' })
    expect(act(state, 'ana', { type: 'start-hand' }).hand!.order).toEqual(['beto', 'carla', 'dani', 'ana'])

    let digital = act(start(seats, undefined, 'digital'), 'dani', { type: 'request-join', name: 'Dani' })
    digital = act(digital, 'ana', { type: 'void-hand' })
    digital = act(digital, 'ana', { type: 'approve-join', playerId: 'dani' })
    expect(last(digital.players)).toMatchObject({ id: 'dani', stack: 1000, status: 'playing' })
  })

  it('does not let eliminated or expelled players come back in the digital mode', () => {
    let state = act(start([...seats, dani], undefined, 'digital'), 'ana', { type: 'expel', playerId: 'carla' })
    expect(errorOf(state, 'carla', { type: 'request-join', name: 'Carla' })).toBe('invalid-player')
    state = act(state, 'dani', { type: 'fold' })
    state = act(state, 'ana', { type: 'all-in' })
    state = act(state, 'beto', { type: 'call' })
    state = act(state, 'ana', { type: 'award-pots', winners: [['ana']] })
    expect(state.players[1]).toMatchObject({ stack: 0, status: 'busted' })
    expect(errorOf(state, 'beto', { type: 'request-join', name: 'Beto' })).toBe('invalid-player')
    expect(errorOf(state, 'ana', { type: 'adjust-stack', playerId: 'beto', stack: 500, reason: 'error' })).toBe('invalid-player')
  })

  it('lets an expelled player come back to the same seat with the starting stack', () => {
    let state = act(start(), 'ana', { type: 'expel', playerId: 'beto' })
    state = act(state, 'beto', { type: 'request-join', name: 'Beto' })
    expect(errorOf(state, 'ana', { type: 'approve-join', playerId: 'beto' })).toBe('invalid-phase')
    state = act(state, 'ana', { type: 'void-hand' })
    state = act(state, 'ana', { type: 'approve-join', playerId: 'beto' })
    expect(state.players.map((player) => [player.id, player.stack, player.status])).toEqual([
      ['ana', 1000, 'playing'], ['beto', 1000, 'playing'], ['carla', 1000, 'playing'],
    ])
    expect(errorOf(state, 'beto', { type: 'request-join', name: 'Beto' })).toBe('invalid-player')
    expect(act(state, 'ana', { type: 'start-hand' }).hand!.order).toEqual(['beto', 'carla', 'ana'])
  })

  it('seats a new player after the admin has expelled everyone else', () => {
    let state = act(start(), 'ana', { type: 'expel', playerId: 'beto' })
    state = act(state, 'ana', { type: 'expel', playerId: 'carla' })
    expect(state.phase).toBe('between-hands')
    expect(errorOf(state, 'ana', { type: 'start-hand' })).toBe('not-enough-players')
    state = act(state, 'dani', { type: 'request-join', name: 'Beto' })
    state = act(state, 'ana', { type: 'approve-join', playerId: 'dani' })
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.hand).toMatchObject({ order: ['ana', 'dani'], activePlayerId: 'dani' })
  })

  it('does not seat more than nine players', () => {
    const nine = Array.from({ length: 9 }, (_, index) => ({ id: index === 0 ? 'ana' : `p${index}`, name: `P${index}` }))
    let state = act(start(nine), 'ana', { type: 'void-hand' })
    state = act(state, 'zoe', { type: 'request-join', name: 'Zoe' })
    expect(errorOf(state, 'ana', { type: 'approve-join', playerId: 'zoe' })).toBe('table-full')
    state = act(state, 'ana', { type: 'reject-join', playerId: 'zoe' })
    expect(state.joinRequests).toEqual([])
  })

  it('finishes the game returning the bets of the hand in progress', () => {
    let state = act(start(), 'ana', { type: 'raise', to: 300 })
    expect(errorOf(state, 'beto', { type: 'finish-game' })).toBe('not-host')
    expect(act(act(state, 'ana', { type: 'pause' }), 'ana', { type: 'finish-game' }).phase).toBe('finished')
    state = act(state, 'ana', { type: 'finish-game' })
    expect(state.phase).toBe('finished')
    expect(state.hand).toBeNull()
    expect(state.players.map((player) => player.stack)).toEqual([1000, 1000, 1000])
    expect(errorOf(state, 'beto', { type: 'fold' })).toBe('invalid-phase')
  })
})

describe('poker chips', () => {
  it('splits a stack into chips keeping small ones for change', () => {
    expect(chipBreakdown(1000)).toEqual([
      { denomination: 100, count: 8 },
      { denomination: 25, count: 6 },
      { denomination: 10, count: 2 },
      { denomination: 5, count: 5 },
      { denomination: 1, count: 5 },
    ])
  })

  it('always adds up to the amount', () => {
    for (const amount of [1, 7, 20, 333, 1000, 2500, 20000, 123456]) {
      const total = chipBreakdown(amount).reduce((sum, chip) => sum + chip.denomination * chip.count, 0)
      expect(total).toBe(amount)
    }
    expect(chipBreakdown(0)).toEqual([])
  })

  it('pushes a bet with the fewest chips', () => {
    expect(fewestChips(40)).toEqual([{ denomination: 25, count: 1 }, { denomination: 10, count: 1 }, { denomination: 5, count: 1 }])
    expect(fewestChips(1630)).toEqual([
      { denomination: 1000, count: 1 },
      { denomination: 500, count: 1 },
      { denomination: 100, count: 1 },
      { denomination: 25, count: 1 },
      { denomination: 5, count: 1 },
    ])
    expect(chipCountsTotal(toChipCounts(fewestChips(987)))).toBe(987)
  })

  it('takes an amount from a pile, breaking a chip when it does not fit', () => {
    const pile = { ...emptyChipCounts(), 100: 2, 25: 1 }
    expect(splitChips(pile, 125)).toEqual({ taken: { ...emptyChipCounts(), 100: 1, 25: 1 }, rest: { ...emptyChipCounts(), 100: 1 } })
    const broken = splitChips(pile, 30)!
    expect(chipCountsTotal(broken.taken)).toBe(30)
    expect(chipCountsTotal(broken.rest)).toBe(195)
    expect(broken.rest[100]).toBe(1)
    expect(splitChips(pile, 300)).toBeNull()
  })

  it('keeps the chips of a player in line with the stack', () => {
    const pile = { ...emptyChipCounts(), 100: 2, 5: 1 }
    expect(adjustChips(pile, 205)).toBe(pile)
    expect(adjustChips(pile, 240)).toEqual({ ...pile, 25: 1, 10: 1 })
    expect(chipCountsTotal(adjustChips(pile, 12))).toBe(12)
  })

  it('exchanges a chip for smaller ones of the same value', () => {
    expect(exchangeOptions(100)).toEqual([
      { denomination: 25, count: 4 },
      { denomination: 10, count: 10 },
      { denomination: 5, count: 20 },
    ])
    expect(exchangeOptions(1000)).toEqual([{ denomination: 500, count: 2 }, { denomination: 100, count: 10 }])
    expect(exchangeOptions(1)).toEqual([])
    const pile = { ...emptyChipCounts(), 100: 1 }
    expect(exchangeChip(pile, 100, 25)).toEqual({ ...emptyChipCounts(), 25: 4 })
    expect(exchangeChip(pile, 100, 1)).toBeNull()
    expect(exchangeChip(pile, 500, 100)).toBeNull()
  })

  it('lists the ways to get the chips the player asks for', () => {
    const pile = { ...emptyChipCounts(), 500: 1, 25: 6, 10: 5, 5: 2 }
    const describe = (ways: ReturnType<typeof exchangeWays>) => ways.map((way) =>
      CHIP_DENOMINATIONS.filter((value) => way.give[value] > 0).map((value) => `${way.give[value]}x${value}`).join('+')
      + ' => ' + CHIP_DENOMINATIONS.filter((value) => way.receive[value] > 0).map((value) => `${way.receive[value]}x${value}`).join('+'))
    // Una de 100: rompiendo la de 500 (te devuelven 4 de 100 de cambio) o con 4 de 25. Con las de 5 y 10 no llega.
    expect(describe(exchangeWays(pile, 100, 1))).toEqual(['1x500 => 5x100', '4x25 => 1x100'])
    // Dos de 25: rompiendo la de 500 (con 2 de 25 y 450 de cambio), con 5 de 10, o con 2 de 5 y 4 de 10.
    expect(describe(exchangeWays(pile, 25, 2))).toEqual(['1x500 => 4x25+4x100', '5x10 => 2x25', '2x5+4x10 => 2x25'])
    const ways = exchangeWays(pile, 100, 1)
    expect(ways.some((way) => way.give[25] === 4 && way.receive[100] === 1)).toBe(true)
    expect(ways.some((way) => way.give[500] === 1 && way.receive[100] === 5)).toBe(true)
    expect(ways.every((way) => chipCountsTotal(way.give) === chipCountsTotal(way.receive))).toBe(true)
    // Tres de 25 rompiendo la de 500: 3 de 25 y el cambio, 425, en las menos fichas posibles.
    const broken = exchangeWays({ ...emptyChipCounts(), 500: 1 }, 25, 3)
    expect(broken).toHaveLength(1)
    expect(chipCountsTotal(broken[0].receive)).toBe(500)
    expect(broken[0].receive[25]).toBeGreaterThanOrEqual(3)
    expect(exchangeWays(pile, 1000, 1)).toEqual([])
    expect(exchangeWays(pile, 100, 0)).toEqual([])
  })

  it('applies an exchange only with chips the player has', () => {
    const pile = { ...emptyChipCounts(), 25: 4 }
    const [way] = exchangeWays(pile, 100, 1)
    expect(applyExchange(pile, way)).toEqual({ ...emptyChipCounts(), 100: 1 })
    expect(applyExchange(emptyChipCounts(), way)).toBeNull()
  })

  it('joins equal chips into a larger one', () => {
    const pile = { ...emptyChipCounts(), 25: 5, 5: 2 }
    expect(combineOptions(pile, 25)).toEqual([{ denomination: 100, count: 4 }])
    expect(combineOptions(pile, 5)).toEqual([{ denomination: 10, count: 2 }])
    expect(combineOptions({ ...emptyChipCounts(), 500: 2 }, 500)).toEqual([{ denomination: 1000, count: 2 }])
    expect(combineChips(pile, 25, 100)).toEqual({ ...emptyChipCounts(), 25: 1, 5: 2, 100: 1 })
    expect(combineChips(pile, 5, 25)).toBeNull()
    expect(combineChips(pile, 25, 500)).toBeNull()
  })

  it('gives each denomination its own colour', () => {
    expect(new Set(CHIP_DENOMINATIONS.map((value) => CHIP_COLORS[value])).size).toBe(CHIP_DENOMINATIONS.length)
  })
})

describe('poker hand actions and large stacks', () => {
  it('records each betting move of the hand, with the bet it leaves on the street', () => {
    let state = start()
    const first = state.hand!.activePlayerId!
    state = unwrap(applyPokerAction(state, first, { type: 'raise', to: 60 }, 0))
    const second = state.hand!.activePlayerId!
    state = unwrap(applyPokerAction(state, second, { type: 'fold' }, 0))
    expect(state.hand!.actions).toEqual([
      { playerId: first, type: 'raise', to: 60, street: 'preflop' },
      { playerId: second, type: 'fold', to: expect.any(Number), street: 'preflop' },
    ])
  })

  it('accepts bets above the configuration cap once someone has won that many chips', () => {
    let state = start(seats.slice(0, 2), { startingStack: 10_000_000, smallBlind: 10, bigBlind: 20 })
    state = { ...state, players: state.players.map((player) => ({ ...player, stack: player.stack * 2 })) }
    const actor = state.hand!.activePlayerId!
    const raised = applyPokerAction(state, actor, { type: 'raise', to: 15_000_000 }, 0)
    expect(raised.ok).toBe(true)
  })
})

describe('poker variants', () => {
  const classic = { limit: 'no-limit' as const, showAll: false, ante: 'none' as const, risingBlinds: 0 as const, rebuys: false }

  it('takes an ante from every player into the pot without counting it as a bet', () => {
    const state = unwrap(startPokerGame(seats, 'ana', { startingStack: 1000, smallBlind: 10, bigBlind: 20 }, 'digital', { ...classic, ante: 'small' }))
    const hand = state.hand!
    expect(Object.values(hand.seats).reduce((sum, seat) => sum + seat.committed, 0)).toBe(3 * 10 + 10 + 20)
    expect(hand.seats[hand.bigBlindId].bet).toBe(20)
    expect(pokerPots(hand).reduce((sum, pot) => sum + pot.amount, 0)).toBe(60)
  })

  it('doubles the blinds at the start of each stretch of hands, once even if a hand is voided', () => {
    let state = unwrap(startPokerGame(seats.slice(0, 2), 'ana', { startingStack: 1000, smallBlind: 10, bigBlind: 20 }, 'physical', { ...classic, risingBlinds: 5 }))
    for (let hand = 1; hand < 5; hand += 1) {
      state = act(state, 'ana', { type: 'void-hand' })
      state = { ...state, handNumber: state.handNumber + 1 }
      state = act(state, 'ana', { type: 'start-hand' })
    }
    expect(state.hand!.number).toBe(5)
    expect(state.config.smallBlind).toBe(10)
    state = act(state, 'ana', { type: 'void-hand' })
    state = { ...state, handNumber: 5 }
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.hand!.number).toBe(6)
    expect(state.config).toMatchObject({ smallBlind: 20, bigBlind: 40 })
    state = act(state, 'ana', { type: 'void-hand' })
    state = act(state, 'ana', { type: 'start-hand' })
    expect(state.config.smallBlind).toBe(20)
  })

  it('lets busted players ask for a rebuy in the digital game only with the variant', () => {
    const bust = (state: PokerState): PokerState => ({
      ...state, phase: 'between-hands', hand: null,
      players: state.players.map((player) => player.id === 'beto' ? { ...player, stack: 0, status: 'busted' } : player),
    })
    const without = bust(unwrap(startPokerGame(seats, 'ana', undefined, 'digital')))
    expect(errorOf(without, 'beto', { type: 'request-rebuy' })).toBe('not-available-in-mode')
    const withRebuys = bust(unwrap(startPokerGame(seats, 'ana', undefined, 'digital', { ...classic, rebuys: true })))
    const requested = act(withRebuys, 'beto', { type: 'request-rebuy' })
    const approved = act(requested, 'ana', { type: 'approve-rebuy', playerId: 'beto' })
    expect(approved.players.find((player) => player.id === 'beto')).toMatchObject({ status: 'playing', stack: 1000, rebuys: 1 })
  })
})

describe('poker betting limits', () => {
  const variants = (limit: 'pot-limit' | 'fixed-limit') => ({ limit, showAll: false, ante: 'none' as const, risingBlinds: 0 as const, rebuys: false })
  const config = { startingStack: 1000, smallBlind: 10, bigBlind: 20 }

  it('caps a pot-limit raise at the pot after calling', () => {
    const state = unwrap(startPokerGame(seats, 'ana', config, 'digital', variants('pot-limit')))
    const actor = state.hand!.activePlayerId!
    // Bote 30 (ciegas); para igualar 20; máximo: 20 + 30 + 20 = 70.
    expect(pokerAvailableActions(state, actor)!.raise).toEqual({ kind: 'raise', min: 40, max: 70 })
    expect(pokerAvailableActions(state, actor)!.canAllIn).toBe(false)
    expect(errorOf(state, actor, { type: 'raise', to: 80 })).toBe('invalid-amount')
    expect(errorOf(state, actor, { type: 'all-in' })).toBe('invalid-amount')
    expect(errorOf(state, actor, { type: 'raise', to: 70 })).toBeNull()
  })

  it('only allows the fixed bet size and caps each street at four bets', () => {
    let state = unwrap(startPokerGame(seats, 'ana', config, 'digital', variants('fixed-limit')))
    const first = state.hand!.activePlayerId!
    expect(pokerAvailableActions(state, first)!.raise).toEqual({ kind: 'raise', min: 40, max: 40 })
    expect(errorOf(state, first, { type: 'raise', to: 60 })).toBe('invalid-amount')
    state = act(state, first, { type: 'raise', to: 40 })
    state = act(state, state.hand!.activePlayerId!, { type: 'raise', to: 60 })
    state = act(state, state.hand!.activePlayerId!, { type: 'raise', to: 80 })
    // Ciega grande y tres subidas: ya no se puede subir más en esta calle.
    expect(pokerAvailableActions(state, state.hand!.activePlayerId!)!.raise).toBeNull()
  })

  it('doubles the fixed bet on the turn', () => {
    let state = unwrap(startPokerGame(seats.slice(0, 2), 'ana', config, 'digital', variants('fixed-limit')))
    for (let street = 0; street < 2; street += 1) {
      const actor = state.hand!.activePlayerId!
      const available = pokerAvailableActions(state, actor)!
      state = act(state, actor, available.canCheck ? { type: 'check' } : { type: 'call' })
      state = act(state, state.hand!.activePlayerId!, { type: 'check' })
    }
    expect(state.hand!.street).toBe('turn')
    expect(pokerAvailableActions(state, state.hand!.activePlayerId!)!.raise).toEqual({ kind: 'bet', min: 40, max: 40 })
  })
})
