import { describe, expect, it } from 'vitest'
import { cinquilloScoreTotals, cinquilloScoreWinner, createCinquilloScore, readCinquilloScore, recordCinquilloHand, undoCinquilloHand, type CinquilloScoreResult } from './cinquilloScore'

const unwrap = (result: CinquilloScoreResult) => {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('cinquillo scorekeeper', () => {
  it('adds the cards left until someone reaches the target, and the fewest points win', () => {
    let game = unwrap(createCinquilloScore(['Ana', 'Bea', 'Cris'], 15))
    game = unwrap(recordCinquilloHand(game, [0, 8, 5]))
    game = unwrap(recordCinquilloHand(game, [3, 0, 9]))
    expect(cinquilloScoreTotals(game)).toEqual([3, 8, 14])
    expect(cinquilloScoreWinner(game)).toBeNull()
    game = unwrap(recordCinquilloHand(game, [4, 0, 2]))
    expect(cinquilloScoreWinner(game)).toBe(0)
    expect(recordCinquilloHand(game, [0, 1, 1])).toEqual({ ok: false, error: 'game-finished' })
    expect(cinquilloScoreWinner(unwrap(undoCinquilloHand(game)))).toBeNull()
  })

  it('rejects bad input and reads back what it saved', () => {
    expect(createCinquilloScore(['Ana', 'Bea'])).toEqual({ ok: false, error: 'player-count' })
    const game = unwrap(createCinquilloScore(['Ana', 'Bea', 'Cris']))
    expect(recordCinquilloHand(game, [1, 2, 3])).toEqual({ ok: false, error: 'invalid-points' })
    expect(recordCinquilloHand(game, [0, 15, 3])).toEqual({ ok: false, error: 'invalid-points' })
    const saved = unwrap(recordCinquilloHand(game, [0, 2, 3]))
    expect(readCinquilloScore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  })
})
