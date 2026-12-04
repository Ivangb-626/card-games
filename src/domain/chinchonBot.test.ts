import { describe, expect, it } from 'vitest'
import type { ChinchonCard } from './chinchon'
import { bestDiscard, nextChinchonBotAction } from './chinchonBot'
import {
  applyDigitalAction,
  requiredNextRoundReady,
  startDigitalGame,
  type DigitalChinchonState,
  type DigitalResult,
  type DigitalSeat,
} from './digitalChinchon'

const card = (suit: ChinchonCard['suit'], rank: number): ChinchonCard => ({ id: `${suit}-${rank}`, suit, rank })
const cards = (spec: string): ChinchonCard[] => spec.split(' ').map((item) => {
  const [suit, rank] = item.split('-')
  return card(suit as ChinchonCard['suit'], Number(rank))
})

const seats: DigitalSeat[] = [
  { id: 'host', name: 'Ana' },
  { id: 'bot', name: 'Bot 1', bot: true },
]

function seededRandom(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function unwrap(result: DigitalResult): DigitalChinchonState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

/** Partida con el turno del bot y su mano y el descarte fijados. */
function botTurn(hand: string, discardTop: string, extra: Partial<DigitalChinchonState> = {}): DigitalChinchonState {
  const state = unwrap(startDigitalGame(seats, 'host', seededRandom()))
  return {
    ...state,
    activePlayerId: 'bot',
    hasDrawn: false,
    hands: { ...state.hands, bot: cards(hand) },
    discard: cards(discardTop),
    turnsCompleted: state.turnOrder.length,
    ...extra,
  }
}

/** Aplica jugadas de bot hasta que no le toque, como haría la Edge Function con cada aviso de la mesa. */
function runBots(state: DigitalChinchonState, limit = 20): DigitalChinchonState {
  let next = state
  for (let step = 0; step < limit; step += 1) {
    const move = nextChinchonBotAction(next)
    if (!move) return next
    next = unwrap(applyDigitalAction(next, move.botId, move.action, seededRandom(step + 3)))
  }
  return next
}

describe('chinchón bot discards', () => {
  it('discards the card that leaves the fewest loose points', () => {
    const choice = bestDiscard(cards('oros-1 oros-2 oros-3 copas-4 espadas-4 espadas-12 bastos-7 copas-5'))
    expect(choice.close).toBe(false)
    expect(choice.cardId).toBe('espadas-12')
  })

  it('closes when it can, picking the closing that scores best', () => {
    // Dos escaleras de 3 y una de 2… con el 4 de oros cierra con -10.
    const choice = bestDiscard(cards('oros-1 oros-2 oros-3 oros-4 copas-5 copas-6 copas-7 bastos-12'))
    expect(choice).toMatchObject({ close: true, cardId: 'bastos-12' })
  })
})

describe('chinchón bot turns', () => {
  it('takes the visible discard when it completes a combination', () => {
    const state = botTurn('oros-1 oros-2 copas-5 copas-6 copas-7 espadas-12 bastos-11', 'oros-3')
    expect(nextChinchonBotAction(state)).toEqual({ botId: 'bot', action: { type: 'draw-discard' } })
  })

  it('draws from the deck when the discard does not help', () => {
    const state = botTurn('oros-1 oros-2 oros-3 copas-5 copas-6 copas-7 bastos-1', 'espadas-12')
    expect(nextChinchonBotAction(state)).toEqual({ botId: 'bot', action: { type: 'draw-deck' } })
  })

  it('plays a whole turn: draws and then discards or closes', () => {
    const state = botTurn('oros-1 oros-2 copas-5 copas-6 copas-7 espadas-12 bastos-11', 'oros-3')
    const after = runBots(state)
    expect(after.activePlayerId === 'host' || after.phase !== 'playing').toBe(true)
    expect(after.hands.bot).toHaveLength(7)
    expect(after.hands.bot.map((item) => item.id)).toContain('oros-3')
  })

  it('does not close during the first lap of the round', () => {
    const state = botTurn('oros-1 oros-2 oros-3 oros-4 copas-5 copas-6 copas-7', 'bastos-12', { turnsCompleted: 0, hasDrawn: true })
    const ready = { ...state, hands: { ...state.hands, bot: [...state.hands.bot, card('bastos', 12)] } }
    expect(nextChinchonBotAction(ready)).toEqual({ botId: 'bot', action: { type: 'discard', cardId: 'bastos-12' } })
    expect(nextChinchonBotAction({ ...ready, turnsCompleted: 2 })).toEqual({ botId: 'bot', action: { type: 'close', cardId: 'bastos-12' } })
  })

  it('does nothing when it is not a bot turn', () => {
    const state = botTurn('oros-1 oros-2 oros-3 copas-5 copas-6 copas-7 bastos-1', 'espadas-12', { activePlayerId: 'host' })
    expect(nextChinchonBotAction(state)).toBeNull()
  })
})

describe('chinchón bot after a closing', () => {
  it('lays off the cards that lower its points and then says it is ready', () => {
    let state = botTurn('oros-1 oros-2 oros-3 copas-5 copas-6 copas-7 bastos-1', 'espadas-12', { activePlayerId: 'host' })
    state = {
      ...state,
      hasDrawn: true,
      hands: { ...state.hands, host: cards('espadas-1 espadas-2 espadas-3 bastos-5 bastos-6 bastos-7 copas-2 oros-10'), bot: cards('espadas-4 copas-10 copas-11 oros-12 bastos-2 bastos-3 oros-11') },
    }
    state = unwrap(applyDigitalAction(state, 'host', { type: 'close', cardId: 'oros-10' }))
    expect(state.phase).toBe('laying-off')
    expect(nextChinchonBotAction(state)).toMatchObject({ botId: 'bot', action: { type: 'lay-off', cardId: 'espadas-4' } })
    state = runBots(state)
    expect(state.phase).toBe('round-ended')
    expect(state.revealed!.find((hand) => hand.playerId === 'bot')!.laidOff.map((item) => item.id)).toContain('espadas-4')
  })

  it('does not count towards the players that start the next round', () => {
    expect(requiredNextRoundReady({ seats, hostId: 'host' })).toBe(0)
    expect(requiredNextRoundReady({ seats: [...seats, { id: 'beto', name: 'Beto' }], hostId: 'host' })).toBe(1)
  })
})

describe('chinchón bot games', () => {
  it('plays whole rounds against another bot without breaking any rule', () => {
    const twoBots: DigitalSeat[] = [{ id: 'host', name: 'Ana' }, { id: 'b1', name: 'Bot 1', bot: true }, { id: 'b2', name: 'Bot 2', bot: true }]
    let state = unwrap(startDigitalGame(twoBots, 'host', seededRandom(11)))
    // El anfitrión siempre roba del mazo y tira la carta recién robada.
    for (let step = 0; step < 400 && state.phase === 'playing'; step += 1) {
      const move = nextChinchonBotAction(state)
      if (move) {
        state = unwrap(applyDigitalAction(state, move.botId, move.action, seededRandom(step + 1)))
      } else if (!state.hasDrawn) {
        state = unwrap(applyDigitalAction(state, 'host', { type: 'draw-deck' }, seededRandom(step + 1)))
      } else {
        const hand = state.hands.host
        state = unwrap(applyDigitalAction(state, 'host', { type: 'discard', cardId: hand[hand.length - 1].id }))
      }
    }
    if (state.phase === 'laying-off') {
      state = runBots(state)
      if (state.phase === 'laying-off') state = unwrap(applyDigitalAction(state, 'host', { type: 'lay-off-ready' }))
    }
    expect(['round-ended', 'finished']).toContain(state.phase)
    expect(state.closing!.closerId).not.toBe('host')
  })
})
