import type { TuteAction, TuteCard, TutePublicView } from '../../domain/tute'
import type { TuteVariants } from '../../domain/variants'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

/** start-game y rematch los usa el anfitrión; bot-step, cualquiera de la sala; expel, el anfitrión con la partida empezada. */
export type TuteGameAction = TuteAction | { type: 'start-game'; variants?: TuteVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

export type TuteSnapshot = {
  view: TutePublicView
  hand: TuteCard[]
  version: number
}

export function sendTuteAction(roomId: string, action: TuteGameAction): Promise<GameActionResult> {
  return invokeGameFunction('tute-game', roomId, action)
}

/** Vista común y las cartas de quien mira (cada uno solo puede leer las suyas). */
export async function loadTuteSnapshot(roomId: string, memberId: string | null): Promise<TuteSnapshot | null> {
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
    view: publicResult.data.view as TutePublicView,
    hand: (handResult.data?.cards ?? []) as TuteCard[],
    version: Number(publicResult.data.version),
  }
}
