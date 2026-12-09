import type { BriscaAction, BriscaCard, BriscaPublicView } from '../../domain/brisca'
import type { BriscaVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game y rematch los usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type BriscaGameAction = BriscaAction | { type: 'start-game'; variants?: BriscaVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type BriscaSnapshot = {
  view: BriscaPublicView
  hand: BriscaCard[]
  version: number
}

export function sendBriscaAction(roomId: string, action: BriscaGameAction): Promise<GameActionResult> {
  return invokeGameFunction('brisca-game', roomId, action)
}

/** Vista común y las cartas de quien mira (cada uno solo puede leer las suyas). */
export async function loadBriscaSnapshot(roomId: string, memberId: string | null): Promise<BriscaSnapshot | null> {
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
    view: publicResult.data.view as BriscaPublicView,
    hand: (handResult.data?.cards ?? []) as BriscaCard[],
    version: Number(publicResult.data.version),
  }
}
