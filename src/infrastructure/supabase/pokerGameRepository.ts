import { DEFAULT_POKER_HINTS, type DigitalPokerAction, type DigitalPokerPublicView } from '../../domain/digitalPoker'
import type { PokerVariants } from '../../domain/variants'
import type { PokerCard } from '../../domain/pokerCards'
import { getSupabaseClient } from './client'
import { invokeGameFunction, subscribeToGame, type GameActionResult, type GameSource } from './gameRepository'

/** start-game lo usa el anfitrión con el stack inicial y la ciega pequeña; el resto son jugadas del motor. */
export type PokerGameAction = DigitalPokerAction | { type: 'start-game'; startingStack: number; smallBlind: number; variants?: PokerVariants } | { type: 'bot-step' } | { type: 'rematch' }

export type PokerGameSnapshot = {
  view: DigitalPokerPublicView
  /** Cartas propias; vacío para quien solo mira. */
  cards: PokerCard[]
  version: number
}

/** Las partidas guardadas antes de los avisos y de enseñar la propia mano no traen esos campos. */
function withDefaults(view: DigitalPokerPublicView): DigitalPokerPublicView {
  return {
    ...view,
    hints: view.hints ?? DEFAULT_POKER_HINTS,
    bots: view.bots ?? [],
    lastDeal: view.lastDeal ?? null,
    shown: view.shown ?? {},
    showdown: view.showdown ?? null,
  }
}

export function sendPokerAction(roomId: string, action: PokerGameAction): Promise<GameActionResult> {
  return invokeGameFunction('poker-game', roomId, action)
}

export async function loadPokerSnapshot(roomId: string, memberId: string): Promise<PokerGameSnapshot | null> {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const [publicResult, handResult] = await Promise.all([
    supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle(),
    supabase.from('room_game_hands').select('cards').eq('room_id', roomId).eq('member_id', memberId).maybeSingle(),
  ])
  if (publicResult.error || !publicResult.data) return null
  return {
    view: withDefaults(publicResult.data.view as DigitalPokerPublicView),
    cards: (handResult.data?.cards ?? []) as PokerCard[],
    version: Number(publicResult.data.version),
  }
}

export function supabasePokerSource(roomId: string): GameSource<PokerGameAction, PokerGameSnapshot> {
  return {
    load: (memberId) => loadPokerSnapshot(roomId, memberId),
    send: (action) => sendPokerAction(roomId, action),
    subscribe: (onChange) => subscribeToGame(roomId, onChange),
  }
}
