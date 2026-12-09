import { blackjackEngine } from '../_shared/engines.ts'
import { BLACKJACK_MAX_PLAYERS, type BlackjackAction } from '../_shared/blackjack.ts'
import { json, serveRoomGame } from '../_shared/roomGameServer.ts'

type GameAction = BlackjackAction | { type: 'start-game' } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }
function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const type = (value as Record<string, unknown>).type
  if (type === 'start-game' || type === 'bot-step' || type === 'rematch' || type === 'hit' || type === 'stand' || type === 'next-hand') return { type }
  if (type === 'expel') { const playerId = (value as Record<string, unknown>).playerId; return typeof playerId === 'string' && playerId.length > 0 ? { type, playerId } : null }
  return null
}

serveRoomGame({
  engine: blackjackEngine,
  eventPrefix: 'blackjack',
  readAction,
  autoPlay: true,
  setup: ({ members }) => ({ seats: members.map((member) => member.is_bot ? { id: member.id, name: member.display_name, bot: true as const } : { id: member.id, name: member.display_name }), setup: {}, eventData: {} }),
  rematch: (_state, _request, seats) => ({ seats: seats.slice(0, BLACKJACK_MAX_PLAYERS), setup: {} }),
  handle: async (action, { admin, roomId, me, state, save }) => {
    if (action.type !== 'expel') return null
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const result = save({ ...state, seats: state.seats.map((seat) => seat.id === action.playerId ? { ...seat, bot: true as const } : seat) }, me.id, 'blackjack_expel', { playerId: action.playerId })
    const response = await result
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  },
  toEngineAction: (action) => action as BlackjackAction,
  eventData: () => ({}),
})
