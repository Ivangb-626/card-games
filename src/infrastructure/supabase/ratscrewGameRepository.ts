import type { RatscrewAction, RatscrewPublicView } from '../../domain/ratscrew'
import type { RatscrewVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game lo usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type RatscrewGameAction = RatscrewAction | { type: 'start-game'; variants?: RatscrewVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type RatscrewSnapshot = {
  view: RatscrewPublicView
  version: number
}

export function sendRatscrewAction(roomId: string, action: RatscrewGameAction): Promise<GameActionResult> {
  return invokeGameFunction('ratscrew-game', roomId, action)
}

/** Nadie ve sus propias cartas: basta con la vista común. */
export async function loadRatscrewSnapshot(roomId: string): Promise<RatscrewSnapshot | null> {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const { data, error } = await supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle()
  if (error || !data) return null
  return { view: data.view as RatscrewPublicView, version: Number(data.version) }
}
