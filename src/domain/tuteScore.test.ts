import { describe, expect, it } from 'vitest'
import { createTuteScore, readTuteScore, recordTuteHand, recordTuteSong, tuteHandsWon, tuteScoreWinner, undoTuteHand, type TuteScoreResult } from './tuteScore'

const unwrap = (result: TuteScoreResult) => {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('tute scorekeeper', () => {
  it('counts hands won by points or by singing tute until the best of 3', () => {
    let game = unwrap(createTuteScore(['Ana', 'Bea', 'Cris', 'Dani']))
    expect(game.sides).toEqual([['Ana', 'Cris'], ['Bea', 'Dani']])
    game = unwrap(recordTuteHand(game, [90, 60]))
    game = unwrap(recordTuteHand(game, [70, 70]))
    expect(tuteHandsWon(game)).toEqual([1, 0])
    game = unwrap(recordTuteSong(game, 1))
    expect(tuteHandsWon(game)).toEqual([1, 1])
    game = unwrap(recordTuteHand(game, [100, 80]))
    expect(tuteScoreWinner(game)).toBe(0)
    expect(recordTuteHand(game, [1, 1])).toEqual({ ok: false, error: 'game-finished' })
    expect(tuteScoreWinner(unwrap(undoTuteHand(game)))).toBeNull()
  })

  it('rejects bad input and reads back what it saved', () => {
    expect(createTuteScore(['Ana'])).toEqual({ ok: false, error: 'player-count' })
    const game = unwrap(createTuteScore(['Ana', 'Bea'], 1))
    expect(recordTuteHand(game, [-1, 3])).toEqual({ ok: false, error: 'invalid-points' })
    expect(recordTuteSong(game, 2)).toEqual({ ok: false, error: 'invalid-points' })
    const saved = unwrap(recordTuteSong(game, 0))
    expect(readTuteScore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
    expect(tuteScoreWinner(saved)).toBe(0)
  })
})
