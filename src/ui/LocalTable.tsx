import { useEffect, useState } from 'react'
import type { DigitalRoom, RoomGameType } from '../domain/room'
import type { Language } from './language'

/** Partida guardada en memoria para jugar en un solo dispositivo: avisa de cada cambio como lo haría Realtime. */
export type LocalStore<S> = {
  get: () => S
  set: (state: S) => void
  version: () => number
  subscribe: (listener: () => void) => () => void
}

export function createLocalStore<S>(initial: S): LocalStore<S> {
  let state = initial
  let version = 1
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set: (next) => {
      state = next
      version += 1
      listeners.forEach((listener) => listener())
    },
    version: () => version,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

/** Vuelve a pintar cuando cambia la partida local. */
export function useLocalStore<S>(store: LocalStore<S> | null): S | null {
  const [, setTick] = useState(0)
  useEffect(() => store?.subscribe(() => setTick((tick) => tick + 1)), [store])
  return store ? store.get() : null
}

export type LocalSeat = { id: string; name: string; bot?: boolean; avatar?: string | null; color?: string | null; avatarUrl?: string | null }

/** Sala ficticia para reutilizar la mesa de las salas con código: todos conectados, sin código ni Supabase. */
export function localRoom(gameType: RoomGameType, seats: LocalSeat[], hostId: string): DigitalRoom {
  return {
    id: `local-${gameType}`,
    code: 'LOCAL',
    gameType,
    hostMemberId: hostId,
    status: 'playing',
    expiresAt: '',
    members: seats.map((seat, index) => ({
      id: seat.id,
      identityId: seat.id,
      name: seat.name,
      isHost: seat.id === hostId,
      isBot: seat.bot === true,
      connection: 'connected',
      seat: index,
      avatar: seat.avatar ?? null,
      color: seat.color ?? null,
      avatarUrl: seat.avatarUrl ?? null,
    })),
  }
}

const copy = {
  es: {
    pass: (name: string) => `Pasa el móvil a ${name}`,
    hint: 'Que nadie más mire la pantalla: vas a ver tus cartas.',
    show: (name: string) => `Soy ${name}: ver mis cartas`,
  },
  en: {
    pass: (name: string) => `Pass the phone to ${name}`,
    hint: 'Make sure nobody else is looking: your cards are about to show.',
    show: (name: string) => `I am ${name}: show my cards`,
  },
} as const

/** Pantalla entre turnos de dos personas en el mismo dispositivo: tapa la mesa hasta que la siguiente la pide. */
export function PassDevice({ language, name, onReveal }: { language: Language; name: string; onReveal: () => void }) {
  const t = copy[language]
  return (
    <div className="pass-device" role="dialog" aria-modal="true" aria-labelledby="pass-device-title">
      <div className="pass-device-card">
        <span className="pass-device-icon" aria-hidden="true">⇄</span>
        <h2 id="pass-device-title">{t.pass(name)}</h2>
        <p>{t.hint}</p>
        <button className="button primary" type="button" autoFocus onClick={onReveal}>{t.show(name)}</button>
      </div>
    </div>
  )
}
