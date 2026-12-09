import { describe, expect, it } from 'vitest'
import { createRoundScore, readRoundScore, recordRound, roundScoreTotals, roundScoreWinners, undoRound, type RoundScoreConfig, type RoundScoreGame } from './roundScore'

const config: RoundScoreConfig = { minPlayers: 2, maxPlayers: 4, target: 100, lowestWins: true }

describe('roundScore', () => {
  it('adds rounds, finishes at the target and gives the win to the lowest score', () => {
    let game: RoundScoreGame = { players: ['Ana', 'Beto'], rounds: [] }
    for (const round of [[0, 60], [30, 0], [0, 50]]) {
      const result = recordRound(game, round, config)
      expect(result.ok).toBe(true)
      if (result.ok) game = result.game
    }
    expect(roundScoreTotals(game)).toEqual([30, 110])
    expect(roundScoreWinners(game, config)).toEqual([0])
    expect(recordRound(game, [1, 1], config)).toEqual({ ok: false, error: 'game-finished' })
  })

  it('rejects bad input and can undo', () => {
    expect(createRoundScore(['Ana'], config)).toEqual({ ok: false, error: 'player-count' })
    expect(createRoundScore(['Ana', ' '], config)).toEqual({ ok: false, error: 'empty-name' })
    const game = { players: ['A', 'B'], rounds: [[1, 2]] }
    expect(recordRound(game, [1.5, 2], config)).toEqual({ ok: false, error: 'invalid-points' })
    expect(undoRound({ players: ['A', 'B'], rounds: [] })).toEqual({ ok: false, error: 'nothing-to-undo' })
    expect(readRoundScore({ players: ['A', 'B'], rounds: [[1, 2], [1]] }, config)?.rounds).toEqual([[1, 2]])
  })
})
