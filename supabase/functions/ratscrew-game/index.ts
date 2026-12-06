// Árbitro del Egyptian Ratscrew digital: aplica cada jugada con el motor compartido en el orden en que llega
// (el primer golpe válido gana el montón), juega por los bots y publica la vista común.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  applyRatscrewAction,
  nextRatscrewBotMove,
  ratscrewPublicView,
  removeRatscrewPlayer,
  startRatscrew,
  type RatscrewAction,
  type RatscrewState,
} from '../_shared/ratscrew.ts'

/** bot-step: cualquiera de la sala pide que juegue la máquina cuando toca; el servidor decide si ya es el momento. */
type GameAction = RatscrewAction | { type: 'start-game' } | { type: 'bot-step' } | { type: 'expel'; playerId: string }

type Member = {
  id: string
  display_name: string
  seat: number
  auth_user_id: string | null
  is_host: boolean
  is_bot: boolean
  last_seen_at: string
  auto_play: boolean
  expelled: boolean
}

/** Tras 30 s sin latido un jugador está ausente y la partida queda en pausa (`room_presence`). */
const ABSENT_AFTER_MS = 30_000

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

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  switch (candidate.type) {
    case 'start-game':
    case 'bot-step':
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

/** Jugadores ausentes por los que nadie juega: mientras haya alguno, la partida está en pausa. */
function absentPlayers(state: RatscrewState, members: Member[], callerId: string): string[] {
  if (state.phase === 'finished') return []
  const now = Date.now()
  return members
    .filter((member) => !member.is_bot && !member.auto_play && !member.expelled && member.id !== callerId)
    .filter((member) => state.players.some((player) => player.id === member.id) && !state.eliminated.includes(member.id))
    .filter((member) => now - new Date(member.last_seen_at).getTime() > ABSENT_AFTER_MS)
    .map((member) => member.id)
}

async function saveGame(
  admin: SupabaseClient,
  roomId: string,
  expectedVersion: number,
  state: RatscrewState,
  memberId: string,
  eventType: string,
  eventData: Record<string, unknown>,
): Promise<Response> {
  // save_chinchon_game es genérica. Aquí no hay manos privadas: nadie ve sus propias cartas.
  const { data, error } = await admin.rpc('save_chinchon_game', {
    p_room_id: roomId,
    p_expected_version: expectedVersion,
    p_state: state,
    p_view: ratscrewPublicView(state),
    p_hands: {},
    p_member_id: memberId,
    p_event_type: eventType,
    p_event_data: eventData,
    p_room_status: state.phase === 'finished' ? 'finished' : 'playing',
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
  if (room.game_type !== 'ratscrew') return json({ error: 'wrong-game' }, 409)

  const { data: memberRows } = await admin
    .from('room_members')
    .select('id, display_name, seat, auth_user_id, is_host, is_bot, last_seen_at, auto_play, expelled')
    .eq('room_id', roomId)
    .order('seat')
  const members = (memberRows ?? []) as Member[]
  const me = members.find((member) => !member.is_bot && !member.expelled && member.auth_user_id === userData.user.id)
  if (!me) return json({ error: 'not-a-player' }, 403)
  const now = Date.now()

  if (action.type === 'start-game') {
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (room.status !== 'waiting') return json({ error: 'invalid-phase' }, 409)
    const players = members.map((member) => member.is_bot
      ? { id: member.id, name: member.display_name, bot: true as const }
      : { id: member.id, name: member.display_name })
    const started = startRatscrew(players, secureRandom, now)
    if (!started.ok) return json({ error: started.error }, 400)
    return saveGame(admin, roomId, 0, { ...started.state, updatedAt: now }, me.id, 'ratscrew_game_started', {})
  }

  const { data: game } = await admin.from('room_games').select('state, version').eq('room_id', roomId).maybeSingle()
  if (!game) return json({ error: 'game-not-started' }, 409)
  // Los ausentes por los que el anfitrión ha pedido que juegue la máquina, tal como están ahora en la sala.
  const state: RatscrewState = {
    ...(game.state as RatscrewState),
    autoPlay: members.filter((member) => member.auto_play && !member.expelled).map((member) => member.id),
  }
  const version = Number(game.version)

  if (action.type === 'expel') {
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (action.playerId === me.id) return json({ error: 'cannot-expel-host' }, 400)
    const removed = removeRatscrewPlayer(state, action.playerId, now, secureRandom)
    if (!removed.ok) return json({ error: removed.error }, 400)
    const response = await saveGame(admin, roomId, version, removed.state, me.id, 'ratscrew_expel', { playerId: action.playerId })
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  }

  const absent = absentPlayers(state, members, me.id)
  if (absent.length > 0) return json({ error: 'paused', absent }, 409)

  if (action.type === 'bot-step') {
    const move = nextRatscrewBotMove(state, now)
    if (!move || 'wait' in move) return json({ ok: true, version, idle: true, wait: move && 'wait' in move ? move.wait : null })
    const played = applyRatscrewAction(state, move.botId, move.action, now, secureRandom)
    if (!played.ok) return json({ ok: true, version, idle: true })
    return saveGame(admin, roomId, version, played.state, move.botId, `ratscrew_${move.action.type}`, {})
  }

  const result = applyRatscrewAction(state, me.id, action, now, secureRandom)
  if (!result.ok) return json({ error: result.error }, result.error === 'too-late' || result.error === 'too-early' ? 409 : 400)
  return saveGame(admin, roomId, version, result.state, me.id, `ratscrew_${action.type}`, {})
})
