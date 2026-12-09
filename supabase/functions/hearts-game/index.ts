import { heartsEngine } from '../_shared/engines.ts'
import { HEARTS_MAX_PLAYERS, type HeartsAction } from '../_shared/hearts.ts'
import { readGameOptions } from '../_shared/gameOptions.ts'
import { json, serveRoomGame } from '../_shared/roomGameServer.ts'

type GameAction = HeartsAction | { type: 'start-game'; options?: unknown } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }
function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const type = record.type
  if (type === 'start-game') return { type, options: record.options } as GameAction
  if (type === 'bot-step' || type === 'rematch' || type === 'next-hand') return { type } as GameAction
  if (type === 'play') { const cardId = record.cardId; return typeof cardId === 'string' ? { type, cardId } : null }
  if (type === 'pass') { const ids = record.cardIds; return Array.isArray(ids) && ids.length === 3 && ids.every((id) => typeof id === 'string') ? { type, cardIds: ids as string[] } : null }
  if (type === 'expel') { const playerId = record.playerId; return typeof playerId === 'string' && playerId.length > 0 ? { type, playerId } : null }
  return null
}

serveRoomGame({
  engine: heartsEngine,
  eventPrefix: 'hearts',
  readAction,
  autoPlay: true,
  setup: ({ members }, action) => { const options = readGameOptions('hearts', action.type === 'start-game' ? action.options : undefined); return { seats: members.map((member) => member.is_bot ? { id: member.id, name: member.display_name, bot: true as const } : { id: member.id, name: member.display_name }), setup: options, eventData: { options } } },
  rematch: (state, _request, seats) => ({ seats: seats.slice(0, HEARTS_MAX_PLAYERS), setup: { target: state.target } }),
  handle: async (action, { admin, roomId, me, state, save }) => {
    if (action.type !== 'expel') return null
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const result = save({ ...state, seats: state.seats.map((seat) => seat.id === action.playerId ? { ...seat, bot: true as const } : seat) }, me.id, 'hearts_expel', { playerId: action.playerId })
    const response = await result
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  },
  toEngineAction: (action) => action as HeartsAction,
  eventData: () => ({}),
})
