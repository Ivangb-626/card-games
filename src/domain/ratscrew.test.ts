import { describe, expect, it } from 'vitest'
import { CLASSIC_RATSCREW } from './variants'
import { pokerCard, type PokerRank } from './pokerCards'
import {
  applyRatscrewAction,
  challengeCount,
  CLAIM_DELAY_MS,
  nextRatscrewBotMove,
  ratscrewPublicView,
  removeRatscrewPlayer,
  slapReason,
  startRatscrew,
  type RatscrewAction,
  type RatscrewCard,
  type RatscrewPlayer,
  type RatscrewState,
} from './ratscrew'

const c = (rank: PokerRank, suit: RatscrewCard['suit'] = 'spades') => pokerCard(rank, suit)
const players: RatscrewPlayer[] = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }, { id: 'carla', name: 'Carla' }]

function seeded(seed = 11): () => number {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

/** Mesa con montones concretos y el turno de Ana. */
function table(stacks: Record<string, RatscrewCard[]>, extra: Partial<RatscrewState> = {}): RatscrewState {
  const started = startRatscrew(players, seeded())
  if (!started.ok) throw new Error(started.error)
  return { ...started.state, stacks: { ana: [], beto: [], carla: [], ...stacks }, ...extra }
}

function act(state: RatscrewState, playerId: string, action: RatscrewAction, now = 0): RatscrewState {
  const result = applyRatscrewAction(state, playerId, action, now, seeded(5))
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('Egyptian Ratscrew setup', () => {
  it('deals the whole deck, giving the first players the extra cards', () => {
    const result = startRatscrew([...players, { id: 'dani', name: 'Dani' }, { id: 'eva', name: 'Eva' }], seeded())
    if (!result.ok) throw new Error(result.error)
    const counts = Object.values(result.state.stacks).map((stack) => stack.length)
    expect(counts).toEqual([11, 11, 10, 10, 10])
    expect(result.state.activePlayerId).toBe('ana')
  })

  it('takes two to six players', () => {
    expect(startRatscrew(players.slice(0, 1))).toEqual({ ok: false, error: 'player-count' })
    const seven = Array.from({ length: 7 }, (_, index) => ({ id: `p${index}`, name: `P${index}` }))
    expect(startRatscrew(seven)).toEqual({ ok: false, error: 'player-count' })
  })
})

describe('Egyptian Ratscrew rules', () => {
  it('knows face card challenges and the slap patterns', () => {
    expect([c(11), c(12), c(13), c(14), c(10)].map(challengeCount)).toEqual([1, 2, 3, 4, 0])
    expect(slapReason([c(4), c(9), c(9, 'hearts')])).toBe('double')
    expect(slapReason([c(9), c(4), c(9, 'hearts')])).toBe('sandwich')
    expect(slapReason([c(9), c(4), c(5), c(9, 'hearts')])).toBeNull()
    expect(slapReason([c(9)])).toBeNull()
  })

  it('plays in turn order and rejects playing out of turn', () => {
    const state = table({ ana: [c(2), c(3)], beto: [c(4)], carla: [c(5)] })
    expect(applyRatscrewAction(state, 'beto', { type: 'play' }, 0)).toEqual({ ok: false, error: 'not-your-turn' })
    const played = act(state, 'ana', { type: 'play' })
    expect(played.pile).toEqual([c(2)])
    expect(played.activePlayerId).toBe('beto')
  })

  it('makes the next player answer a face card and gives the pile to the challenger if they fail', () => {
    let state = table({ ana: [c(12), c(3)], beto: [c(4), c(5), c(6)], carla: [c(7)] })
    state = act(state, 'ana', { type: 'play' })
    expect(state.challenge).toEqual({ challengerId: 'ana', remaining: 2 })
    expect(state.activePlayerId).toBe('beto')
    state = act(state, 'beto', { type: 'play' })
    expect(state.activePlayerId).toBe('beto')
    state = act(state, 'beto', { type: 'play' }, 1000)
    expect(state.phase).toBe('claim')
    expect(state.claimantId).toBe('ana')
    expect(applyRatscrewAction(state, 'carla', { type: 'collect' }, 1000 + CLAIM_DELAY_MS - 1)).toEqual({ ok: false, error: 'too-early' })
    state = act(state, 'carla', { type: 'collect' }, 1000 + CLAIM_DELAY_MS)
    expect(state.stacks.ana).toEqual([c(3), c(12), c(4), c(5)])
    expect(state.activePlayerId).toBe('ana')
    expect(state.phase).toBe('playing')
  })

  it('passes the challenge on when the answer is another face card', () => {
    let state = table({ ana: [c(11)], beto: [c(13)], carla: [c(2), c(3), c(4)] })
    state = act(state, 'ana', { type: 'play' })
    state = act(state, 'beto', { type: 'play' })
    expect(state.challenge).toEqual({ challengerId: 'beto', remaining: 3 })
    expect(state.activePlayerId).toBe('carla')
  })

  it('gives the pile to whoever slaps a double first, even during a challenge', () => {
    let state = table({ ana: [c(12), c(8)], beto: [c(12, 'hearts'), c(2)], carla: [c(5)] })
    state = act(state, 'ana', { type: 'play' })
    state = act(state, 'beto', { type: 'play' })
    expect(slapReason(state.pile)).toBe('double')
    const slapped = act(state, 'carla', { type: 'slap', moves: state.moves })
    expect(slapped.stacks.carla).toHaveLength(3)
    expect(slapped.pile).toEqual([])
    expect(slapped.activePlayerId).toBe('carla')
    expect(slapped.challenge).toBeNull()
    expect(slapped.lastEvent).toMatchObject({ type: 'slap', valid: true, reason: 'double' })
  })

  it('ignores a slap that arrives after the pile changed', () => {
    const state = table({ ana: [c(2), c(3)], beto: [c(4)], carla: [c(5)] })
    const played = act(state, 'ana', { type: 'play' })
    expect(applyRatscrewAction(played, 'beto', { type: 'slap', moves: state.moves }, 0)).toEqual({ ok: false, error: 'too-late' })
  })

  it('does not punish a slap on an empty pile: someone else just took it', () => {
    const state = table({ ana: [c(2)], beto: [c(4), c(7)], carla: [c(5)] }, { pile: [] })
    expect(applyRatscrewAction(state, 'beto', { type: 'slap', moves: state.moves }, 0)).toEqual({ ok: false, error: 'too-late' })
  })

  it('burns one card under the pile for a wrong slap, and knocks out a player with no cards', () => {
    let state = table({ ana: [c(2), c(9)], beto: [c(4), c(7)], carla: [] })
    state = act(state, 'ana', { type: 'play' })
    state = act(state, 'beto', { type: 'slap', moves: state.moves })
    expect(state.stacks.beto).toEqual([c(7)])
    expect(state.burned).toEqual([c(4)])
    state = act(state, 'carla', { type: 'slap', moves: state.moves })
    expect(state.eliminated).toEqual(['carla'])
    expect(applyRatscrewAction(state, 'carla', { type: 'slap', moves: state.moves }, 0)).toEqual({ ok: false, error: 'eliminated' })
  })

  it('lets a player with no cards come back by slapping right, and skips them while they have none', () => {
    let state = table({ ana: [c(6), c(3)], beto: [c(6, 'hearts')], carla: [] })
    state = act(state, 'ana', { type: 'play' })
    expect(state.activePlayerId).toBe('beto')
    state = act(state, 'beto', { type: 'play' })
    expect(state.activePlayerId).toBe('ana')
    state = act(state, 'carla', { type: 'slap', moves: state.moves })
    expect(state.stacks.carla).toHaveLength(2)
  })

  it('ends when one player collects every card', () => {
    let state = table({ ana: [c(11)], beto: [c(2)], carla: [] }, { players: players.slice(0, 2) })
    state = { ...state, stacks: { ana: [c(11)], beto: [c(2)] } }
    state = act(state, 'ana', { type: 'play' })
    state = act(state, 'beto', { type: 'play' }, 0)
    state = act(state, 'beto', { type: 'collect' }, CLAIM_DELAY_MS)
    expect(state.phase).toBe('finished')
    expect(state.winnerId).toBe('ana')
  })
})

describe('Egyptian Ratscrew bots', () => {
  const withBot: RatscrewPlayer[] = [{ id: 'ana', name: 'Ana' }, { id: 'bot', name: 'Bot 1', bot: true }]

  it('plays its turn and schedules a slap a little later than a quick human', () => {
    const started = startRatscrew(withBot, seeded())
    if (!started.ok) throw new Error(started.error)
    let state: RatscrewState = { ...started.state, stacks: { ana: [c(9), c(2)], bot: [c(9, 'hearts'), c(3)] } }
    state = act(state, 'ana', { type: 'play' }, 0)
    expect(nextRatscrewBotMove(state, 0)).toEqual({ botId: 'bot', action: { type: 'play' } })
    state = act(state, 'bot', { type: 'play' }, 100)
    expect(state.botSlapperId).toBe('bot')
    const move = nextRatscrewBotMove(state, 100)
    expect(move && 'wait' in move ? move.wait : 0).toBeGreaterThan(500)
    expect(nextRatscrewBotMove(state, state.botSlapAt as number)).toEqual({ botId: 'bot', action: { type: 'slap', moves: state.moves } })
  })
})

describe('Egyptian Ratscrew online', () => {
  it('hides every face-down card in the public view', () => {
    let state = table({ ana: [c(2), c(9)], beto: [c(4), c(7)], carla: [c(8)] })
    state = act(state, 'ana', { type: 'play' })
    state = act(state, 'beto', { type: 'slap', moves: state.moves })
    const view = ratscrewPublicView(state)
    expect(view.counts).toEqual({ ana: 1, beto: 1, carla: 1 })
    expect(view.burnedCount).toBe(1)
    expect(view.lastEvent).toMatchObject({ type: 'slap', valid: false, burned: null })
    expect(JSON.stringify(view)).not.toContain('"7s"')
  })

  it('puts the cards of a removed player under the pile and passes the turn on', () => {
    const state = table({ ana: [c(2)], beto: [c(4), c(7)], carla: [c(8)] })
    const result = removeRatscrewPlayer(state, 'ana', 0)
    if (!result.ok) throw new Error(result.error)
    expect(result.state.players.map((player) => player.id)).toEqual(['beto', 'carla'])
    expect(result.state.burned).toEqual([c(2)])
    expect(result.state.activePlayerId).toBe('beto')
  })

  it('lets the machine play for an absent player', () => {
    const state = { ...table({ ana: [c(2)], beto: [c(4)], carla: [c(8)] }), autoPlay: ['ana'] }
    expect(nextRatscrewBotMove(state, 0)).toEqual({ botId: 'ana', action: { type: 'play' } })
  })
})

describe('Egyptian Ratscrew full games', () => {
  it('plays bot-only games to the end without losing or duplicating cards', () => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const random = seeded(seed * 97)
      const bots: RatscrewPlayer[] = Array.from({ length: 2 + (seed % 5) }, (_, index) => ({ id: `b${index}`, name: `B${index}`, bot: true }))
      const started = startRatscrew(bots, random, 0)
      if (!started.ok) throw new Error(started.error)
      let state = started.state
      let now = 0
      let steps = 0
      while (state.phase !== 'finished' && steps < 20000) {
        steps += 1
        const move = nextRatscrewBotMove(state, now)
        if (!move) throw new Error(`stuck at step ${steps}`)
        if ('wait' in move) { now += move.wait; continue }
        const result = applyRatscrewAction(state, move.botId, move.action, now, random)
        if (!result.ok) throw new Error(`${result.error} at step ${steps}`)
        state = result.state
        now += 10
        const total = Object.values(state.stacks).reduce((sum, stack) => sum + stack.length, 0) + state.pile.length + state.burned.length
        expect(total).toBe(52)
      }
      // Sin golpes en falso, los bots acaban siempre: o gana uno, o la partida sigue dentro del límite.
      expect(steps).toBeLessThan(20000)
    }
  })
})

describe('Egyptian Ratscrew variants', () => {
  const all = { ...CLASSIC_RATSCREW, marriage: true, topBottom: true, sumTen: true }

  it('recognises the extra slaps only when they are chosen', () => {
    expect(slapReason([c(12), c(13)])).toBeNull()
    expect(slapReason([c(12), c(13)], all)).toBe('marriage')
    expect(slapReason([c(13), c(12)], all)).toBe('marriage')
    expect(slapReason([c(7), c(2), c(9), c(7)], all)).toBe('top-bottom')
    expect(slapReason([c(4), c(4 as PokerRank)], all)).toBe('double')
    expect(slapReason([c(9), c(14)], all)).toBe('sum-ten')
    expect(slapReason([c(4), c(6)], all)).toBe('sum-ten')
    expect(slapReason([c(5), c(11)], all)).toBeNull()
  })

  it('only counts top and bottom with three cards or more', () => {
    expect(slapReason([c(7), c(7)], all)).toBe('double')
    expect(slapReason([c(3), c(9)], { ...all, sumTen: false })).toBeNull()
  })

  it('takes two penalty cards with the double penalty, or the only one left', () => {
    const variants = { ...CLASSIC_RATSCREW, doublePenalty: true }
    const state = table({ ana: [c(2), c(3), c(4)], beto: [c(5)], carla: [c(6)] }, { pile: [c(9)], variants })
    const slapped = act(state, 'ana', { type: 'slap', moves: state.moves })
    expect(slapped.stacks.ana).toHaveLength(1)
    expect(slapped.burned).toHaveLength(2)
    expect(slapped.lastEvent).toMatchObject({ type: 'slap', valid: false, count: 2 })
    const last = act(table({ beto: [c(5)], carla: [c(6)], ana: [c(2)] }, { pile: [c(9)], variants }), 'ana', { type: 'slap', moves: 0 })
    expect(last.stacks.ana).toHaveLength(0)
    expect(last.eliminated).not.toContain('ana')
  })

  it('stores the variants with the game and lets bots slap the new patterns', () => {
    const started = startRatscrew([...players.slice(0, 2), { id: 'bot', name: 'Bot', bot: true }], seeded(), 0, { ...all, doublePenalty: false })
    if (!started.ok) throw new Error(started.error)
    expect(started.state.variants?.marriage).toBe(true)
    const withMarriage = { ...started.state, pile: [c(12), c(13)] }
    expect(slapReason(withMarriage.pile, withMarriage.variants)).toBe('marriage')
  })
})
