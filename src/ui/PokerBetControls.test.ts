import { describe, expect, it } from 'vitest'
import type { PokerAvailableActions } from '../domain/poker'
import { chipBetDecision } from './PokerBetControls'

const canRaise: PokerAvailableActions = { canCheck: false, callAmount: 20, raise: { kind: 'raise', min: 40, max: 1000 }, canAllIn: true }
const onlyCall: PokerAvailableActions = { canCheck: false, callAmount: 50, raise: null, canAllIn: false }

describe('chipBetDecision', () => {
  it('needs chips before offering a move', () => {
    expect(chipBetDecision(canRaise, 1000, 0, 20, 0)).toBeNull()
  })

  it('turns the chips into a call, a raise or an all-in', () => {
    expect(chipBetDecision(canRaise, 1000, 0, 20, 20)).toEqual({ kind: 'action', action: { type: 'call' } })
    expect(chipBetDecision(canRaise, 1000, 0, 20, 65)).toEqual({ kind: 'action', action: { type: 'raise', to: 65 } })
    expect(chipBetDecision(canRaise, 1000, 0, 20, 1000)).toEqual({ kind: 'action', action: { type: 'all-in' } })
  })

  it('counts what the player already has in the street, such as a blind', () => {
    expect(chipBetDecision(canRaise, 990, 10, 20, 10)).toEqual({ kind: 'action', action: { type: 'call' } })
  })

  it('explains why the chips are not enough', () => {
    expect(chipBetDecision(canRaise, 1000, 0, 20, 15)).toEqual({ kind: 'missing', amount: 5 })
    expect(chipBetDecision(canRaise, 1000, 0, 20, 30)).toEqual({ kind: 'min-raise', amount: 40 })
    expect(chipBetDecision(onlyCall, 900, 100, 150, 100)).toEqual({ kind: 'only-call' })
    expect(chipBetDecision(onlyCall, 900, 100, 150, 900)).toEqual({ kind: 'only-call' })
  })

  it('accepts a short all-in call', () => {
    expect(chipBetDecision(onlyCall, 30, 100, 150, 30)).toEqual({ kind: 'action', action: { type: 'all-in' } })
  })
})
