import { describe, expect, it } from 'vitest'
import { briscaPoints, startBrisca, winningPlay, type BriscaState } from './brisca'
import { chooseBriscaPlay } from './briscaBot'
import { captureOptions, escobaValue, startEscoba, sumOf, type EscobaState } from './escoba'
import { chooseEscobaPlay } from './escobaBot'
import { legalCardsFor, songPoints } from './tute'
import { emptyTable, legalCinquilloCards, placeCard, startCinquillo, type CinquilloState } from './cinquillo'
import { chooseCinquilloPlay } from './cinquilloBot'
import { handTotal, isBust, startSiete } from './sieteYMedio'
import { chooseSietePlay } from './sieteYMedioBot'
import { hasJuego } from './musScore'
import { bestDiscard } from './chinchonBot'
import { bestArrangement, cardPoints, closingArrangement, CLOSE_BONUS, isValidMeld, type ChinchonCard } from './chinchon'
import { completeLesson, gameProgress, isCorrectChoice, LEARN_GAMES, lessonKey, LESSONS, readLearnProgress, type LessonStep } from './learn'
import type { PokerCard } from './pokerCards'
import { comparePokerHands, evaluatePokerHand, playerHandValue } from './pokerHands'
import { challengeCount, slapReason } from './ratscrew'

const cardOf = <C,>(step: LessonStep<C>, id: string): C => step.choices.find((choice) => choice.id === id)!.cards![0]
const rowOf = <C,>(step: LessonStep<C>, id: string): C[] => step.rows.find((row) => row.id === id)!.cards
const handOf = (step: LessonStep<ChinchonCard>) => step.choices.map((choice) => choice.cards![0])

describe('lessons', () => {
  it('have unique ids and an answer among the choices of every question', () => {
    for (const game of LEARN_GAMES) {
      const lessons = LESSONS[game] as { id: string; steps: LessonStep<unknown>[] }[]
      expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(lessons.length)
      for (const lesson of lessons) {
        expect(new Set(lesson.steps.map((step) => step.id)).size).toBe(lesson.steps.length)
        for (const step of lesson.steps) {
          if (step.choices.length === 0) {
            expect(step.answer).toBeUndefined()
            continue
          }
          expect(new Set(step.choices.map((choice) => choice.id)).size).toBe(step.choices.length)
          expect(step.choices.some((choice) => choice.id === step.answer)).toBe(true)
          expect(step.rule).toBeDefined()
        }
      }
    }
  })

  it('only accept the right choice', () => {
    const step = LESSONS.chinchon[1].steps[0]
    expect(isCorrectChoice(step, step.answer!)).toBe(true)
    expect(isCorrectChoice(step, 'oros-6')).toBe(false)
    expect(isCorrectChoice({ answer: undefined }, 'anything')).toBe(false)
  })

  it('agree with the Chinchón rules', () => {
    for (const step of LESSONS.chinchon.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'meld') {
        const table = rowOf(step, 'hand')
        for (const choice of step.choices) expect(isValidMeld([...table, choice.cards![0]])).toBe(choice.id === step.answer)
      }
      if (step.rule === 'max-points') {
        const best = Math.max(...handOf(step).map(cardPoints))
        expect(cardPoints(cardOf(step, step.answer!))).toBe(best)
        expect(handOf(step).filter((card) => cardPoints(card) === best)).toHaveLength(1)
      }
      if (step.rule === 'draw') {
        const hand = rowOf(step, 'hand')
        const top = rowOf(step, 'discard')[0]
        // Coger la carta sirve si no es la que se volvería a tirar, y deja menos puntos que la mano de antes.
        const useful = bestDiscard([...hand, top]).cardId !== top.id && bestDiscard([...hand, top]).score < bestArrangement(hand).points
        expect(step.answer).toBe(useful ? 'draw-discard' : 'draw-deck')
      }
      if (step.rule === 'best-discard') {
        const best = bestDiscard(handOf(step))
        expect(best.close).toBe(false)
        expect(best.cardId).toBe(step.answer)
      }
      if (step.rule === 'close') {
        const hand = handOf(step)
        for (const card of hand) {
          const closes = closingArrangement(hand.filter((other) => other.id !== card.id)) !== null
          expect(closes).toBe(card.id === step.answer)
        }
      }
      if (step.rule === 'close-bonus') expect(step.answer).toBe(String(CLOSE_BONUS))
    }
  })

  it('agree with the poker hand rankings', () => {
    for (const step of LESSONS.poker.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'category') expect(playerHandValue(rowOf(step, 'hole'), rowOf(step, 'board'))?.category).toBe(step.answer)
      if (step.rule === 'compare') {
        const [a, b] = step.choices.map((choice) => evaluatePokerHand(choice.cards as PokerCard[]))
        const result = comparePokerHands(a, b)
        expect(result).not.toBe(0)
        expect(step.answer).toBe(result > 0 ? 'a' : 'b')
      }
    }
  })

  it('agree with the Egyptian Ratscrew rules', () => {
    for (const step of LESSONS.ratscrew.flatMap((lesson) => lesson.steps)) {
      const pile = step.rows.find((row) => row.id === 'pile')?.cards ?? []
      if (step.rule === 'challenge') expect(Number(step.answer)).toBe(challengeCount(pile[pile.length - 1]))
      if (step.rule === 'slap') expect(step.answer).toBe(slapReason(pile) ? 'slap' : 'wait')
    }
  })
})

describe('learn progress', () => {
  it('keeps only known lessons, without repeats', () => {
    expect(readLearnProgress(['chinchon/melds', 'chinchon/melds', 'poker/nope', 3, 'ratscrew/slap'])).toEqual(['chinchon/melds', 'ratscrew/slap'])
    expect(readLearnProgress('chinchon/melds')).toEqual([])
    expect(readLearnProgress(null)).toEqual([])
  })

  it('marks lessons as done once and counts them per game', () => {
    const once = completeLesson([], lessonKey('poker', 'ranking'))
    expect(completeLesson(once, lessonKey('poker', 'ranking'))).toEqual(['poker/ranking'])
    expect(gameProgress(once, 'poker')).toEqual({ done: 1, total: LESSONS.poker.length })
    expect(gameProgress(once, 'chinchon')).toEqual({ done: 0, total: LESSONS.chinchon.length })
  })
})

describe('brisca lessons', () => {
  const asState = (step: LessonStep<ChinchonCard>): BriscaState => {
    const started = startBrisca([{ id: 'me', name: 'Yo' }, { id: 'rival', name: 'Rival', bot: true }], () => 0.3)
    if (!started.ok) throw new Error(started.error)
    const trump = rowOf(step, 'trump')[0]
    return {
      ...started.state,
      hands: { me: step.choices.map((choice) => choice.cards![0]), rival: [] },
      deck: [{ id: 'oros-5', suit: 'oros', rank: 5 }, trump],
      trumpSuit: trump.suit as BriscaState['trumpSuit'],
      trick: rowOf(step, 'trick').map((card) => ({ playerId: 'rival', card })),
      activePlayerId: 'me',
    }
  }

  it('agree with the Brisca rules and the bot', () => {
    for (const step of LESSONS.brisca.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'brisca-points') {
        const best = Math.max(...handOf(step).map(briscaPoints))
        expect(briscaPoints(cardOf(step, step.answer!))).toBe(best)
        expect(handOf(step).filter((card) => briscaPoints(card) === best)).toHaveLength(1)
      }
      if (step.rule === 'brisca-trick') {
        const trump = rowOf(step, 'trump')[0].suit as BriscaState['trumpSuit']
        const trick = rowOf(step, 'trick').map((card) => ({ playerId: 'rival', card }))
        for (const choice of step.choices) {
          expect(winningPlay([...trick, { playerId: 'me', card: choice.cards![0] }], trump)?.playerId === 'me').toBe(choice.id === step.answer)
        }
      }
      if (step.rule === 'brisca-bot') expect(chooseBriscaPlay(asState(step), 'me')?.card?.id).toBe(step.answer)
    }
  })
})

describe('escoba lessons', () => {
  const asState = (step: LessonStep<ChinchonCard>): EscobaState => {
    const started = startEscoba([{ id: 'me', name: 'Yo' }, { id: 'rival', name: 'Rival', bot: true }], () => 0.3)
    if (!started.ok) throw new Error(started.error)
    return { ...started.state, hands: { me: handOf(step), rival: [] }, table: rowOf(step, 'table'), activePlayerId: 'me' }
  }

  it('agree with the Escoba rules and the bot', () => {
    for (const step of LESSONS.escoba.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'escoba-value') {
        const value = escobaValue(rowOf(step, 'card')[0])
        for (const choice of step.choices) expect(Number(choice.label) === value).toBe(choice.id === step.answer)
      }
      if (step.rule === 'escoba-capture') {
        const played = rowOf(step, 'card')[0]
        expect(captureOptions(rowOf(step, 'table'), played)).toHaveLength(1)
        for (const choice of step.choices) expect(sumOf(choice.cards!) + escobaValue(played) === 15).toBe(choice.id === step.answer)
      }
      if (step.rule === 'escoba-sweep') {
        const table = sumOf(rowOf(step, 'table'))
        for (const choice of step.choices) expect(table + escobaValue(choice.cards![0]) === 15).toBe(choice.id === step.answer)
      }
      if (step.rule === 'escoba-bot') expect(chooseEscobaPlay(asState(step), 'me')?.card.id).toBe(step.answer)
    }
  })
})

describe('tute lessons', () => {
  it('agree with the Tute rules', () => {
    for (const step of LESSONS.tute.flatMap((lesson) => lesson.steps)) {
      const trump = step.rows.find((row) => row.id === 'trump')?.cards[0].suit as BriscaState['trumpSuit']
      if (step.rule === 'tute-sing') {
        const valid = (cards: ChinchonCard[]) => cards[0].suit === cards[1].suit && cards.map((card) => card.rank).sort().join() === '11,12'
        const best = Math.max(...step.choices.filter((choice) => valid(choice.cards!)).map((choice) => songPoints(choice.cards![0].suit as BriscaState['trumpSuit'], trump)))
        for (const choice of step.choices) {
          expect(valid(choice.cards!) && songPoints(choice.cards![0].suit as BriscaState['trumpSuit'], trump) === best).toBe(choice.id === step.answer)
        }
      }
      if (step.rule === 'tute-follow') {
        const trick = rowOf(step, 'trick').map((card) => ({ playerId: 'rival', card }))
        expect(legalCardsFor(handOf(step), { trick, trumpSuit: trump, deckCount: 0 }).map((card) => card.id)).toEqual([step.answer])
      }
    }
  })
})

describe('cinquillo lessons', () => {
  it('agree with the Cinquillo rules and the bot', () => {
    for (const step of LESSONS.cinquillo.flatMap((lesson) => lesson.steps)) {
      if (!step.rule) continue
      const table = rowOf(step, 'table').reduce(placeCard, emptyTable())
      if (step.rule === 'cinquillo-legal') expect(legalCinquilloCards(handOf(step), table).map((card) => card.id)).toEqual([step.answer])
      if (step.rule === 'cinquillo-bot') {
        const started = startCinquillo([{ id: 'me', name: 'Yo' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], () => 0.3)
        if (!started.ok) throw new Error(started.error)
        const state: CinquilloState = { ...started.state, hands: { me: handOf(step), b: [], c: [] }, table, activePlayerId: 'me' }
        expect(chooseCinquilloPlay(state, 'me')?.card?.id).toBe(step.answer)
      }
    }
  })
})

describe('siete y medio lessons', () => {
  it('agree with the rules and the bot', () => {
    for (const step of LESSONS.sieteymedio.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'siete-value') {
        for (const choice of step.choices) expect(Number(choice.id.replace('halves-', '')) === handTotal(rowOf(step, 'hand'))).toBe(choice.id === step.answer)
      }
      if (step.rule === 'siete-bust') for (const choice of step.choices) expect(isBust(choice.cards!)).toBe(choice.id === step.answer)
      if (step.rule === 'siete-bot') {
        const started = startSiete([{ id: 'me', name: 'Yo' }], () => 0.3)
        if (!started.ok) throw new Error(started.error)
        expect(chooseSietePlay({ ...started.state, hands: { me: rowOf(step, 'hand') } }, 'me')?.action.type).toBe(step.answer)
      }
    }
  })
})

describe('mus lessons', () => {
  it('agree with the juego count', () => {
    for (const step of LESSONS.mus.flatMap((lesson) => lesson.steps)) {
      if (step.rule === 'mus-juego') for (const choice of step.choices) expect(hasJuego(choice.cards!)).toBe(choice.id === step.answer)
    }
  })
})
