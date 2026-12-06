// Árbitro del póker digital: valida cada jugada con el motor compartido, reparte con aleatoriedad segura,
// mide el plazo para deshacer y publica la vista común y las cartas privadas de cada jugador.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  applyDigitalPokerAction,
  digitalPokerPrivateHands,
  digitalPokerPublicView,
  nextPokerBotAction,
  startDigitalPoker,
  type DigitalPokerAction,
  type DigitalPokerState,
} from '../_shared/digitalPoker.ts'
import { POKER_MAX_PLAYERS, pokerConfigFor } from '../_shared/poker.ts'

/** bot-step: cualquiera de la sala pide que juegue el bot al que le toque; el servidor decide la jugada. */
type GameAction = DigitalPokerAction | { type: 'start-game'; startingStack: number; smallBlind: number; physical: boolean } | { type: 'bot-step' }

type Member = {
  id: string
  display_name: string
  seat: number
  auth_user_id: string | null
  is_host: boolean
  is_bot: boolean
  last_seen_at: string
  expelled: boolean
}

/** Tras 30 s sin latido un jugador está ausente y la mano queda en pausa (`room_presence`). */
const ABSENT_AFTER_MS = 30_000

/** Jugadas normales: con un jugador ausente se paran y solo quedan las herramientas del anfitrión. */
const PLAY_ACTIONS = new Set(['fold', 'check', 'call', 'bet', 'raise', 'all-in', 'undo', 'start-hand', 'bot-step'])

/** Jugadores sentados ausentes durante una mano. Los bots y quien hace la petición nunca cuentan. */
function absentPlayers(state: DigitalPokerState, members: Member[], callerId: string): string[] {
  if (state.poker.phase === 'between-hands' || state.poker.phase === 'finished') return []
  const now = Date.now()
  const seated = new Set(state.poker.players.filter((player) => player.status === 'playing').map((player) => player.id))
  return members
    .filter((member) => !member.is_bot && !member.expelled && member.id !== callerId && seated.has(member.id))
    .filter((member) => now - new Date(member.last_seen_at).getTime() > ABSENT_AFTER_MS)
    .map((member) => member.id)
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

function secureRandom(): number {
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return value[0] / 2 ** 32
}

const isId = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length < 80
const isInteger = (value: unknown): value is number => Number.isSafeInteger(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value.length <= 400

function readPayouts(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length > 64 || !entries.every(([id, amount]) => isId(id) && isInteger(amount))) return null
  return Object.fromEntries(entries) as Record<string, number>
}

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  switch (candidate.type) {
    case 'start-game':
      return isInteger(candidate.startingStack) && isInteger(candidate.smallBlind)
        ? { type: 'start-game', startingStack: candidate.startingStack, smallBlind: candidate.smallBlind, physical: candidate.physical === true }
        : null
    case 'fold':
    case 'check':
    case 'call':
    case 'all-in':
    case 'undo':
    case 'start-hand':
    case 'void-hand':
    case 'pause':
    case 'resume':
    case 'finish-game':
    case 'show-hand':
    case 'bot-step':
    case 'request-rebuy':
      return { type: candidate.type }
    case 'approve-rebuy':
    case 'reject-rebuy':
      return isId(candidate.playerId) ? { type: candidate.type, playerId: candidate.playerId } : null
    case 'award-pots': {
      // Ganadores de cada bote en la sala física: como mucho 10 botes de hasta 9 jugadores.
      const winners = candidate.winners
      const valid = Array.isArray(winners) && winners.length > 0 && winners.length <= 10
        && winners.every((ids) => Array.isArray(ids) && ids.length > 0 && ids.length <= 9 && ids.every(isId))
      return valid ? { type: 'award-pots', winners: winners as string[][] } : null
    }
    case 'bet':
    case 'raise':
      return isInteger(candidate.to) ? { type: candidate.type, to: candidate.to } : null
    case 'request-join':
      // El nombre es el de la sala: el servidor lo pone, no el cliente.
      return { type: 'request-join', name: '' }
    case 'act-for-absent':
      return isId(candidate.playerId) && (candidate.move === 'check' || candidate.move === 'fold')
        ? { type: 'act-for-absent', playerId: candidate.playerId, move: candidate.move }
        : null
    case 'adjust-stack':
      return isId(candidate.playerId) && isInteger(candidate.stack) && isText(candidate.reason)
        ? { type: 'adjust-stack', playerId: candidate.playerId, stack: candidate.stack, reason: candidate.reason }
        : null
    case 'expel':
    case 'approve-join':
    case 'reject-join':
      return isId(candidate.playerId) ? { type: candidate.type, playerId: candidate.playerId } : null
    case 'change-blinds':
      return isInteger(candidate.smallBlind) ? { type: 'change-blinds', smallBlind: candidate.smallBlind } : null
    case 'correct-bet':
      return isId(candidate.playerId) && isInteger(candidate.bet) ? { type: 'correct-bet', playerId: candidate.playerId, bet: candidate.bet } : null
    case 'set-hand-hints':
      return typeof candidate.live === 'boolean' && typeof candidate.end === 'boolean'
        ? { type: 'set-hand-hints', live: candidate.live, end: candidate.end }
        : null
    case 'settle-manually': {
      const payouts = readPayouts(candidate.payouts)
      return isInteger(candidate.pot) && payouts && isText(candidate.reason)
        ? { type: 'settle-manually', pot: candidate.pot, payouts, reason: candidate.reason }
        : null
    }
    default:
      return null
  }
}

/** Datos públicos del evento: importes y decisiones, nunca cartas. */
function publicEventData(action: DigitalPokerAction): Record<string, unknown> {
  const { type: _type, ...data } = action as Record<string, unknown>
  return data
}

async function saveGame(
  admin: SupabaseClient,
  roomId: string,
  expectedVersion: number,
  state: DigitalPokerState,
  memberId: string,
  eventType: string,
  eventData: Record<string, unknown>,
): Promise<Response> {
  // save_chinchon_game es genérica: guarda el estado, la vista común y las manos con control de versión.
  const { data, error } = await admin.rpc('save_chinchon_game', {
    p_room_id: roomId,
    p_expected_version: expectedVersion,
    p_state: state,
    p_view: digitalPokerPublicView(state),
    p_hands: digitalPokerPrivateHands(state),
    p_member_id: memberId,
    p_event_type: eventType,
    p_event_data: eventData,
    p_room_status: state.poker.phase === 'finished' ? 'finished' : 'playing',
  })
  if (error) {
    const conflict = error.message.includes('version_conflict')
    return json({ error: conflict ? 'version-conflict' : 'save-failed' }, conflict ? 409 : 500)
  }
  return json({ ok: true, version: data })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'method-not-allowed' }, 405)

  const authorization = request.headers.get('Authorization')
  if (!authorization) return json({ error: 'unauthorized' }, 401)

  const url = Deno.env.get('SUPABASE_URL') ?? ''
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } })
  const { data: userData } = await userClient.auth.getUser()
  if (!userData.user) return json({ error: 'unauthorized' }, 401)

  let body: { roomId?: unknown; action?: unknown }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'invalid-request' }, 400)
  }
  const roomId = typeof body.roomId === 'string' ? body.roomId : null
  const action = readAction(body.action)
  if (!roomId || !action) return json({ error: 'invalid-request' }, 400)

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  const { data: room } = await admin.from('rooms').select('id, status, game_type').eq('id', roomId).maybeSingle()
  if (!room) return json({ error: 'room-not-found' }, 404)
  if (room.game_type !== 'poker') return json({ error: 'wrong-game' }, 409)

  const { data: memberRows } = await admin
    .from('room_members')
    .select('id, display_name, seat, auth_user_id, is_host, is_bot, last_seen_at, expelled')
    .eq('room_id', roomId)
    .order('seat')
  const members = (memberRows ?? []) as Member[]
  const me = members.find((member) => !member.is_bot && member.auth_user_id === userData.user.id)
  if (!me) return json({ error: 'not-a-player' }, 403)

  if (action.type === 'start-game') {
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (room.status !== 'waiting') return json({ error: 'invalid-phase' }, 409)
    // En la sala física (cartas reales) no juegan bots: se quedan sin asiento.
    const seated = action.physical ? members.filter((member) => !member.is_bot) : members
    const seats = seated.slice(0, POKER_MAX_PLAYERS).map((member) => ({ id: member.id, name: member.display_name }))
    const config = pokerConfigFor(action.startingStack, action.smallBlind)
    const bots = members.filter((member) => member.is_bot).map((member) => member.id)
    const started = startDigitalPoker(seats, me.id, config, secureRandom, bots, action.physical)
    if (!started.ok) return json({ error: started.error }, 400)
    return saveGame(admin, roomId, 0, started.state, me.id, 'poker_game_started', { ...config, physical: action.physical })
  }

  const { data: game } = await admin.from('room_games').select('state, version').eq('room_id', roomId).maybeSingle()
  if (!game) return json({ error: 'game-not-started' }, 409)

  // En pausa por ausencia el anfitrión puede actuar por el ausente (pasar o retirarse), expulsarlo o anular la mano.
  const absent = absentPlayers(game.state as DigitalPokerState, members, me.id)
  if (absent.length > 0 && PLAY_ACTIONS.has(action.type)) return json({ error: 'paused', absent }, 409)

  if (action.type === 'bot-step') {
    const state = game.state as DigitalPokerState
    const move = nextPokerBotAction(state, secureRandom)
    if (!move) return json({ ok: true, version: game.version, idle: true })
    const played = applyDigitalPokerAction(state, move.botId, move.action, Date.now(), secureRandom)
    if (!played.ok) return json({ error: played.error }, 400)
    return saveGame(admin, roomId, Number(game.version), played.state, move.botId, `poker_${move.action.type}`, publicEventData(move.action))
  }

  const playerAction: DigitalPokerAction = action.type === 'request-join' ? { type: 'request-join', name: me.display_name } : action
  const result = applyDigitalPokerAction(game.state as DigitalPokerState, me.id, playerAction, Date.now(), secureRandom)
  if (!result.ok) return json({ error: result.error }, 400)
  const eventData = playerAction.type === 'request-join' ? {} : publicEventData(playerAction)
  return saveGame(admin, roomId, Number(game.version), result.state, me.id, `poker_${playerAction.type}`, eventData)
})
