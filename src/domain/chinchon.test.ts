import { describe, expect, it } from 'vitest'
import {
  arrangementWithFixedMelds,
  manualArrangement,
  bestArrangement,
  canPinJoker,
  closingArrangement,
  closingPoints,
  createSpanishDeck,
  extendMeld,
  isChinchon,
  meldsWithCard,
  jokerEndOptions,
  jokerSuitOptions,
  layOffJokerEnds,
  orderedMeldCards,
  placeMeld,
  preferredClosingArrangement,
  isValidMeld,
  minimumUnmatchedPoints,
  type ChinchonCard,
} from './chinchon'

const card = (suit: ChinchonCard['suit'], rank: number): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })
const joker = (index = 1): ChinchonCard => ({ id: `comodin-${index}`, suit: 'comodin', rank: 0 })

describe('Chinchón deck', () => {
  it('has the 40 Spanish cards plus two jokers', () => {
    const deck = createSpanishDeck()
    expect(deck).toHaveLength(42)
    expect(deck.filter((item) => item.suit === 'comodin')).toHaveLength(2)
    expect(deck.some((item) => item.rank === 8 || item.rank === 9)).toBe(false)
    expect(new Set(deck.map((item) => item.id)).size).toBe(42)
  })
})

describe('Chinchón melds', () => {
  it('accepts groups of the same rank and runs of the same suit', () => {
    expect(isValidMeld([card('oros', 5), card('copas', 5), card('bastos', 5)])).toBe(true)
    expect(isValidMeld([card('oros', 3), card('oros', 4), card('oros', 5)])).toBe(true)
    expect(isValidMeld([card('oros', 3), card('copas', 4), card('oros', 5)])).toBe(false)
    expect(isValidMeld([card('oros', 3), card('oros', 4)])).toBe(false)
  })

  it('treats 7 and sota as consecutive', () => {
    expect(isValidMeld([card('espadas', 6), card('espadas', 7), card('espadas', 10)])).toBe(true)
    expect(isValidMeld([card('espadas', 7), card('espadas', 10), card('espadas', 11)])).toBe(true)
  })

  it('lets one joker fill a gap or extend a meld', () => {
    expect(isValidMeld([card('copas', 2), joker(), card('copas', 4)])).toBe(true)
    expect(isValidMeld([card('copas', 2), card('copas', 3), joker()])).toBe(true)
    expect(isValidMeld([card('copas', 7), card('bastos', 7), joker()])).toBe(true)
    expect(isValidMeld([card('copas', 2), joker(), card('copas', 6)])).toBe(false)
  })

  it('accepts both jokers in the same meld with at least one real card', () => {
    expect(isValidMeld([card('copas', 2), joker(), joker(2)])).toBe(true)
    expect(isValidMeld([card('copas', 2), joker(), joker(2), card('copas', 5)])).toBe(true)
    expect(isValidMeld([card('copas', 2), joker(), joker(2), card('copas', 6)])).toBe(false)
    expect(isValidMeld([card('oros', 5), card('copas', 5), joker(), joker(2)])).toBe(true)
    expect(isValidMeld([card('oros', 5), card('copas', 5), card('espadas', 5), joker(), joker(2)])).toBe(false)
  })

  it('places a lone real card with both jokers as a group with two suits taken', () => {
    const placed = placeMeld([card('oros', 5), joker(), joker(2)], 'low', 'bastos')!
    expect(placed).toMatchObject({ kind: 'group', rank: 5, jokerSuits: ['bastos', 'copas'] })
    expect(extendMeld(placed, card('espadas', 5))).not.toBeNull()
    expect(extendMeld(placed, card('copas', 5))).toBeNull()
  })

  it('puts two spare jokers on the chosen end of a run, overflowing to the other', () => {
    const run = [card('oros', 2), card('oros', 3), joker(), joker(2)]
    expect(orderedMeldCards(placeMeld(run, 'high')!).map((item) => item.as)).toEqual([null, null, 4, 5])
    expect(orderedMeldCards(placeMeld(run, 'low')!).map((item) => item.as)).toEqual([1, null, null, 4])
  })

  it('handles a run where one joker fills a gap and the other extends it', () => {
    const run = [card('bastos', 4), joker(), card('bastos', 6), joker(2)]
    expect(orderedMeldCards(placeMeld(run, 'high')!).map((item) => item.as)).toEqual([null, 5, null, 7])
  })

  it('validates laying a card off on an existing meld', () => {
    const run = placeMeld([card('bastos', 4), card('bastos', 5), card('bastos', 6)])!
    expect(extendMeld(run, card('bastos', 7))).not.toBeNull()
    expect(extendMeld(run, card('bastos', 3))).not.toBeNull()
    expect(extendMeld(run, card('oros', 7))).toBeNull()
    expect(extendMeld(run, card('bastos', 10))).toBeNull()

    const group = placeMeld([card('oros', 5), card('copas', 5), card('bastos', 5)])!
    expect(extendMeld(group, card('espadas', 5))).not.toBeNull()
    expect(extendMeld(group, card('espadas', 6))).toBeNull()
  })
})

describe('Chinchón jokers keep their position once placed', () => {
  const sevenSota = [joker(), card('oros', 7), card('oros', 10)]

  it('lets the closer choose which end an edge joker takes', () => {
    expect(jokerEndOptions(sevenSota)).toEqual(['low', 'high'])
    expect(orderedMeldCards(placeMeld(sevenSota, 'low')!).map((item) => item.as)).toEqual([6, null, null])
    expect(orderedMeldCards(placeMeld(sevenSota, 'high')!).map((item) => item.as)).toEqual([null, null, 11])
  })

  it('does not let a king join when the joker stands for a 6 before 7 and sota', () => {
    const asSix = placeMeld(sevenSota, 'low')!
    expect(extendMeld(asSix, card('oros', 12))).toBeNull()
    expect(extendMeld(asSix, card('oros', 11))).not.toBeNull()
    expect(extendMeld(asSix, card('oros', 5))).not.toBeNull()

    const asCaballo = placeMeld(sevenSota, 'high')!
    expect(extendMeld(asCaballo, card('oros', 12))).not.toBeNull()
    expect(extendMeld(asCaballo, card('oros', 6))).not.toBeNull()
  })

  it('fixes a joker that fills a gap without asking', () => {
    const gap = [card('copas', 2), joker(), card('copas', 4)]
    expect(jokerEndOptions(gap)).toEqual([])
    expect(orderedMeldCards(placeMeld(gap)!).map((item) => item.as)).toEqual([null, 3, null])
  })

  it('lays a joker off on the chosen end of a run', () => {
    const run = placeMeld([card('bastos', 4), card('bastos', 5), card('bastos', 6)])!
    expect(layOffJokerEnds(run)).toEqual([{ end: 'low', rank: 3 }, { end: 'high', rank: 7 }])
    expect(orderedMeldCards(extendMeld(run, joker(), 'low')!).map((item) => item.as)).toEqual([3, null, null, null])
    expect(orderedMeldCards(extendMeld(run, joker())!).map((item) => item.as)).toEqual([null, null, null, 7])
  })

  it('lets the second joker be laid off on a meld that already has one', () => {
    const withJoker = placeMeld([card('copas', 2), joker(), card('copas', 4)])!
    const both = extendMeld(withJoker, joker(2))
    expect(both).not.toBeNull()
    expect(orderedMeldCards(both!).map((item) => item.as)).toEqual([null, 3, null, 5])
    const group = placeMeld([card('oros', 4), card('copas', 4), joker()], 'low', 'espadas')!
    expect(extendMeld(group, joker(2))).toMatchObject({ jokerSuits: ['espadas', 'bastos'] })
  })

  it('fixes the suit a joker stands for in a group, so only the other suit can be laid off', () => {
    const fours = [card('oros', 4), card('copas', 4), joker()]
    expect(jokerSuitOptions(fours)).toEqual(['espadas', 'bastos'])
    const asSwords = placeMeld(fours, 'low', 'espadas')!
    expect(orderedMeldCards(asSwords)[2]).toMatchObject({ as: 4, asSuit: 'espadas' })
    expect(extendMeld(asSwords, card('espadas', 4))).toBeNull()
    expect(extendMeld(asSwords, card('bastos', 4))).not.toBeNull()
    // Un palo que ya está en el grupo no vale: se usa el primero libre.
    expect(placeMeld(fours, 'low', 'oros')).toMatchObject({ jokerSuit: 'espadas' })
    // Un comodín ligado a un trío representa el palo que falta.
    expect(extendMeld(placeMeld([card('oros', 7), card('copas', 7), card('bastos', 7)])!, joker())).toMatchObject({ jokerSuit: 'espadas' })
  })
})

describe('Chinchón hand evaluation', () => {
  it('finds the arrangement with the fewest loose points', () => {
    const hand = [card('oros', 1), card('oros', 2), card('oros', 3), card('copas', 3), card('bastos', 3), card('espadas', 12), card('copas', 11)]
    // 1-2-3 de oros deja sueltos 3+3+10+10; el trío de treses deja 1+2+10+10.
    expect(minimumUnmatchedPoints(hand)).toBe(23)
  })

  it('counts a loose joker as 25 points', () => {
    expect(minimumUnmatchedPoints([joker(), card('oros', 1)])).toBe(26)
  })

  it('allows closing with at most one loose card worth 5 or less, never a joker', () => {
    const base = [card('oros', 1), card('oros', 2), card('oros', 3), card('copas', 7), card('bastos', 7), card('espadas', 7)]
    expect(closingArrangement([...base, card('copas', 5)])?.points).toBe(5)
    expect(closingArrangement([...base, card('copas', 6)])).toBeNull()
    expect(closingArrangement([...base, joker()])?.loose).toEqual([])
    expect(closingArrangement([...base.slice(0, 5), card('copas', 1), card('copas', 2)])).toBeNull()
  })

  it('lets the player choose which cards the joker goes with', () => {
    const hand = [card('oros', 11), card('copas', 11), joker(), card('espadas', 4), card('espadas', 6), card('bastos', 1)]
    const jokerMeld = (pins = {}) => bestArrangement(hand, pins).melds.find((meld) => meld.some((item) => item.suit === 'comodin'))
    // Por sí solo, el comodín va con los caballos porque deja menos puntos sueltos.
    expect(jokerMeld()?.map((item) => item.id)).toContain('oros-11')
    const withRun = bestArrangement(hand, { 'comodin-1': 'espadas-6' })
    expect(withRun.melds[0].map((item) => item.id).sort()).toEqual(['comodin-1', 'espadas-4', 'espadas-6'])
    expect(withRun.points).toBe(21)
    expect(canPinJoker(hand, 'comodin-1', 'espadas-4')).toBe(true)
    expect(canPinJoker(hand, 'comodin-1', 'bastos-1')).toBe(false)
    // Un anclaje imposible se ignora y vuelve el mejor reparto.
    expect(bestArrangement(hand, { 'comodin-1': 'bastos-1' }).points).toBe(11)
  })

  it('closes with the joker where the player put it when that still closes', () => {
    const hand = [card('espadas', 4), card('espadas', 5), card('espadas', 6), joker(), card('oros', 7), card('copas', 7), card('bastos', 7)]
    const withSevens = closingArrangement(hand, { 'comodin-1': 'oros-7' })
    expect(withSevens?.melds.find((meld) => meld.some((item) => item.id === 'oros-7'))).toHaveLength(4)
    const withRun = closingArrangement(hand, { 'comodin-1': 'espadas-5' })
    expect(withRun?.melds.find((meld) => meld.some((item) => item.id === 'espadas-5'))).toHaveLength(4)
    expect(withRun?.loose).toEqual([])
  })

  it('keeps long runs together instead of splitting them', () => {
    const oros = (rank: number) => card('oros', rank)
    const six = bestArrangement([1, 2, 3, 4, 5, 6].map(oros).concat(card('copas', 12)))
    expect(six.melds.map((meld) => meld.length)).toEqual([6])
    // Rey, caballo, comodín, sota, 7, 6 y 5: una sola escalera con el comodín como 4, no dos con la sota repetida.
    const hand = [oros(12), oros(11), joker(), oros(10), oros(7), oros(6), oros(5)]
    const closing = closingArrangement(hand)
    expect(closing?.melds).toHaveLength(1)
    expect(orderedMeldCards(placeMeld(closing!.melds[0])!).find((slot) => slot.as !== null)?.as).toBe(4)
    expect(closingPoints(hand, closing!)).toBe(-10)
  })

  it('scores -10 for a full close and -50 for a natural chinchón', () => {
    const full = [card('oros', 1), card('oros', 2), card('oros', 3), card('copas', 7), card('bastos', 7), card('espadas', 7), card('oros', 7)]
    expect(closingPoints(full, bestArrangement(full))).toBe(-10)

    const chinchon = [1, 2, 3, 4, 5, 6, 7].map((rank) => card('espadas', rank))
    expect(isChinchon(chinchon)).toBe(true)
    expect(closingPoints(chinchon, bestArrangement(chinchon))).toBe(-50)

    const withJoker = [card('espadas', 1), card('espadas', 2), joker(), card('espadas', 4), card('espadas', 5), card('espadas', 6), card('espadas', 7)]
    expect(isChinchon(withJoker)).toBe(false)
    expect(closingPoints(withJoker, bestArrangement(withJoker))).toBe(-10)
  })
})

describe('Chinchón melds fixed by the player', () => {
  // 7 de oros, copas y espadas ya ligados en trío, más el 5 y el 6 de oros.
  const hand = [card('oros', 7), card('copas', 7), card('espadas', 7), card('oros', 5), card('oros', 6), card('bastos', 1), card('copas', 2)]

  it('groups the trio on its own because it leaves fewer loose points', () => {
    const arrangement = bestArrangement(hand)
    expect(arrangement.melds.map((meld) => meld.map((item) => item.id).sort())).toEqual([['copas-7', 'espadas-7', 'oros-7']])
  })

  it('keeps the run the player chooses and arranges the rest', () => {
    const arrangement = arrangementWithFixedMelds(hand, [['oros-5', 'oros-6', 'oros-7']])
    expect(arrangement.melds.map((meld) => meld.map((item) => item.id))).toEqual([['oros-5', 'oros-6', 'oros-7']])
    expect(arrangement.loose.map((item) => item.id).sort()).toEqual(['bastos-1', 'copas-2', 'copas-7', 'espadas-7'])
    expect(arrangement.points).toBe(17)
  })

  it('lists every combination a card can be tied to, longest first', () => {
    const ids = (melds: ChinchonCard[][]) => melds.map((meld) => meld.map((item) => item.id).sort().join(' '))
    expect(ids(meldsWithCard(hand, 'oros-7'))).toEqual(['copas-7 espadas-7 oros-7', 'oros-5 oros-6 oros-7'])
    expect(ids(meldsWithCard(hand, 'oros-5'))).toEqual(['oros-5 oros-6 oros-7'])
    expect(meldsWithCard(hand, 'bastos-1')).toEqual([])
    expect(meldsWithCard(hand, 'oros-12')).toEqual([])
  })

  it('ignores invalid, repeated or missing fixed melds', () => {
    const arrangement = arrangementWithFixedMelds(hand, [
      ['oros-5', 'oros-6', 'bastos-1'],
      ['oros-5', 'oros-6', 'oros-7'],
      ['oros-7', 'copas-7', 'espadas-7'],
      ['oros-1', 'oros-2', 'oros-3'],
    ])
    expect(arrangement.melds.map((meld) => meld.map((item) => item.id))).toEqual([['oros-5', 'oros-6', 'oros-7']])
  })
})

describe('Chinchón closing with the melds the player fixed', () => {
  // Al cerrar quedan 777 y 5-6-7 de oros posibles; con el 1 de bastos suelto cierra igual de bien de las dos formas.
  const hand = [card('oros', 7), card('copas', 7), card('espadas', 7), card('bastos', 7), card('oros', 5), card('oros', 6), card('bastos', 1)]

  it('lays out the fixed run when it scores as well as the best closing', () => {
    const preferred = preferredClosingArrangement(hand, [['oros-5', 'oros-6', 'oros-7']])!
    expect(preferred.melds.map((meld) => meld.map((item) => item.id))).toContainEqual(['oros-5', 'oros-6', 'oros-7'])
    expect(closingPoints(hand, preferred)).toBe(closingPoints(hand, closingArrangement(hand)!))
  })

  it('keeps the best closing when the fixed melds would score worse or cannot close', () => {
    // Con el trío fijado, el 5 y el 6 quedarían sueltos: no se puede cerrar así.
    const fallback = preferredClosingArrangement(hand, [['oros-7', 'copas-7', 'espadas-7']])!
    expect(fallback.loose.length).toBeLessThanOrEqual(1)
    expect(preferredClosingArrangement(hand, [])).toEqual(closingArrangement(hand))
  })
})

describe('manualArrangement', () => {
  it('only groups the combinations the player tied and leaves everything else loose', () => {
    const hand = [card('oros', 5), card('oros', 6), card('oros', 7), card('copas', 12), card('espadas', 12), card('bastos', 12), card('copas', 2)]
    const arrangement = manualArrangement(hand, [['oros-5', 'oros-6', 'oros-7']])
    expect(arrangement.melds.map((meld) => meld.map((item) => item.id))).toEqual([['oros-5', 'oros-6', 'oros-7']])
    expect(arrangement.loose.map((item) => item.id)).toEqual(['copas-12', 'espadas-12', 'bastos-12', 'copas-2'])
    expect(arrangement.points).toBe(10 + 10 + 10 + 2)
  })

  it('keeps a tied joker where the player put it, even if another combination would leave fewer points', () => {
    const hand = [card('oros', 5), card('oros', 6), joker(), card('copas', 12), card('espadas', 12)]
    const arrangement = manualArrangement(hand, [['oros-5', 'oros-6', 'comodin-1']])
    expect(arrangement.melds).toHaveLength(1)
    expect(arrangement.melds[0].map((item) => item.id)).toContain('comodin-1')
    expect(arrangement.loose.map((item) => item.id)).toEqual(['copas-12', 'espadas-12'])
  })

  it('ignores tied combinations that are no longer valid', () => {
    const hand = [card('oros', 5), card('oros', 6), card('copas', 2)]
    expect(manualArrangement(hand, [['oros-5', 'oros-6', 'oros-7']]).melds).toEqual([])
  })
})
