import { describe, expect, it } from 'vitest'
import {
  applyDigitalPokerAction,
  digitalPokerPublicView,
  nextPokerBotAction,
  startDigitalPoker,
  type DigitalPokerState,
} from './digitalPoker'
import type { PokerSeat } from './poker'
import { choosePokerBotAction, pokerEquity } from './pokerBot'
import { pokerCardFromId, type PokerCard } from './pokerCards'

function seededRandom(seed = 7): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

const cards = (ids: string): PokerCard[] => ids ? ids.split(' ').map((id) => pokerCardFromId(id)!) : []

const seats: PokerSeat[] = [
  { id: 'ana', name: 'Ana' },
  { id: 'bot1', name: 'Bot 1' },
  { id: 'bot2', name: 'Bot 2' },
]

function start(players = seats, bots = ['bot1', 'bot2']): DigitalPokerState {
  const result = startDigitalPoker(players, 'ana', undefined, seededRandom(3), bots)
  if (!result.ok) throw new Error(result.error)
  return result.state
}

/** Fija las cartas propias del bot y la mesa. */
function withCards(state: DigitalPokerState, botId: string, hole: string, board: string): DigitalPokerState {
  return { ...state, deal: { ...state.deal!, holes: { ...state.deal!.holes, [botId]: cards(hole) }, board: cards(board) } }
}

describe('poker bot equity', () => {
  it('knows that pocket aces are a big favourite and a weak hand is not', () => {
    const random = seededRandom(5)
    expect(pokerEquity(cards('As Ah'), [], 1, random)).toBeGreaterThan(0.78)
    expect(pokerEquity(cards('7c 2d'), [], 1, random)).toBeLessThan(0.42)
    // Con más rivales, la misma mano gana menos a menudo.
    expect(pokerEquity(cards('As Ah'), [], 4, random)).toBeLessThan(pokerEquity(cards('As Ah'), [], 1, random))
  })

  it('is certain with the nuts on the river and with nobody left', () => {
    expect(pokerEquity(cards('As Ks'), cards('Qs Js Ts 2c 3d'), 2, seededRandom())).toBe(1)
    expect(pokerEquity(cards('7c 2d'), [], 0, seededRandom())).toBe(1)
  })
})

describe('poker bot decisions', () => {
  it('raises a monster and folds rubbish against a big bet', () => {
    let state = start()
    // Ana sube fuerte antes del flop.
    state = { ...state, ...applyOk(state, 'ana', { type: 'raise', to: 300 }) }
    const strong = withCards(state, 'bot1', 'As Ah', '')
    const strongAction = choosePokerBotAction(strong.poker, 'bot1', cards('As Ah'), [], seededRandom())
    expect(['raise', 'all-in']).toContain(strongAction!.type)
    const weak = choosePokerBotAction(state.poker, 'bot1', cards('7c 2d'), [], seededRandom())
    expect(weak).toEqual({ type: 'fold' })
  })

  it('checks a weak hand when nobody has bet', () => {
    const state = applyOk(applyOk(applyOk(start(), 'ana', { type: 'call' }), 'bot1', { type: 'call' }), 'bot2', { type: 'check' })
    expect(state.poker.hand!.street).toBe('flop')
    const active = state.poker.hand!.activePlayerId!
    const action = choosePokerBotAction(state.poker, active, cards('7c 2d'), cards('Ks Qh 9d'), seededRandom())
    expect(action).toEqual({ type: 'check' })
  })

  it('only plays when it is the turn of a bot', () => {
    const state = start()
    expect(state.poker.hand!.activePlayerId).toBe('ana')
    expect(nextPokerBotAction(state)).toBeNull()
    expect(digitalPokerPublicView(state).bots).toEqual(['bot1', 'bot2'])
  })
})

function applyOk(state: DigitalPokerState, actor: string, action: Parameters<typeof applyDigitalPokerAction>[2], seed = 1): DigitalPokerState {
  const result = applyDigitalPokerAction(state, actor, action, 0, seededRandom(seed))
  if (!result.ok) throw new Error(`${actor} ${action.type}: ${result.error}`)
  return result.state
}

describe('poker bot games', () => {
  it('plays many hands against other bots without breaking any rule and keeps the chips', () => {
    const table: PokerSeat[] = [{ id: 'ana', name: 'Ana' }, { id: 'b1', name: 'Bot 1' }, { id: 'b2', name: 'Bot 2' }, { id: 'b3', name: 'Bot 3' }]
    let state = start(table, ['b1', 'b2', 'b3'])
    const random = seededRandom(17)
    let hands = 0
    for (let step = 0; step < 3000 && state.poker.phase !== 'finished' && hands < 25; step += 1) {
      const poker = state.poker
      if (poker.phase === 'between-hands') {
        if (poker.players.filter((player) => player.status === 'playing' && player.stack > 0).length < 2) break
        state = applyOk(state, 'ana', { type: 'start-hand' }, step)
        hands += 1
        continue
      }
      const move = nextPokerBotAction(state, random)
      if (move) {
        state = applyOk(state, move.botId, move.action, step)
      } else {
        // Ana pasa o iguala siempre.
        const hand = poker.hand!
        const toCall = hand.currentBet - hand.seats.ana.bet
        state = applyOk(state, 'ana', toCall > 0 ? { type: 'call' } : { type: 'check' }, step)
      }
      const total = state.poker.players.reduce((sum, player) => sum + player.stack, 0)
        + (state.poker.hand ? state.poker.hand.order.reduce((sum, id) => sum + state.poker.hand!.seats[id].committed, 0) : 0)
      expect(total).toBe(4000)
    }
    expect(hands).toBeGreaterThan(3)
  }, 30_000)
})
