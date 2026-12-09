import type { CinquilloAction, CinquilloCard, CinquilloPublicView } from '../../domain/cinquillo'
import type { CinquilloVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game y rematch los usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type CinquilloGameAction = CinquilloAction | { type: 'start-game'; variants?: CinquilloVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type CinquilloSnapshot = {
  view: CinquilloPublicView
  hand: CinquilloCard[]
  version: number
}

export function sendCinquilloAction(roomId: string, action: CinquilloGameAction): Promise<GameActionResult> {
  return invokeGameFunction('cinquillo-game', roomId, action)
}

/** Vista común y las cartas de quien mira (cada uno solo puede leer las suyas). */
export async function loadCinquilloSnapshot(roomId: string, memberId: string | null): Promise<CinquilloSnapshot | null> {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const [publicResult, handResult] = await Promise.all([
    supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle(),
    memberId
      ? supabase.from('room_game_hands').select('cards').eq('room_id', roomId).eq('member_id', memberId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  if (publicResult.error || !publicResult.data) return null
  return {
    view: publicResult.data.view as CinquilloPublicView,
    hand: (handResult.data?.cards ?? []) as CinquilloCard[],
    version: Number(publicResult.data.version),
  }
}
