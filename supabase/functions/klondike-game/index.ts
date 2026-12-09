import { klondikeEngine } from '../_shared/engines.ts'
import type { KlondikeAction } from '../_shared/klondike.ts'
import { readGameOptions } from '../_shared/gameOptions.ts'
import { serveRoomGame } from '../_shared/roomGameServer.ts'

type GameAction = KlondikeAction | { type: 'start-game'; options?: unknown } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }
function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const type = record.type
  if (type === 'start-game') return { type, options: record.options } as GameAction
  if (type === 'bot-step' || type === 'rematch' || type === 'draw' || type === 'undo' || type === 'give-up') return { type } as GameAction
  if (type === 'move') { const from = record.from; const to = record.to; const count = record.count; return typeof from === 'string' && typeof to === 'string' ? { type, from, to, count: typeof count === 'number' ? count : 1 } as GameAction : null }
  return null
}

serveRoomGame({
  engine: klondikeEngine,
  eventPrefix: 'klondike',
  readAction,
  autoPlay: false,
  setup: ({ members }, action) => { const options = readGameOptions('klondike', action.type === 'start-game' ? action.options : undefined); return { seats: members.map((member) => member.is_bot ? { id: member.id, name: member.display_name, bot: true as const } : { id: member.id, name: member.display_name }), setup: options, eventData: { options } } },
  rematch: (state, _request, seats) => ({ seats: seats.slice(0, 1), setup: { draw: state.draw } }),
  toEngineAction: (action) => action as KlondikeAction,
  eventData: () => ({}),
})
