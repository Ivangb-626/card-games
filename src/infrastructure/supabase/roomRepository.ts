import type { DigitalRoom, RoomGameType } from '../../domain/room'
import { getSupabaseClient } from './client'

export type RoomRepositoryError =
  | 'not-configured'
  | 'guest-session-failed'
  | 'room-not-found'
  | 'room-full'
  | 'name-duplicate'
  | 'game-started'
  | 'not-host'
  | 'expelled'
  | 'supabase-error'

export type RoomRepositoryResult =
  | { ok: true; room: DigitalRoom }
  | { ok: false; error: RoomRepositoryError; detail?: string }

type GuestSessionResult = { ok: true } | { ok: false; detail: string }

export async function ensureGuestSession(): Promise<GuestSessionResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, detail: 'missing-client' }
  const { data } = await supabase.auth.getSession()
  if (data.session) return { ok: true }
  const result = await supabase.auth.signInAnonymously()
  return result.error ? { ok: false, detail: result.error.message } : { ok: true }
}

/** Traduce las excepciones de las funciones SQL de salas a errores conocidos. */
function roomRpcError(message: string): RoomRepositoryResult {
  const known: [string, RoomRepositoryError][] = [
    ['room_not_found', 'room-not-found'],
    ['room_full', 'room-full'],
    ['name_duplicate', 'name-duplicate'],
    ['game_started', 'game-started'],
    ['not_host', 'not-host'],
    ['expelled', 'expelled'],
  ]
  const match = known.find(([code]) => message.includes(code))
  return { ok: false, error: match ? match[1] : 'supabase-error', detail: message }
}

async function callRoomRpc(name: string, args: Record<string, unknown>): Promise<RoomRepositoryResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const session = await ensureGuestSession()
  if (!session.ok) return { ok: false, error: 'guest-session-failed', detail: session.detail }
  const { data, error } = await supabase.rpc(name, args)
  if (error) return roomRpcError(error.message)
  if (!data) return { ok: false, error: 'supabase-error' }
  return { ok: true, room: data as DigitalRoom }
}

/** `physical`: sala de póker con cartas reales (se crea desde el modo físico). */
export function createRoomInSupabase(identityId: string, name: string, gameType: RoomGameType = 'chinchon', physical = false): Promise<RoomRepositoryResult> {
  return callRoomRpc('create_private_room', { p_identity_id: identityId, p_display_name: name, p_game_type: gameType, p_physical: physical })
}

export function joinRoomInSupabase(code: string, identityId: string, name: string): Promise<RoomRepositoryResult> {
  return callRoomRpc('join_private_room', {
    p_code: code.trim().toUpperCase(),
    p_identity_id: identityId,
    p_display_name: name,
  })
}

/** El anfitrión añade un bot a la sala antes de empezar; ocupa el primer asiento libre. */
export function addBotInSupabase(roomId: string): Promise<RoomRepositoryResult> {
  return callRoomRpc('add_room_bot', { p_room_id: roomId })
}

/** El anfitrión cambia las variantes de reglas mientras la sala espera; los demás las ven en directo. */
export function setRoomVariantsInSupabase(roomId: string, variants: object): Promise<RoomRepositoryResult> {
  return callRoomRpc('set_room_variants', { p_room_id: roomId, p_variants: variants })
}

/** El anfitrión cede el asiento de un ausente al bot del juego, o se lo devuelve. */
export function setMemberAutoPlayInSupabase(roomId: string, memberId: string, on: boolean): Promise<RoomRepositoryResult> {
  return callRoomRpc('set_room_member_auto_play', { p_room_id: roomId, p_member_id: memberId, p_on: on })
}

/** Antes de empezar, el anfitrión expulsa a un jugador: libera su asiento y no puede volver a entrar. */
export function expelMemberInSupabase(roomId: string, memberId: string): Promise<RoomRepositoryResult> {
  return callRoomRpc('expel_room_member', { p_room_id: roomId, p_member_id: memberId })
}

/** Latido: el jugador sigue en la sala. Sin latido durante 30 s queda ausente y la partida se pausa. */
export async function sendRoomHeartbeat(roomId: string): Promise<void> {
  const supabase = getSupabaseClient()
  if (!supabase) return
  await supabase.rpc('room_heartbeat', { p_room_id: roomId })
}

export function removeBotInSupabase(roomId: string, memberId: string): Promise<RoomRepositoryResult> {
  return callRoomRpc('remove_room_bot', { p_room_id: roomId, p_member_id: memberId })
}

export async function getRoomFromSupabase(roomId: string): Promise<RoomRepositoryResult> {
  const supabase = getSupabaseClient()
  if (!supabase) return { ok: false, error: 'not-configured' }
  const { data, error } = await supabase.rpc('room_payload', { p_room_id: roomId })
  if (error || !data) return { ok: false, error: 'supabase-error' }
  return { ok: true, room: data as DigitalRoom }
}

export function subscribeToRoomInSupabase(roomId: string, onChange: (room: DigitalRoom) => void): (() => void) | null {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const channel = supabase
    .channel(`room:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` }, () => {
      void getRoomFromSupabase(roomId).then((result) => {
        if (result.ok) onChange(result.room)
      })
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, () => {
      void getRoomFromSupabase(roomId).then((result) => {
        if (result.ok) onChange(result.room)
      })
    })
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
