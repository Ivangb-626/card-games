import { describe, expect, it } from 'vitest'
import { createAmericanDeck, pokerCardFromId, shufflePokerCards, type PokerCard } from './pokerCards'
import { bestLowHands, bestPokerHands, comparePokerHands, evaluatePokerHand, omahaLowValue, playerHandValue, pokerHandScore } from './pokerHands'

function cards(ids: string): PokerCard[] {
  return ids.split(' ').map((id) => {
    const card = pokerCardFromId(id)
    if (!card) throw new Error(id)
    return card
  })
}

function evaluate(ids: string) {
  return evaluatePokerHand(cards(ids))
}

describe('american deck', () => {
  it('has 52 different cards and shuffles them all', () => {
    const deck = createAmericanDeck()
    expect(deck).toHaveLength(52)
    expect(new Set(deck.map((card) => card.id)).size).toBe(52)
    const shuffled = shufflePokerCards(deck, () => 0)
    expect(shuffled.map((card) => card.id).sort()).toEqual(deck.map((card) => card.id).sort())
    expect(pokerCardFromId('Xx')).toBeNull()
  })
})

describe('poker hand evaluator', () => {
  it('recognises every category', () => {
    expect(evaluate('Ah Kh Qh Jh Th').category).toBe('straight-flush')
    expect(evaluate('9c 9d 9h 9s 2c').category).toBe('four-of-a-kind')
    expect(evaluate('9c 9d 9h 2s 2c').category).toBe('full-house')
    expect(evaluate('2h 7h 9h Jh Kh').category).toBe('flush')
    expect(evaluate('5c 6d 7h 8s 9c').category).toBe('straight')
    expect(evaluate('9c 9d 9h 2s 3c').category).toBe('three-of-a-kind')
    expect(evaluate('9c 9d 2h 2s 3c').category).toBe('two-pair')
    expect(evaluate('9c 9d 2h 4s 3c').category).toBe('pair')
    expect(evaluate('9c Jd 2h 4s 3c').category).toBe('high-card')
  })

  it('plays the wheel as a five-high straight with the ace last', () => {
    const wheel = evaluate('Ac 2d 3h 4s 5c')
    expect(wheel).toMatchObject({ category: 'straight', tiebreak: [5] })
    expect(wheel.cards.map((card) => card.id)).toEqual(['5c', '4s', '3h', '2d', 'Ac'])
    expect(comparePokerHands(evaluate('2c 3d 4h 5s 6c'), wheel)).toBeGreaterThan(0)
    expect(evaluate('Qc Kd Ah 2s 3c').category).toBe('high-card')
  })

  it('picks the best five of seven cards', () => {
    const value = evaluate('Ah Kh 2c 2d Qh Jh Th')
    expect(value.category).toBe('straight-flush')
    expect(value.cards).toHaveLength(5)
    expect(evaluate('9c 9d 9h 2s 2c 2d Ac').category).toBe('full-house')
    expect(evaluate('9c 9d 9h 2s 2c 2d Ac').tiebreak).toEqual([9, 2])
  })

  it('breaks ties with kickers and detects split pots', () => {
    expect(comparePokerHands(evaluate('Ac Ad Kh 7s 3c'), evaluate('As Ah Qh 7d 3d'))).toBeGreaterThan(0)
    expect(comparePokerHands(evaluate('Kc Kd 4h 4s 9c'), evaluate('Kh Ks 3h 3s Ac'))).toBeGreaterThan(0)
    expect(comparePokerHands(evaluate('Ac Ad Kh 7s 3c'), evaluate('As Ah Kd 7d 3d'))).toBe(0)
    const values = {
      ana: evaluate('Ac Kd Qh Js 9c 2d 3h'),
      beto: evaluate('As Kh Qd Jc 9h 2s 3s'),
      carla: evaluate('Ac Kd Qh Js 8c 2d 3h'),
    }
    expect(bestPokerHands(values, ['ana', 'beto', 'carla'])).toEqual(['ana', 'beto'])
  })
})

describe('fast poker hand score', () => {
  it('orders random hands exactly like the full evaluation', () => {
    let seed = 11
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    for (let round = 0; round < 3000; round += 1) {
      const deck = shufflePokerCards(createAmericanDeck(), random)
      const first = deck.slice(0, 7)
      const second = [...deck.slice(7, 9), ...first.slice(2)]
      const byValue = Math.sign(comparePokerHands(evaluatePokerHand(first), evaluatePokerHand(second)))
      expect(Math.sign(pokerHandScore(first) - pokerHandScore(second))).toBe(byValue)
    }
  })
})

describe('short deck', () => {
  it('deals 36 cards from 6 to ace', () => {
    const deck = createAmericanDeck(true)
    expect(deck).toHaveLength(36)
    expect(deck.every((card) => card.rank >= 6)).toBe(true)
  })

  it('ranks three of a kind over a straight and a flush over a full house', () => {
    const trips = evaluatePokerHand(cards('9s 9h 9d Kc 7s'), true)
    const straight = evaluatePokerHand(cards('6s 7h 8d 9c Ts'), true)
    const flush = evaluatePokerHand(cards('6h 8h Th Qh Ah'), true)
    const full = evaluatePokerHand(cards('Js Jh Jd 7c 7s'), true)
    expect(comparePokerHands(trips, straight, true)).toBeGreaterThan(0)
    expect(comparePokerHands(flush, full, true)).toBeGreaterThan(0)
    expect(comparePokerHands(trips, straight)).toBeLessThan(0)
  })

  it('counts A-6-7-8-9 as the lowest straight', () => {
    const wheel = evaluatePokerHand(cards('As 6h 7d 8c 9s'), true)
    expect(wheel.category).toBe('straight')
    expect(wheel.tiebreak).toEqual([9])
    expect(evaluatePokerHand(cards('As 6h 7d 8c 9s')).category).toBe('high-card')
    expect(pokerHandScore(cards('As 6h 7d 8c 9s Kc Kd'), true)).toBeGreaterThan(pokerHandScore(cards('Ks Kh 7d 8c 2s Qc Jd'), true))
  })
})

describe('Omaha', () => {
  it('uses exactly two hole cards and three from the board', () => {
    // Cuatro picas en la mesa y solo una en la mano: en Omaha no es color.
    const value = playerHandValue(cards('As Kh 2c 3d'), cards('Qs Js Ts 9s 4h'), { omaha: true })!
    expect(value.category).toBe('straight')
    expect(playerHandValue(cards('As Kh'), cards('Qs Js Ts 9s 4h'))!.category).toBe('flush')
  })

  it('finds the best low of 8 or less with two hole cards, and none without', () => {
    expect(omahaLowValue(cards('Ac 2d Kh Ks'), cards('3s 7h 8d Qc Jc'))).toEqual([8, 7, 3, 2, 1])
    expect(omahaLowValue(cards('Ac Kd Kh Ks'), cards('3s 7h 8d 2c 4c'))).toBeNull()
    const lows = { ana: [8, 7, 3, 2, 1], beto: [6, 5, 4, 2, 1], carla: null }
    expect(bestLowHands(lows, ['ana', 'beto', 'carla'])).toEqual(['beto'])
    expect(bestLowHands({ carla: null }, ['carla'])).toEqual([])
  })
})
