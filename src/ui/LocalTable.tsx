import { useEffect, useMemo, useRef, useState } from 'react'
import type { GameEngine } from '../domain/gameEngine'
import type { DigitalRoom, RoomGameType } from '../domain/room'
import type { GameActionResult, GameSource } from '../infrastructure/supabase/gameRepository'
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

/**
 * Fuente de partida para la mesa de las salas con código, servida por el motor en el propio dispositivo. Las jugadas
 * van en nombre de `actorId()`, quien tiene el móvil; `start-game` y `join-game` no hacen nada (ya está empezada) y
 * `bot-step` hace jugar a la máquina. `snapshot` da a la vista común y a las cartas la forma que espera cada mesa;
 * `onMove` recibe cada jugada aceptada, de personas y bots, con el estado de antes.
 */
export function localGameSource<S, A, V, H, E extends string, Setup, ClientAction extends { type: string }, Snapshot>(
  engine: GameEngine<S, A, V, H, E, Setup>,
  store: LocalStore<S>,
  actorId: () => string,
  snapshot: (view: V, hand: H | undefined, version: number) => Snapshot,
  onMove?: (actorId: string, action: A, before: S) => void,
): GameSource<ClientAction, Snapshot> {
  const context = () => ({ now: Date.now(), random: Math.random })
  return {
    load: async (memberId) => {
      const current = store.get()
      return snapshot(engine.publicView(current), engine.privateHands(current)[memberId], store.version())
    },
    send: async (action) => {
      if (action.type === 'start-game' || action.type === 'join-game') return { ok: true }
      if (action.type !== 'bot-step') return play(actorId(), action as unknown as A)
      const move = engine.nextBotMove(store.get(), context(), [])
      return move && !('wait' in move) ? play(move.actorId, move.action) : { ok: true }
    },
    sendAs: async (actor, action) => play(actor, action as unknown as A),
    subscribe: (onChange) => store.subscribe(onChange),
  }

  function play(actor: string, action: A): GameActionResult {
    const current = store.get()
    const result = engine.apply(current, actor, action, context())
    if (!result.ok) return { ok: false, error: result.error }
    onMove?.(actor, action, current)
    store.set(result.state)
    return { ok: true }
  }
}

/** Entradas del resumen como mucho: lo más reciente. */
const MAX_RECAP = 8

export type MoveRecap = {
  record: (actorId: string, text: string | null) => void
  /** Lo que han hecho los demás desde la última vez que miró esta persona. */
  since: (personId: string) => string[]
  markSeen: (personId: string) => void
  reset: () => void
}

/** Lo que pasa en la mesa mientras cada persona no mira, para contárselo cuando le pasan el móvil. */
export function useMoveRecap(): MoveRecap {
  const log = useRef<{ actorId: string; text: string }[]>([])
  const seen = useRef<Record<string, number>>({})
  return useMemo(() => ({
    record: (actorId, text) => { if (text) log.current.push({ actorId, text }) },
    since: (personId) => log.current.slice(seen.current[personId] ?? 0)
      .filter((entry) => entry.actorId !== personId)
      .map((entry) => entry.text)
      .slice(-MAX_RECAP),
    markSeen: (personId) => { seen.current[personId] = log.current.length },
    reset: () => {
      log.current = []
      seen.current = {}
    },
  }), [])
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
    recap: 'Desde tu último turno:',
  },
  en: {
    pass: (name: string) => `Pass the phone to ${name}`,
    hint: 'Make sure nobody else is looking: your cards are about to show.',
    show: (name: string) => `I am ${name}: show my cards`,
    recap: 'Since your last turn:',
  },
  it: {
    pass: (name: string) => `Passa il telefono a ${name}`,
    hint: 'Che nessun altro guardi lo schermo: stai per vedere le tue carte.',
    show: (name: string) => `Sono ${name}: mostra le mie carte`,
    recap: 'Dal tuo ultimo turno:',
  },
  eu: {
    pass: (name: string) => `Pasa mugikorra ${name}(r)i`,
    hint: 'Ez dezala beste inork pantaila begiratu: zure kartak ikusiko dituzu.',
    show: (name: string) => `${name} naiz: erakutsi nire kartak`,
    recap: 'Zure azken txandatik:',
  },
} as const

/** Pantalla entre turnos de dos personas en el mismo dispositivo: tapa la mesa hasta que la siguiente la pide. */
export function PassDevice({ language, name, recap = [], onReveal }: { language: Language; name: string; recap?: string[]; onReveal: () => void }) {
  const t = copy[language]
  return (
    <div className="pass-device" role="dialog" aria-modal="true" aria-labelledby="pass-device-title">
      <div className="pass-device-card">
        <span className="pass-device-icon" aria-hidden="true">⇄</span>
        <h2 id="pass-device-title">{t.pass(name)}</h2>
        <p>{t.hint}</p>
        {recap.length > 0 && (
          <div className="pass-device-recap">
            <p>{t.recap}</p>
            <ol>{recap.map((line, index) => <li key={index}>{line}</li>)}</ol>
          </div>
        )}
        <button className="button primary" type="button" autoFocus onClick={onReveal}>{t.show(name)}</button>
      </div>
    </div>
  )
}
