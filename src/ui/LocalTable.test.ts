import { describe, expect, it } from 'vitest'
import { chinchonEngine } from '../domain/engines'
import type { DigitalAction } from '../domain/digitalChinchon'
import type { GameSource } from '../infrastructure/supabase/gameRepository'
import { createLocalStore, localGameSource } from './LocalTable'

type ClientAction = DigitalAction | { type: 'start-game' } | { type: 'join-game' } | { type: 'bot-step' }

function setup(bots: boolean) {
  const seats = [{ id: 'ana', name: 'Ana' }, bots ? { id: 'bot-1', name: 'Bot', bot: true as const } : { id: 'beto', name: 'Beto' }]
  const started = chinchonEngine.start(seats, { hostId: 'ana' }, { now: 0, random: Math.random })
  if (!started.ok) throw new Error(started.error)
  const store = createLocalStore(started.state)
  let actor = 'ana'
  const source: GameSource<ClientAction, { hand: unknown; version: number }> =
    localGameSource(chinchonEngine, store, () => actor, (view, hand, version) => ({ view, hand, version }))
  return { store, source, setActor: (id: string) => { actor = id } }
}

describe('localGameSource', () => {
  it('loads the common view with the cards of the person asking', async () => {
    const { source, store } = setup(false)
    const snapshot = await source.load('ana')
    expect(snapshot?.hand).toEqual(store.get().hands.ana)
    expect(snapshot?.version).toBe(1)
  })

  it('ignores start-game and join-game: the game is already on', async () => {
    const { source, store } = setup(false)
    expect(await source.send({ type: 'start-game' })).toEqual({ ok: true })
    expect(await source.send({ type: 'join-game' })).toEqual({ ok: true })
    expect(store.version()).toBe(1)
  })

  it('sends moves on behalf of whoever holds the device and reports rejections', async () => {
    const { source, store, setActor } = setup(false)
    const waiting = store.get().activePlayerId === 'ana' ? 'beto' : 'ana'
    setActor(waiting)
    expect(await source.send({ type: 'draw-deck' })).toEqual({ ok: false, error: 'not-your-turn' })
    setActor(store.get().activePlayerId)
    expect(await source.send({ type: 'draw-deck' })).toEqual({ ok: true })
    expect(store.version()).toBe(2)
  })

  it('lets the machine play its turn on bot-step', async () => {
    const { source, store } = setup(true)
    store.set({ ...store.get(), activePlayerId: 'bot-1' })
    const before = store.version()
    expect(await source.send({ type: 'bot-step' })).toEqual({ ok: true })
    expect(store.version()).toBe(before + 1)
  })
})
