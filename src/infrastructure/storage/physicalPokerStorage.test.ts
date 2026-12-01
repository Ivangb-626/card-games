import { beforeEach, describe, expect, it } from 'vitest'
import { applyPokerAction, startPokerGame, type PokerState } from '../../domain/poker'
import { emptyChipCounts } from '../../domain/pokerChips'
import { clearPhysicalPoker, loadPhysicalPoker, loadPokerChips, savePhysicalPoker, savePokerChips } from './physicalPokerStorage'

const STORAGE_KEY = 'card-games:physical-poker'
const seats = [{ id: 'ana', name: 'Ana' }, { id: 'beto', name: 'Beto' }, { id: 'carla', name: 'Carla' }]

function started(): PokerState {
  const result = startPokerGame(seats, 'ana')
  if (!result.ok) throw new Error(result.error)
  return result.state
}

beforeEach(() => {
  const store = new Map<string, string>()
  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => { store.set(key, value) },
        removeItem: (key: string) => { store.delete(key) },
      },
    },
  })
})

describe('Physical poker storage', () => {
  it('returns nothing when there is no saved table', () => {
    expect(loadPhysicalPoker()).toEqual({ ok: true, state: null })
  })

  it('saves and restores a hand in progress without the undo window', () => {
    const raised = applyPokerAction(started(), 'ana', { type: 'raise', to: 100 }, 1000)
    if (!raised.ok) throw new Error(raised.error)
    expect(raised.state.undo).not.toBeNull()
    expect(savePhysicalPoker(raised.state)).toBe(true)
    expect(loadPhysicalPoker()).toEqual({ ok: true, state: { ...raised.state, undo: null } })
  })

  it('restores a table between hands', () => {
    const voided = applyPokerAction(started(), 'ana', { type: 'void-hand' }, 0)
    if (!voided.ok) throw new Error(voided.error)
    savePhysicalPoker(voided.state)
    expect(loadPhysicalPoker()).toEqual({ ok: true, state: voided.state })
  })

  it('rejects data from another version or with an inconsistent shape', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99, state: started() }))
    expect(loadPhysicalPoker()).toEqual({ ok: false, error: 'invalid-data' })

    const state = started()
    for (const broken of [
      { ...state, mode: 'digital' },
      { ...state, hostId: 'zoe' },
      { ...state, hand: null },
      { ...state, config: { ...state.config, bigBlind: 1 } },
      { ...state, players: state.players.map((player) => ({ ...player, stack: -5 })) },
      { ...state, hand: { ...state.hand, order: ['ana', 'zoe'] } },
    ]) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, state: broken }))
      expect(loadPhysicalPoker()).toEqual({ ok: false, error: 'invalid-data' })
    }

    window.localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadPhysicalPoker()).toEqual({ ok: false, error: 'invalid-data' })
  })

  it('clears the saved table and its chips', () => {
    savePhysicalPoker(started())
    savePokerChips({ ana: { ...emptyChipCounts(), 100: 10 } })
    clearPhysicalPoker()
    expect(loadPhysicalPoker()).toEqual({ ok: true, state: null })
    expect(loadPokerChips()).toEqual({})
  })

  it('saves the chips of each player and skips invalid entries', () => {
    const chips = { ana: { ...emptyChipCounts(), 100: 8, 25: 8 } }
    savePokerChips(chips)
    expect(loadPokerChips()).toEqual(chips)
    window.localStorage.setItem('card-games:physical-poker-chips', JSON.stringify({ version: 1, chips: { ...chips, beto: { 100: -1 } } }))
    expect(loadPokerChips()).toEqual(chips)
  })
})
