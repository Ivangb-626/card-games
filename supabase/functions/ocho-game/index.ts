import { ochoEngine } from '../_shared/engines.ts'
import { OCHO_MAX_PLAYERS, type OchoAction } from '../_shared/ocho.ts'
import { readGameOptions } from '../_shared/gameOptions.ts'
import { json, serveRoomGame } from '../_shared/roomGameServer.ts'

type GameAction = OchoAction | { type: 'start-game'; options?: unknown } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }
function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const type = record.type
  if (type === 'start-game') return { type, options: record.options } as GameAction
  if (type === 'bot-step' || type === 'rematch' || type === 'draw' || type === 'next-hand') return { type } as GameAction
  if (type === 'play') { const cardId = record.cardId; const suit = record.suit; if (typeof cardId !== 'string') return null; return ['spades', 'hearts', 'diamonds', 'clubs'].includes(String(suit)) ? { type, cardId, suit } as GameAction : { type, cardId } as GameAction }
  if (type === 'expel') { const playerId = record.playerId; return typeof playerId === 'string' && playerId.length > 0 ? { type, playerId } : null }
  return null
}

serveRoomGame({
  engine: ochoEngine,
  eventPrefix: 'ocho',
  readAction,
  autoPlay: true,
  setup: ({ members }, action) => { const options = readGameOptions('ocho', action.type === 'start-game' ? action.options : undefined); return { seats: members.map((member) => member.is_bot ? { id: member.id, name: member.display_name, bot: true as const } : { id: member.id, name: member.display_name }), setup: options, eventData: { options } } },
  rematch: (state, _request, seats) => ({ seats: seats.slice(0, OCHO_MAX_PLAYERS), setup: { target: state.target } }),
  handle: async (action, { admin, roomId, me, state, save }) => {
    if (action.type !== 'expel') return null
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const result = save({ ...state, seats: state.seats.map((seat) => seat.id === action.playerId ? { ...seat, bot: true as const } : seat) }, me.id, 'ocho_expel', { playerId: action.playerId })
    const response = await result
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  },
  toEngineAction: (action) => action as OchoAction,
  eventData: () => ({}),
})
