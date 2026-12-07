import { readReaction, type Reaction } from '../../domain/reactions'
import { getSupabaseClient } from './client'

export type ReactionsChannel = {
  send: (reaction: Reaction) => void
  leave: () => void
}

/**
 * Canal de difusión de las reacciones de una sala: no pasa por la base de datos ni se guarda nada. Quien envía
 * también recibe su reacción, para que todos la vean igual. `null` sin Supabase configurado.
 */
export function joinReactionsInSupabase(roomId: string, onReaction: (reaction: Reaction) => void): ReactionsChannel | null {
  const supabase = getSupabaseClient()
  if (!supabase) return null
  const channel = supabase
    .channel(`reactions:${roomId}`, { config: { broadcast: { self: true } } })
    .on('broadcast', { event: 'reaction' }, (message: { payload: unknown }) => {
      const reaction = readReaction(message.payload)
      if (reaction) onReaction(reaction)
    })
    .subscribe()
  return {
    send: (reaction) => { void channel.send({ type: 'broadcast', event: 'reaction', payload: reaction }) },
    leave: () => { void supabase.removeChannel(channel) },
  }
}
