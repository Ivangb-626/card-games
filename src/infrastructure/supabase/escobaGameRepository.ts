import type { EscobaAction, EscobaCard, EscobaPublicView } from '../../domain/escoba'
import type { EscobaVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game y rematch los usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type EscobaGameAction = EscobaAction | { type: 'start-game'; variants?: EscobaVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type EscobaSnapshot = {
  view: EscobaPublicView
  hand: EscobaCard[]
  version: number
}

export function sendEscobaAction(roomId: string, action: EscobaGameAction): Promise<GameActionResult> {
  return invokeGameFunction('escoba-game', roomId, action)
}

/** Vista común y las cartas de quien mira (cada uno solo puede leer las suyas). */
export async function loadEscobaSnapshot(roomId: string, memberId: string | null): Promise<EscobaSnapshot | null> {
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
    view: publicResult.data.view as EscobaPublicView,
    hand: (handResult.data?.cards ?? []) as EscobaCard[],
    version: Number(publicResult.data.version),
  }
}
