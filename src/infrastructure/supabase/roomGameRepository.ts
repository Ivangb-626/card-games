import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** Vista común, cartas privadas de quien mira y versión de una partida de sala servida por una Edge Function de juego. */
export type RoomGameSnapshot<V, H> = { view: V; hand: H | undefined; version: number }
export type RoomGameAction = { type: string; [key: string]: unknown }

export const sendRoomGameAction = (functionName: string, roomId: string, action: RoomGameAction): Promise<GameActionResult> => invokeGameFunction(functionName, roomId, action)

export async function loadRoomGameSnapshot<V, H>(roomId: string, memberId: string | null): Promise<RoomGameSnapshot<V, H> | null> {
  const supabase = getSupabaseClient(); if (!supabase) return null
  const [publicResult, handResult] = await Promise.all([
    supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle(),
    memberId ? supabase.from('room_game_hands').select('cards').eq('room_id', roomId).eq('member_id', memberId).maybeSingle() : Promise.resolve({ data: null }),
  ])
  if (publicResult.error || !publicResult.data) return null
  return { view: publicResult.data.view as V, hand: (handResult.data?.cards ?? undefined) as H | undefined, version: Number(publicResult.data.version) }
}
