import { describe, expect, it } from 'vitest'
import { emptyKlondikeScore, klondikeScoreTotals, readKlondikeScore, recordKlondike, undoKlondike } from './klondikeScore'

describe('klondikeScore', () => {
  it('counts games, current streak, best streak and percentage', () => {
    let game = emptyKlondikeScore()
    for (const result of ['won', 'won', 'lost', 'won', 'won', 'won'] as const) game = recordKlondike(game, result)
    expect(klondikeScoreTotals(game)).toEqual({ played: 6, won: 5, lost: 1, streak: 3, best: 3, percent: 83 })
    expect(klondikeScoreTotals(undoKlondike(game)).streak).toBe(2)
    expect(klondikeScoreTotals(emptyKlondikeScore()).percent).toBe(0)
  })

  it('ignores invalid saved data', () => {
    expect(readKlondikeScore({ results: ['won', 'x', 'lost'] })).toEqual({ results: ['won', 'lost'] })
    expect(readKlondikeScore('nope')).toBeNull()
    expect(readKlondikeScore({})).toBeNull()
  })
})
