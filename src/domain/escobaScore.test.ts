import { describe, expect, it } from 'vitest'
import { createEscobaScore, escobaScoreTotals, escobaScoreWinner, readEscobaScore, recordEscobaHand, undoEscobaHand, type EscobaScoreResult } from './escobaScore'

const unwrap = (result: EscobaScoreResult) => {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('escoba scorekeeper', () => {
  it('pairs four players and adds up the hands until a side reaches the target alone', () => {
    let game = unwrap(createEscobaScore(['Ana', 'Bea', 'Cris', 'Dani'], 15))
    expect(game.sides).toEqual([['Ana', 'Cris'], ['Bea', 'Dani']])
    game = unwrap(recordEscobaHand(game, [8, 6]))
    game = unwrap(recordEscobaHand(game, [7, 9]))
    expect(escobaScoreTotals(game)).toEqual([15, 15])
    expect(escobaScoreWinner(game)).toBeNull()
    game = unwrap(recordEscobaHand(game, [3, 1]))
    expect(escobaScoreWinner(game)).toBe(0)
    expect(recordEscobaHand(game, [1, 1])).toEqual({ ok: false, error: 'game-finished' })
    expect(escobaScoreWinner(unwrap(undoEscobaHand(game)))).toBeNull()
  })

  it('rejects bad input and reads back what it saved', () => {
    expect(createEscobaScore(['Ana'])).toEqual({ ok: false, error: 'player-count' })
    expect(createEscobaScore(['Ana', ' '])).toEqual({ ok: false, error: 'empty-name' })
    const game = unwrap(createEscobaScore(['Ana', 'Bea']))
    expect(recordEscobaHand(game, [-1, 3])).toEqual({ ok: false, error: 'invalid-points' })
    expect(recordEscobaHand(game, [31, 3])).toEqual({ ok: false, error: 'invalid-points' })
    expect(undoEscobaHand(game)).toEqual({ ok: false, error: 'nothing-to-undo' })
    const saved = unwrap(recordEscobaHand(game, [4, 2]))
    expect(readEscobaScore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
    expect(readEscobaScore({ ...saved, target: 99 })).toBeNull()
  })
})
