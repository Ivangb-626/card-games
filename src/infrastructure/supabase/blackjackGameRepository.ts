import type { BlackjackAction, BlackjackPublicView } from '../../domain/blackjack'
import type { PokerCard } from '../../domain/pokerCards'
import { getSupabaseClient } from './client'
import { invokeGameFunction, type GameActionResult } from './gameRepository'

export type BlackjackGameAction = BlackjackAction | { type: 'start-game' } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }
export type BlackjackSnapshot = { view: BlackjackPublicView; hand: PokerCard[]; version: number }
export const sendBlackjackAction = (roomId: string, action: BlackjackGameAction): Promise<GameActionResult> => invokeGameFunction('blackjack-game', roomId, action)
export async function loadBlackjackSnapshot(roomId: string, memberId: string | null): Promise<BlackjackSnapshot | null> {
  const supabase = getSupabaseClient(); if (!supabase) return null
  const [publicResult, handResult] = await Promise.all([
    supabase.from('room_game_public').select('view, version').eq('room_id', roomId).maybeSingle(),
    memberId ? supabase.from('room_game_hands').select('cards').eq('room_id', roomId).eq('member_id', memberId).maybeSingle() : Promise.resolve({ data: null }),
  ])
  if (publicResult.error || !publicResult.data) return null
  return { view: publicResult.data.view as BlackjackPublicView, hand: (handResult.data?.cards ?? []) as PokerCard[], version: Number(publicResult.data.version) }
}
