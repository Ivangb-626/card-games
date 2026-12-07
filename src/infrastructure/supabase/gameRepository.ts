import type { ChinchonCard } from '../../domain/chinchon'
import type { DigitalAction, DigitalPublicView } from '../../domain/digitalChinchon'
import type { ChinchonVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'

/**
 * start-game lo usa el anfitrión; join-game, quien entra en la sala con la partida empezada; bot-step, cualquiera
 * de la sala para que juegue el bot al que le toque.
 */
export type GameAction = DigitalAction | { type: 'start-game'; variants?: ChinchonVariants } | { type: 'join-game' } | { type: 'bot-step' } | { type: 'rematch' }

export type GameSnapshot = {
  view: DigitalPublicView
  hand: ChinchonCard[]
  version: number
}

export type GameActionResult =
  | { ok: true }
  | { ok: false; error: string }

/**
 * De dónde saca una mesa su partida: la sala en Supabase o, en el modo de un solo dispositivo, un motor local.
 * `load` devuelve la vista común y las cartas de `memberId`; `subscribe` avisa de cada cambio.
 */
export type GameSource<Action, Snapshot> = {
  load: (memberId: string) => Promise<Snapshot | null>
  send: (action: Action) => Promise<GameActionResult>
  subscribe: (onChange: () => void) => (() => void) | null
  /** Solo en un dispositivo: envía una jugada en nombre de otra persona que juega en él (por ejemplo, enseñar sus cartas). */
  sendAs?: (actorId: string, action: Action) => Promise<GameActionResult>
}

export function supabaseChinchonSource(roomId: string): GameSource<GameAction, GameSnapshot> {
  return {
    load: (memberId) => loadGameSnapshot(roomId, memberId),
    send: (action) => sendGameAction(roomId, action),
    subscribe: (onChange) => subscribeToGame(roomId, onChange),
  }
}

/** Envía una jugada a la Edge Function, que es quien la valida y la guarda. */
export function sendGameAction(roomId: string, action: GameAction): Promise<GameActionResult> {
  return invokeGameFunction('chinchon-game', roomId, action)
}

/** Llama a la Edge Function de un juego y traduce su respuesta de error. */
export async function invokeGameFunction(name: string, roomId: string, action: unknown): Promise<GameActionResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { error } = await supabase.functions.invoke(name, { body: { roomId, action } })
  if (!error) return { ok: true }
  try {
    const response = (error as { context?: Response }).context
    const body = response ? await response.json() as { error?: unknown } : null
    if (body && typeof body.error === 'string') return { ok: false, error: body.error }
  } catch {
    // La respuesta no era JSON: se trata como fallo de red.
  }
  return { ok: false, error: 'network' }
}

export async function loadGameSnapshot(roomId: string, memberId: string): Promise<GameSnapshot | null> {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const [publicResult, handResult] = await Promise.all([
    supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle(),
    supabase.from('room_game_hands').select('cards').eq('room_id', roomId).eq('member_id', memberId).maybeSingle(),
  ])
  if (publicResult.error || !publicResult.data) return null
  return {
    view: publicResult.data.view as DigitalPublicView,
    hand: (handResult.data?.cards ?? []) as ChinchonCard[],
    version: Number(publicResult.data.version),
  }
}

export function subscribeToGame(roomId: string, onChange: () => void): (() => void) | null {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const channel = supabase
    .channel(`game:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_game_public', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_game_hands', filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
