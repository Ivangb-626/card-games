import { describe, expect, it } from 'vitest'
import { briscaHandsWon, briscaScoreWinner, createBriscaScore, readBriscaScore, recordBriscaHand, undoBriscaHand, type BriscaScoreGame, type BriscaScoreResult } from './briscaScore'

function unwrap(result: BriscaScoreResult): BriscaScoreGame {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('brisca scorekeeper', () => {
  it('makes pairs with four players and rejects bad setups', () => {
    expect(unwrap(createBriscaScore(['Ana', 'Bea', 'Cris', 'Dani'])).sides).toEqual([['Ana', 'Cris'], ['Bea', 'Dani']])
    expect(unwrap(createBriscaScore(['Ana', 'Bea', 'Cris'])).sides).toHaveLength(3)
    expect(createBriscaScore(['Ana'])).toEqual({ ok: false, error: 'player-count' })
    expect(createBriscaScore(['Ana', ' '])).toEqual({ ok: false, error: 'empty-name' })
  })

  it('records hands that add up to 120 and finishes at the majority', () => {
    let game = unwrap(createBriscaScore(['Ana', 'Bea'], 3))
    expect(recordBriscaHand(game, [70, 40])).toEqual({ ok: false, error: 'wrong-total' })
    expect(recordBriscaHand(game, [130, -10])).toEqual({ ok: false, error: 'invalid-points' })
    game = unwrap(recordBriscaHand(game, [70, 50]))
    game = unwrap(recordBriscaHand(game, [60, 60]))
    expect(briscaHandsWon(game)).toEqual([1, 0])
    expect(briscaScoreWinner(game)).toBeNull()
    game = unwrap(recordBriscaHand(game, [80, 40]))
    expect(briscaScoreWinner(game)).toBe(0)
    expect(recordBriscaHand(game, [80, 40])).toEqual({ ok: false, error: 'game-finished' })
  })

  it('undoes the last hand and reads a saved game', () => {
    const game = unwrap(recordBriscaHand(unwrap(createBriscaScore(['Ana', 'Bea'], 1)), [61, 59]))
    expect(briscaScoreWinner(game)).toBe(0)
    expect(unwrap(undoBriscaHand(game)).hands).toEqual([])
    expect(undoBriscaHand(unwrap(undoBriscaHand(game)))).toEqual({ ok: false, error: 'nothing-to-undo' })
    expect(readBriscaScore(JSON.parse(JSON.stringify(game)))).toEqual(game)
    expect(readBriscaScore({ sides: [['Ana']], bestOf: 3, hands: [] })).toBeNull()
  })
})
