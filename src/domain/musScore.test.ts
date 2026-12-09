import { describe, expect, it } from 'vitest'
import { addMusStones, createMusScore, hasJuego, musPoints, musTally, readMusScore, splitStones, undoMusEntry, winMusOrdago, type MusScoreGame, type MusScoreResult } from './musScore'

const unwrap = (result: MusScoreResult): MusScoreGame => {
  if (!result.ok) throw new Error(result.error)
  return result.game
}

describe('mus scorekeeper', () => {
  it('pairs four players and wins a game on reaching the target', () => {
    let game = unwrap(createMusScore(['Ana', 'Bea', 'Cris', 'Dani'], 30, 3))
    expect(game.sides).toEqual([['Ana', 'Cris'], ['Bea', 'Dani']])
    for (let step = 0; step < 5; step += 1) game = unwrap(addMusStones(game, 0, 5))
    game = unwrap(addMusStones(game, 1, 3))
    expect(musTally(game)).toMatchObject({ stones: [25, 3], gamesWon: [0, 0] })
    game = unwrap(addMusStones(game, 0, 5))
    expect(musTally(game)).toMatchObject({ stones: [0, 0], gamesWon: [1, 0], winner: null })
  })

  it('gives the game to whoever wins an órdago, and the match to whoever wins most games', () => {
    let game = unwrap(createMusScore(['Ana', 'Bea'], 40, 3))
    game = unwrap(addMusStones(game, 1, 12))
    game = unwrap(winMusOrdago(game, 1))
    game = unwrap(winMusOrdago(game, 0))
    expect(musTally(game)).toMatchObject({ gamesWon: [1, 1], winner: null })
    game = unwrap(winMusOrdago(game, 0))
    expect(musTally(game).winner).toBe(0)
    expect(addMusStones(game, 1, 1)).toEqual({ ok: false, error: 'game-finished' })
    expect(musTally(unwrap(undoMusEntry(game))).winner).toBeNull()
  })

  it('rejects bad input, splits stones and reads back what it saved', () => {
    expect(createMusScore(['Ana', 'Bea', 'Cris'])).toEqual({ ok: false, error: 'player-count' })
    const game = unwrap(createMusScore(['Ana', 'Bea']))
    expect(addMusStones(game, 2, 1)).toEqual({ ok: false, error: 'invalid-entry' })
    expect(addMusStones(game, 0, 0)).toEqual({ ok: false, error: 'invalid-entry' })
    expect(undoMusEntry(game)).toEqual({ ok: false, error: 'nothing-to-undo' })
    expect(splitStones(23)).toEqual({ amarracos: 4, loose: 3 })
    const saved = unwrap(winMusOrdago(unwrap(addMusStones(game, 0, 5)), 1))
    expect(readMusScore(JSON.parse(JSON.stringify(saved)))).toEqual(saved)
  })

  it('counts treses as kings and doses as aces for the juego', () => {
    expect([1, 2, 3, 7, 10, 12].map((rank) => musPoints({ rank }))).toEqual([1, 1, 10, 7, 10, 10])
    expect(hasJuego([{ rank: 12 }, { rank: 3 }, { rank: 11 }, { rank: 1 }])).toBe(true)
    expect(hasJuego([{ rank: 12 }, { rank: 7 }, { rank: 6 }, { rank: 5 }])).toBe(false)
  })
})
