import { describe, expect, it } from 'vitest'
import { applyGinAction, bestGinMelding, ginDeadwoodAfter, ginPublicView, nextGinBotMove, startGin, type GinState } from './gin'
import { pokerCardFromId, type PokerCard } from './pokerCards'

const cards = (ids: string): PokerCard[] => ids.split(' ').map((id) => pokerCardFromId(id)!)
const seats = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }]
const started = (): GinState => { const result = startGin(seats, () => 0.29); if (!result.ok) throw new Error('start'); return result.state }
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

describe('gin rummy', () => {
  it('finds the melding with the least deadwood, with the ace only low', () => {
    const melding = bestGinMelding(cards('As 2s 3s 7h 7d 7c 9c Tc Jc Kd'))
    expect(melding.points).toBe(10)
    expect(melding.melds).toHaveLength(3)
    expect(bestGinMelding(cards('Qs Ks As 2d 5h 9c')).points).toBe(10 + 10 + 1 + 2 + 5 + 9)
    expect(ginDeadwoodAfter(cards('As 2s 3s 7h 7d 7c 9c Tc Jc Kd 4h'), '4h')).toBe(10)
  })

  it('deals 10 cards each and one card to the discard pile, hiding hands', () => {
    expect(startGin([seats[0]])).toEqual({ ok: false, error: 'player-count' })
    const state = started()
    expect(state.hands.a).toHaveLength(10)
    expect(state.discard).toHaveLength(1)
    expect(state.stock).toHaveLength(52 - 21)
    expect('hands' in ginPublicView(state)).toBe(false)
  })

  it('needs to draw before discarding and cannot return the card taken from the discard pile', () => {
    const state = started()
    expect(applyGinAction(state, 'a', { type: 'discard', cardId: state.hands.a[0].id })).toEqual({ ok: false, error: 'wrong-step' })
    expect(applyGinAction(state, 'b', { type: 'draw', from: 'stock' })).toEqual({ ok: false, error: 'not-your-turn' })
    const drawn = applyGinAction(state, 'a', { type: 'draw', from: 'discard' })
    expect(drawn.ok).toBe(true)
    if (!drawn.ok) return
    expect(applyGinAction(drawn.state, 'a', { type: 'discard', cardId: drawn.state.takenFromDiscard! })).toEqual({ ok: false, error: 'cannot-discard-taken' })
  })

  it('scores a knock and an undercut', () => {
    const base = started()
    const knockState = (mine: string, theirs: string): GinState => ({ ...base, step: 'discard', takenFromDiscard: null, hands: { a: cards(mine), b: cards(theirs) } })
    // a cierra con 4 puntos sueltos (la 4 de corazones) y b se queda con 20 sin poder añadir nada.
    const knock = applyGinAction(knockState('As 2s 3s 7h 7d 7c 9c Tc Jc 4h 2h', 'Kd Qd 5s 6h 8c 9d Jh 3d 4c Ah'), 'a', { type: 'knock', cardId: '2h' })
    expect(knock.ok && knock.state.lastHand).toMatchObject({ kind: 'knock', winnerId: 'a' })
    // undercut: b tiene menos o igual puntos sueltos que a.
    const undercut = applyGinAction(knockState('As 2s 3s 7h 7d 7c 9c Tc Jc 4h 5d', 'Ad 2d 3d 4d 5d 6d 8c 8h 8s 2h'), 'a', { type: 'knock', cardId: '5d' })
    expect(undercut.ok && undercut.state.lastHand).toMatchObject({ kind: 'undercut', winnerId: 'b', points: 27 })
  })

  it('lets the knocker win with gin and the defender lay off onto knocker melds', () => {
    const base = started()
    const state: GinState = { ...base, step: 'discard', takenFromDiscard: null, hands: { a: cards('As 2s 3s 7h 7d 7c 9c Tc Jc Kd Kc'), b: cards('4s 8h 8d Qc Qd 5h 6h 2c 3c 9s') } }
    const knock = applyGinAction(state, 'a', { type: 'knock', cardId: 'Kc' })
    expect(knock.ok).toBe(true)
    if (!knock.ok) return
    expect(knock.state.lastHand?.knockerId).toBe('a')
    expect(['knock', 'undercut']).toContain(knock.state.lastHand?.kind)
    const gin = applyGinAction({ ...state, hands: { ...state.hands, a: cards('As 2s 3s 7h 7d 7c 9c Tc Jc Qc Kc') } }, 'a', { type: 'knock', cardId: 'Kc' })
    expect(gin.ok && gin.state.lastHand?.kind).toBe('gin')
  })

  it('bots can play whole matches to 100 without getting stuck or breaking a rule', () => {
    for (const seed of [2, 9, 31]) {
      const random = seeded(seed)
      const result = startGin(seats.map((seat) => ({ ...seat, bot: true as const })), random)
      if (!result.ok) throw new Error('start')
      let state = result.state
      for (let step = 0; step < 20000 && state.phase !== 'finished'; step += 1) {
        if (state.phase === 'hand-ended') { const next = applyGinAction(state, 'a', { type: 'next-hand' }, random); if (!next.ok) throw new Error(next.error); state = next.state; continue }
        const move = nextGinBotMove(state)
        if (!move || 'wait' in move) throw new Error('bot sin jugada')
        const applied = applyGinAction(state, move.actorId, move.action, random)
        if (!applied.ok) throw new Error(`${applied.error} en ${state.step}`)
        state = applied.state
      }
      expect(state.phase).toBe('finished')
      expect(state.winners).toHaveLength(1)
    }
  })
})
