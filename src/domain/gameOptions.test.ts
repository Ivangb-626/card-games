import { describe, expect, it } from 'vitest'
import { defaultGameOptions, pickOption, readGameOptions } from './gameOptions'
import { startGin } from './gin'
import { startHearts } from './hearts'
import { startKlondike } from './klondike'
import { startMus } from './mus'
import { startOcho } from './ocho'
import { startSpades } from './spades'

const seats = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }))

describe('gameOptions', () => {
  it('keeps only values from the allowed lists and falls back to the defaults', () => {
    expect(readGameOptions('ocho', { target: 50 })).toEqual({ target: 50 })
    expect(readGameOptions('ocho', { target: 77 })).toEqual({ target: 100 })
    expect(readGameOptions('mus', 'x')).toEqual({ target: 40, bestOf: 3 })
    expect(defaultGameOptions('klondike')).toEqual({ draw: 3 })
    expect(pickOption('spades', 'target', 500)).toBe(500)
    expect(pickOption('spades', 'target', 1)).toBe(250)
  })

  it('the engines start with the chosen points', () => {
    const ocho = startOcho(seats(3), Math.random, 50)
    expect(ocho.ok && ocho.state.target).toBe(50)
    expect(startOcho(seats(3)).ok && (startOcho(seats(3)) as { state: { target: number } }).state.target).toBe(100)
    const hearts = startHearts(seats(4), Math.random, 150)
    expect(hearts.ok && hearts.state.target).toBe(150)
    const spades = startSpades(seats(4), Math.random, 500)
    expect(spades.ok && spades.state.target).toBe(500)
    const gin = startGin(seats(2), Math.random, 50)
    expect(gin.ok && gin.state.target).toBe(50)
    const mus = startMus(seats(4), { target: 30, bestOf: 5 })
    expect(mus.ok && [mus.state.target, mus.state.bestOf]).toEqual([30, 5])
    const klondike = startKlondike(seats(1), { draw: 1 })
    expect(klondike.ok && klondike.state.draw).toBe(1)
  })
})
