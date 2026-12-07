import { describe, expect, it } from 'vitest'
import {
  chinchonEngine,
  physicalChinchonScoreboard,
  physicalPokerScoreboard,
  pokerEngine,
  ratscrewEngine,
} from './engines'
import type { EngineContext, EngineResult, MatchSeat } from './gameEngine'
import { DEFAULT_POKER_CONFIG } from './poker'
import type { RatscrewState } from './ratscrew'
import { CLASSIC_CHINCHON, CLASSIC_POKER, CLASSIC_RATSCREW } from './variants'

function seeded(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

const context = (now = 1000): EngineContext => ({ now, random: seeded() })

function unwrap<S>(result: EngineResult<S>): S {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

const seats: MatchSeat[] = [
  { id: 'ana', name: 'Ana' },
  { id: 'beto', name: 'Beto' },
  { id: 'bot-1', name: 'Bot', bot: true },
]

describe('chinchonEngine', () => {
  const start = () => unwrap(chinchonEngine.start(seats, { hostId: 'ana' }, context()))

  it('starts the first round with the turn of a seated player', () => {
    const summary = chinchonEngine.summary(start())
    expect(summary.status).toBe('playing')
    expect(summary.round).toBe(1)
    expect(seats.map((seat) => seat.id)).toContain(summary.turn)
    expect(summary.players.map((player) => [player.id, player.bot, player.score, player.out])).toEqual([
      ['ana', false, 0, false],
      ['beto', false, 0, false],
      ['bot-1', true, 0, false],
    ])
  })

  it('keeps hands private and out of the public view', () => {
    const state = start()
    const hands = chinchonEngine.privateHands(state)
    expect(Object.keys(hands)).toEqual(['ana', 'beto', 'bot-1'])
    expect(JSON.stringify(chinchonEngine.publicView(state))).not.toContain('"hands"')
  })

  it('waits for every seat while a round is played', () => {
    expect(chinchonEngine.waitsFor(start())).toEqual(['ana', 'beto', 'bot-1'])
  })

  it('rejects actions from someone who is not seated', () => {
    expect(chinchonEngine.apply(start(), 'nadie', { type: 'draw-deck' }, context())).toEqual({ ok: false, error: 'not-a-player' })
  })

  it('lets the machine play for its bot or for an absent player it plays for', () => {
    const state = start()
    const turn = chinchonEngine.summary(state).turn as string
    const move = chinchonEngine.nextBotMove(state, context(), [turn])
    expect(move).toMatchObject({ actorId: turn })
    if (!move || 'wait' in move) throw new Error('expected a move')
    expect(chinchonEngine.apply(state, move.actorId, move.action, context()).ok).toBe(true)
  })
})

describe('pokerEngine', () => {
  const start = () => unwrap(pokerEngine.start(seats, { hostId: 'ana', config: DEFAULT_POKER_CONFIG }, context()))

  it('deals the first hand with the bots taken from the seats', () => {
    expect(start().bots).toEqual(['bot-1'])
  })

  it('reports the hand, the player to act and the stacks during a hand', () => {
    const state = start()
    const summary = pokerEngine.summary(state)
    expect(summary.status).toBe('playing')
    expect(summary.round).toBe(1)
    expect(summary.turn).toBe(state.poker.hand?.activePlayerId)
    expect(summary.players.reduce((total, player) => total + player.score, 0)).toBeLessThan(3 * DEFAULT_POKER_CONFIG.startingStack)
    expect(pokerEngine.waitsFor(state)).toEqual(['ana', 'beto', 'bot-1'])
    expect(Object.values(pokerEngine.privateHands(state)).every((cards) => cards.length === 2)).toBe(true)
  })

  it('never plays for absent people, only for its bots', () => {
    let state = start()
    for (let step = 0; step < 10 && state.poker.hand?.activePlayerId === 'bot-1'; step += 1) {
      const move = pokerEngine.nextBotMove(state, context(), [])
      if (!move || 'wait' in move) break
      state = unwrap(pokerEngine.apply(state, move.actorId, move.action, context()))
    }
    const human = state.poker.hand?.activePlayerId
    if (human && human !== 'bot-1') expect(pokerEngine.nextBotMove(state, context(), [human])).toBeNull()
  })

  it('starts a physical room without bots', () => {
    const state = unwrap(pokerEngine.start(seats.slice(0, 2), { hostId: 'ana', config: DEFAULT_POKER_CONFIG, physical: true }, context()))
    expect(state.poker.mode).toBe('physical')
    expect(state.bots).toEqual([])
  })

  it('does not wait for anybody between hands', () => {
    let state = start()
    state = unwrap(pokerEngine.apply(state, 'ana', { type: 'void-hand' }, context()))
    expect(pokerEngine.summary(state)).toMatchObject({ status: 'between-rounds', turn: null })
    expect(pokerEngine.waitsFor(state)).toEqual([])
  })
})

describe('ratscrewEngine', () => {
  const start = (now = 5000) => unwrap(ratscrewEngine.start(seats, {}, context(now)))

  it('deals the whole deck and stamps the start time', () => {
    const state = start()
    const summary = ratscrewEngine.summary(state)
    expect(state.updatedAt).toBe(5000)
    expect(summary.status).toBe('playing')
    expect(summary.turn).toBe(state.activePlayerId)
    expect(summary.players.reduce((total, player) => total + player.score, 0)).toBe(52)
  })

  it('has no private hands: every stack is face down', () => {
    expect(ratscrewEngine.privateHands(start())).toEqual({})
  })

  it('waits for the players still in the game', () => {
    const state = { ...start(), eliminated: ['beto'] }
    expect(ratscrewEngine.waitsFor(state)).toEqual(['ana', 'bot-1'])
    expect(ratscrewEngine.summary(state).players.find((player) => player.id === 'beto')?.out).toBe(true)
  })

  it('returns the machine move with the common shape', () => {
    const state = { ...start(), activePlayerId: 'bot-1' }
    const move = ratscrewEngine.nextBotMove(state, context(5000), [])
    expect(move).toEqual({ actorId: 'bot-1', action: { type: 'play' } })
  })
})

describe('physicalChinchonScoreboard', () => {
  it('reports setup errors when starting', () => {
    expect(physicalChinchonScoreboard.start({ names: ['Ana'] })).toEqual({ ok: false, error: 'player-count' })
  })

  it('records the round scores, closes the round and starts the next one', () => {
    let game = unwrap(physicalChinchonScoreboard.start({ names: ['Ana', 'Beto'] }))
    const [ana, beto] = game.players.map((player) => player.id)
    const apply = (action: Parameters<typeof physicalChinchonScoreboard.apply>[2]) => {
      game = unwrap(physicalChinchonScoreboard.apply(game, null, action, context()))
    }
    expect(physicalChinchonScoreboard.apply(game, null, { type: 'close-round' }, context())).toEqual({ ok: false, error: 'missing-scores' })
    apply({ type: 'set-score', playerId: ana, points: 10 })
    apply({ type: 'adjust-score', playerId: ana, amount: 2 })
    apply({ type: 'set-score', playerId: beto, points: -10 })
    apply({ type: 'close-round' })
    expect(physicalChinchonScoreboard.summary(game)).toMatchObject({ status: 'between-rounds', round: 1, turn: null })
    apply({ type: 'start-next-round' })
    const summary = physicalChinchonScoreboard.summary(game)
    expect(summary.round).toBe(2)
    expect(summary.players.map((player) => player.score)).toEqual([12, -10])
    apply({ type: 'end-game' })
    expect(physicalChinchonScoreboard.summary(game).status).toBe('finished')
  })
})

describe('physicalPokerScoreboard', () => {
  const seatsAtTable = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }]

  it('starts a physical table and acts as the host when nobody is given', () => {
    const state = unwrap(physicalPokerScoreboard.start({ seats: seatsAtTable, hostId: 'ana' }))
    expect(state.mode).toBe('physical')
    expect(physicalPokerScoreboard.summary(state)).toMatchObject({ status: 'playing', round: 1 })
    const voided = unwrap(physicalPokerScoreboard.apply(state, null, { type: 'void-hand' }, context()))
    expect(physicalPokerScoreboard.summary(voided).status).toBe('between-rounds')
  })

  it('rejects a bet out of turn', () => {
    const state = unwrap(physicalPokerScoreboard.start({ seats: seatsAtTable, hostId: 'ana' }))
    const waiting = state.hand?.activePlayerId === 'ana' ? 'beto' : 'ana'
    expect(physicalPokerScoreboard.apply(state, waiting, { type: 'call' }, context()).ok).toBe(false)
  })
})

describe('turn timer and bot levels (Fase 10)', () => {
  const people: MatchSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }]

  it('lets the machine play a Chinchón turn once the time is up, and not before', () => {
    const variants = { ...CLASSIC_CHINCHON, turnTimer: 30 as const }
    const state = unwrap(chinchonEngine.start(people, { hostId: 'ana', variants }, context(1000)))
    expect(state.turnStartedAt).toBe(1000)
    expect(chinchonEngine.nextBotMove(state, context(1000 + 29_000), [])).toBeNull()
    const move = chinchonEngine.nextBotMove(state, context(1000 + 30_000), [])
    expect(move).toMatchObject({ actorId: state.activePlayerId })
  })

  it('keeps the same turn start while the player draws and restarts it on the next turn', () => {
    const variants = { ...CLASSIC_CHINCHON, turnTimer: 60 as const }
    let state = unwrap(chinchonEngine.start(people, { hostId: 'ana', variants }, context(0)))
    const first = state.activePlayerId
    state = unwrap(chinchonEngine.apply(state, first, { type: 'draw-deck' }, context(5000)))
    expect(state.turnStartedAt).toBe(0)
    const discard = state.hands[first][0].id
    state = unwrap(chinchonEngine.apply(state, first, { type: 'discard', cardId: discard }, context(9000)))
    expect(state.turnStartedAt).toBe(9000)
  })

  it('plays an expired poker turn but never without a timer', () => {
    const withTimer = unwrap(pokerEngine.start(people, { hostId: 'ana', config: DEFAULT_POKER_CONFIG, variants: { ...CLASSIC_POKER, turnTimer: 30 } }, context(0)))
    expect(pokerEngine.nextBotMove(withTimer, context(31_000), [])).toMatchObject({ actorId: withTimer.poker.hand!.activePlayerId })
    const without = unwrap(pokerEngine.start(people, { hostId: 'ana', config: DEFAULT_POKER_CONFIG }, context(0)))
    expect(pokerEngine.nextBotMove(without, context(999_000), [])).toBeNull()
  })

  it('gives the easy Ratscrew bot slower reflexes than the hard one', () => {
    const slapAt = (botLevel: 'easy' | 'hard') => {
      const state = unwrap(ratscrewEngine.start(seats, { variants: { ...CLASSIC_RATSCREW, botLevel } }, context(0)))
      const pile = [{ id: '7s', rank: 7, suit: 'spades' }, { id: '7h', rank: 7, suit: 'hearts' }] as RatscrewState['pile']
      const played = unwrap(ratscrewEngine.apply({ ...state, pile: pile.slice(0, 1), activePlayerId: 'ana', stacks: { ...state.stacks, ana: [pile[1], ...state.stacks.ana] } }, 'ana', { type: 'play' }, { now: 0, random: () => 0.5 }))
      return played.botSlapAt
    }
    expect(slapAt('hard')!).toBeLessThan(1000)
    expect(slapAt('easy')!).toBeGreaterThan(1300)
  })
})

describe('start draw (Fase 10)', () => {
  const people: MatchSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }, { id: 'carla', name: 'Carla' }]

  it('lets the highest card start a Chinchón game', () => {
    for (let seed = 1; seed < 8; seed += 1) {
      const state = unwrap(chinchonEngine.start(people, { hostId: 'ana' }, { now: 0, random: seeded(seed) }))
      const draw = state.startDraw!
      expect(draw).toHaveLength(3)
      const best = Math.max(...draw.map((item) => item.card.rank))
      const starter = draw.find((item) => item.playerId === state.activePlayerId)!
      expect(starter.card.rank).toBe(best)
      expect(draw.every((item) => item.card.suit !== 'comodin')).toBe(true)
    }
  })

  it('gives the poker button to the highest card', () => {
    for (let seed = 1; seed < 8; seed += 1) {
      const state = unwrap(pokerEngine.start(people, { hostId: 'ana', config: DEFAULT_POKER_CONFIG }, { now: 0, random: seeded(seed) }))
      const best = Math.max(...state.startDraw!.map((item) => item.card.rank))
      expect(state.startDraw!.find((item) => item.playerId === state.poker.hand!.buttonId)!.card.rank).toBe(best)
    }
  })
})
