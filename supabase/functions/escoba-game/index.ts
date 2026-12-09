// Árbitro de la Escoba digital: valida cada jugada con el motor compartido, guarda el estado completo y publica la
// vista común y las cartas privadas de cada jugador. Juega por los bots y, si el anfitrión lo pide, por los ausentes.
import { escobaSeatToBot, ESCOBA_MAX_PLAYERS, type EscobaAction } from '../_shared/escoba.ts'
import { escobaEngine } from '../_shared/engines.ts'
import { json, serveRoomGame } from '../_shared/roomGameServer.ts'
import { readEscobaVariants, type EscobaVariants } from '../_shared/variants.ts'

/** bot-step: cualquiera de la sala pide que juegue la máquina cuando le toca a un bot; el servidor decide la jugada. */
type GameAction = EscobaAction | { type: 'start-game'; variants: EscobaVariants } | { type: 'bot-step' } | { type: 'expel'; playerId: string } | { type: 'rematch' }

const isId = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length < 40

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  switch (candidate.type) {
    case 'start-game':
      // Las variantes que elige el anfitrión; lo que no sea válido se queda en las clásicas.
      return { type: 'start-game', variants: readEscobaVariants(candidate.variants) }
    case 'bot-step':
    case 'rematch':
    case 'next-hand':
      return { type: candidate.type }
    case 'play': {
      // En la mesa caben como mucho las 40 cartas.
      const capture = Array.isArray(candidate.capture) ? candidate.capture : []
      return isId(candidate.cardId) && capture.length <= 40 && capture.every(isId)
        ? { type: 'play', cardId: candidate.cardId, capture }
        : null
    }
    case 'expel':
      return isId(candidate.playerId) ? { type: 'expel', playerId: candidate.playerId } : null
    default:
      return null
  }
}

/** Solo se cuenta lo que ve toda la sala: la carta jugada y las que se lleva; nunca las manos. */
function eventData(action: EscobaAction): Record<string, unknown> {
  return action.type === 'play' ? { cardId: action.cardId, capture: action.capture } : {}
}

serveRoomGame({
  engine: escobaEngine,
  eventPrefix: 'escoba',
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
  // Revancha con las mismas reglas; como mucho caben los jugadores de siempre.
  rematch: (state, _request, seats) => ({ seats: seats.slice(0, ESCOBA_MAX_PLAYERS), setup: { variants: state.variants } }),
  handle: async (action, { admin, roomId, me, state, save }) => {
    if (action.type !== 'expel') return null
    // Se admite en cualquier momento, también con la partida en pausa: su asiento lo juega la máquina hasta el final.
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const result = escobaSeatToBot(state, action.playerId)
    if (!result.ok) return json({ error: result.error }, 400)
    const response = await save(result.state, me.id, 'escoba_expel', { playerId: action.playerId })
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  },
  toEngineAction: (action) => action as EscobaAction,
  eventData,
})
