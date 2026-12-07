// Árbitro del Egyptian Ratscrew digital: aplica cada jugada con el motor compartido en el orden en que llega
// (el primer golpe válido gana el montón), juega por los bots y publica la vista común.
import { ratscrewEngine } from '../_shared/engines.ts'
import { removeRatscrewPlayer, type RatscrewAction, type RatscrewState } from '../_shared/ratscrew.ts'
import { json, serveRoomGame } from '../_shared/roomGameServer.ts'
import { readRatscrewVariants, type RatscrewVariants } from '../_shared/variants.ts'

/** bot-step: cualquiera de la sala pide que juegue la máquina cuando toca; el servidor decide si ya es el momento. */
type GameAction = RatscrewAction | { type: 'start-game'; variants: RatscrewVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  switch (candidate.type) {
    case 'start-game':
      // Las variantes que elige el anfitrión; lo que no sea válido se queda en las clásicas.
      return { type: 'start-game', variants: readRatscrewVariants(candidate.variants) }
    case 'bot-step':
    case 'rematch':
    case 'play':
    case 'collect':
      return { type: candidate.type }
    case 'slap':
      return Number.isSafeInteger(candidate.moves) ? { type: 'slap', moves: candidate.moves as number } : null
    case 'expel':
      return typeof candidate.playerId === 'string' && candidate.playerId.length > 0 && candidate.playerId.length < 40
        ? { type: 'expel', playerId: candidate.playerId }
        : null
    default:
      return null
  }
}

serveRoomGame({
  engine: ratscrewEngine,
  eventPrefix: 'ratscrew',
  readAction,
  autoPlay: true,
  setup: ({ members }, action) => {
    const variants = action.type === 'start-game' ? action.variants : undefined
    return {
      seats: members.map((member) => member.is_bot
        ? { id: member.id, name: member.display_name, bot: true as const }
        : { id: member.id, name: member.display_name }),
      setup: { variants },
      eventData: variants ? { variants } : {},
    }
  },
  // Revancha con las mismas reglas.
  rematch: (state, _request, seats) => ({ seats, setup: { variants: state.variants } }),
  // Los ausentes por los que el anfitrión ha pedido que juegue la máquina, tal como están ahora en la sala.
  prepare: (state, { members }): RatscrewState => ({
    ...state,
    autoPlay: members.filter((member) => member.auto_play && !member.expelled).map((member) => member.id),
  }),
  handle: async (action, { admin, roomId, me, state, context, save }) => {
    if (action.type !== 'expel') return null
    // Se admite en cualquier momento, también con la partida en pausa.
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const removed = removeRatscrewPlayer(state, action.playerId, context.now, context.random)
    if (!removed.ok) return json({ error: removed.error }, 400)
    const response = await save(removed.state, me.id, 'ratscrew_expel', { playerId: action.playerId })
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  },
  toEngineAction: (action) => action as RatscrewAction,
  // Nada que contar: el montón ya lo ve toda la sala.
  eventData: () => ({}),
  errorStatus: (error) => error === 'too-late' || error === 'too-early' ? 409 : 400,
  idleOnBotError: true,
})
