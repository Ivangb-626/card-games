import type { SieteAction, SieteCard, SietePublicView } from '../../domain/sieteYMedio'
import type { SieteYMedioVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game y rematch los usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type SieteGameAction = SieteAction | { type: 'start-game'; variants?: SieteYMedioVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type SieteSnapshot = {
  view: SietePublicView
  hand: SieteCard[]
  version: number
}

export function sendSieteAction(roomId: string, action: SieteGameAction): Promise<GameActionResult> {
  return invokeGameFunction('sieteymedio-game', roomId, action)
}

/** Vista común y las cartas de quien mira (cada uno solo puede leer las suyas). */
export async function loadSieteSnapshot(roomId: string, memberId: string | null): Promise<SieteSnapshot | null> {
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
    view: publicResult.data.view as SietePublicView,
    hand: (handResult.data?.cards ?? []) as SieteCard[],
    version: Number(publicResult.data.version),
  }
}
