import { describe, expect, it } from 'vitest'
import {
  adjustCounterPoints,
  closeCounterRound,
  counterStandings,
  counterWinners,
  createCounter,
  endCounter,
  isCounterFinished,
  readCounter,
  reopenLastCounterRound,
  setCounterPoints,
  type CounterGame,
  type CounterResult,
  type CounterSetup,
} from './genericCounter'

const setup: CounterSetup = { title: 'Uno', names: ['Ana', 'Beto', 'Carla'], winner: 'highest', target: null, allowNegative: false }

function unwrap(result: CounterResult): CounterGame {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('generic counter', () => {
  it('validates players and target', () => {
    expect(createCounter({ ...setup, names: ['Ana'] })).toEqual({ ok: false, error: 'player-count' })
    expect(createCounter({ ...setup, names: ['Ana', 'ana'] })).toEqual({ ok: false, error: 'duplicate-name' })
    expect(createCounter({ ...setup, target: 0 })).toEqual({ ok: false, error: 'invalid-target' })
  })

  it('adds rounds to the totals, counting missing points as zero, and keeps the history', () => {
    let game = unwrap(createCounter(setup))
    game = unwrap(setCounterPoints(game, 'player-1', 12))
    game = unwrap(adjustCounterPoints(game, 'player-2', 5))
    game = unwrap(closeCounterRound(game))
    expect(game.scores).toEqual({ 'player-1': 12, 'player-2': 5, 'player-3': 0 })
    expect(game.rounds).toEqual([{ round: 1, points: { 'player-1': 12, 'player-2': 5, 'player-3': 0 } }])
    expect(game.round).toBe(2)
    expect(closeCounterRound(game)).toEqual({ ok: false, error: 'no-points' })
  })

  it('rejects negative points unless allowed, and reopens the last round', () => {
    let game = unwrap(createCounter(setup))
    expect(setCounterPoints(game, 'player-1', -5)).toEqual({ ok: false, error: 'invalid-points' })
    expect(unwrap(adjustCounterPoints(game, 'player-1', -5)).roundScores['player-1']).toBe(0)
    game = unwrap(createCounter({ ...setup, allowNegative: true }))
    game = unwrap(setCounterPoints(game, 'player-1', -5))
    game = unwrap(closeCounterRound(game))
    game = unwrap(reopenLastCounterRound(game))
    expect(game.scores['player-1']).toBe(0)
    expect(game.roundScores['player-1']).toBe(-5)
    expect(game.round).toBe(1)
  })

  it('ends when someone reaches the target and picks the winner by the chosen rule', () => {
    let game = unwrap(createCounter({ ...setup, winner: 'lowest', target: 50 }))
    game = unwrap(setCounterPoints(game, 'player-1', 50))
    game = unwrap(setCounterPoints(game, 'player-2', 20))
    game = unwrap(setCounterPoints(game, 'player-3', 30))
    game = unwrap(closeCounterRound(game))
    expect(isCounterFinished(game)).toBe(true)
    expect(counterWinners(game).map((player) => player.name)).toEqual(['Beto'])
    expect(counterStandings(game).map((player) => player.name)).toEqual(['Beto', 'Carla', 'Ana'])
    expect(setCounterPoints(game, 'player-1', 1)).toEqual({ ok: false, error: 'game-finished' })
  })

  it('lets the players end the game by hand, and reads a saved game back', () => {
    let game = unwrap(createCounter(setup))
    game = unwrap(setCounterPoints(game, 'player-3', 9))
    game = endCounter(unwrap(closeCounterRound(game)))
    expect(counterWinners(game).map((player) => player.name)).toEqual(['Carla'])
    expect(readCounter(JSON.parse(JSON.stringify(game)))).toEqual(game)
    expect(readCounter({ players: [] })).toBeNull()
  })
})
