import { describe, expect, it } from 'vitest'
import { createSieteScore, readSieteScore, recordSieteHand, sieteScoreTotals, sieteScoreWinners, undoSieteHand, type SieteScoreResult } from './sieteScore'

const unwrap = (result: SieteScoreResult) => {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('siete y medio scorekeeper', () => {
  it('adds 1 per win and 2 per seven and a half until the agreed hands', () => {
    let game = unwrap(createSieteScore(['Ana', 'Bea'], 5))
    const hands = [['won', 'lost'], ['seven-and-half', 'won'], ['lost', 'won'], ['lost', 'lost'], ['won', 'won']] as const
    for (const hand of hands.slice(0, 4)) game = unwrap(recordSieteHand(game, [...hand]))
    expect(sieteScoreWinners(game)).toEqual([])
    game = unwrap(recordSieteHand(game, [...hands[4]]))
    expect(sieteScoreTotals(game)).toEqual([4, 3])
    expect(sieteScoreWinners(game)).toEqual([0])
    expect(recordSieteHand(game, ['won', 'won'])).toEqual({ ok: false, error: 'game-finished' })
    expect(sieteScoreWinners(unwrap(undoSieteHand(game)))).toEqual([])
  })

  it('shares ties, rejects bad input and reads back what it saved', () => {
    let game = unwrap(createSieteScore(['Ana', 'Bea'], 5))
    for (let hand = 0; hand < 5; hand += 1) game = unwrap(recordSieteHand(game, ['won', 'won']))
    expect(sieteScoreWinners(game)).toEqual([0, 1])
    expect(createSieteScore([])).toEqual({ ok: false, error: 'player-count' })
    expect(recordSieteHand(unwrap(createSieteScore(['Ana'])), ['won', 'won'])).toEqual({ ok: false, error: 'invalid-result' })
    expect(readSieteScore(JSON.parse(JSON.stringify(game)))).toEqual(game)
  })
})
