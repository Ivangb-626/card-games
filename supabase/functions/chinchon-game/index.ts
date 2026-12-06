// Árbitro de la partida de Chinchón digital: valida cada jugada con el motor compartido,
// guarda el estado completo y publica la vista común y la mano privada de cada jugador.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  addLateSeats,
  applyDigitalAction,
  privateHands,
  publicEventData,
  publicView,
  startDigitalGame,
  type DigitalAction,
  type DigitalChinchonState,
} from '../_shared/digitalChinchon.ts'
import { nextChinchonBotAction } from '../_shared/chinchonBot.ts'

/** bot-step: cualquiera de la sala pide que juegue el bot al que le toque; el servidor decide la jugada. */
type GameAction = DigitalAction | { type: 'start-game' } | { type: 'join-game' } | { type: 'bot-step' }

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

/** Jugadores de la partida ausentes por los que nadie juega: mientras haya alguno, la partida está en pausa. */
function absentPlayers(state: DigitalChinchonState, members: Member[], callerId: string): string[] {
  if (state.phase !== 'playing' && state.phase !== 'laying-off') return []
  const now = Date.now()
  return members
    .filter((member) => !member.is_bot && !member.auto_play && !member.expelled && member.id !== callerId)
    .filter((member) => state.seats.some((seat) => seat.id === member.id))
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

/** Combinaciones fijadas por el jugador: como mucho 3 de hasta 7 ids de carta cortos. */
function readFixedMelds(value: unknown): string[][] | null {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > 3) return null
  const valid = value.every((meld) => Array.isArray(meld) && meld.length >= 3 && meld.length <= 7
    && meld.every((id) => typeof id === 'string' && id.length > 0 && id.length < 40))
  return valid ? value as string[][] : null
}

/** Anclajes de comodín: como mucho uno por comodín, con ids de carta cortos. */
function readJokerPins(value: unknown): Record<string, string> | null {
  if (value === undefined) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const entries = Object.entries(value as Record<string, unknown>)
  if (entries.length > 2) return null
  const valid = entries.every(([jokerId, anchorId]) =>
    jokerId.length > 0 && jokerId.length < 40 && typeof anchorId === 'string' && anchorId.length > 0 && anchorId.length < 40)
  return valid ? Object.fromEntries(entries) as Record<string, string> : null
}

function readAction(value: unknown): GameAction | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const withCard = typeof candidate.cardId === 'string' && candidate.cardId.length > 0 && candidate.cardId.length < 40
  switch (candidate.type) {
    case 'start-game':
    case 'join-game':
    case 'bot-step':
    case 'draw-deck':
    case 'draw-discard':
    case 'lay-off-ready':
    case 'rejoin':
    case 'start-next-round':
    case 'ready-next-round':
      return { type: candidate.type }
    case 'discard':
    case 'take-back':
      return withCard ? { type: candidate.type, cardId: candidate.cardId as string } : null
    case 'end-game':
    case 'undo':
      return { type: candidate.type }
    case 'expel':
      return typeof candidate.playerId === 'string' && candidate.playerId.length > 0 && candidate.playerId.length < 40
        ? { type: 'expel', playerId: candidate.playerId }
        : null
    case 'close': {
      if (!withCard) return null
      if (candidate.jokerEnd !== undefined && candidate.jokerEnd !== 'low' && candidate.jokerEnd !== 'high') return null
      const jokerPins = readJokerPins(candidate.jokerPins)
      if (!jokerPins) return null
      const melds = readFixedMelds(candidate.melds)
      if (!melds) return null
      const suits = ['oros', 'copas', 'espadas', 'bastos']
      if (candidate.jokerSuit !== undefined && !suits.includes(candidate.jokerSuit as string)) return null
      return {
        type: 'close',
        cardId: candidate.cardId as string,
        jokerEnd: candidate.jokerEnd as 'low' | 'high' | undefined,
        jokerPins,
        jokerSuit: candidate.jokerSuit as 'oros' | 'copas' | 'espadas' | 'bastos' | undefined,
        melds,
      }
    }
    case 'lay-off':
      if (candidate.jokerEnd !== undefined && candidate.jokerEnd !== 'low' && candidate.jokerEnd !== 'high') return null
      return withCard && Number.isSafeInteger(candidate.meldIndex)
        ? {
            type: 'lay-off',
            cardId: candidate.cardId as string,
            meldIndex: candidate.meldIndex as number,
            jokerEnd: candidate.jokerEnd as 'low' | 'high' | undefined,
          }
        : null
    default:
      return null
  }
}

async function saveGame(
  admin: SupabaseClient,
  roomId: string,
  expectedVersion: number,
  state: DigitalChinchonState,
  memberId: string,
  eventType: string,
  eventData: Record<string, unknown>,
): Promise<Response> {
  const { data, error } = await admin.rpc('save_chinchon_game', {
    p_room_id: roomId,
    p_expected_version: expectedVersion,
    p_state: state,
    p_view: publicView(state),
    p_hands: privateHands(state),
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
  if (room.game_type !== 'chinchon') return json({ error: 'wrong-game' }, 409)

  const { data: memberRows } = await admin
    .from('room_members')
    .select('id, display_name, seat, auth_user_id, is_host, is_bot, last_seen_at, auto_play, expelled')
    .eq('room_id', roomId)
    .order('seat')
  const members = (memberRows ?? []) as Member[]
  const me = members.find((member) => !member.is_bot && !member.expelled && member.auth_user_id === userData.user.id)
  if (!me) return json({ error: 'not-a-player' }, 403)

  if (action.type === 'start-game') {
    if (!me.is_host) return json({ error: 'not-host' }, 403)
    if (room.status !== 'waiting') return json({ error: 'invalid-phase' }, 409)
    const seats = members.map((member) => member.is_bot
      ? { id: member.id, name: member.display_name, bot: true as const }
      : { id: member.id, name: member.display_name })
    const started = startDigitalGame(seats, me.id, secureRandom)
    if (!started.ok) return json({ error: started.error }, 400)
    return saveGame(admin, roomId, 0, started.state, me.id, 'chinchon_game_started', {})
  }

  const { data: game } = await admin.from('room_games').select('state, version').eq('room_id', roomId).maybeSingle()
  if (!game) return json({ error: 'game-not-started' }, 409)

  // Quien haya entrado en la sala con la partida empezada se sienta entre rondas.
  const current = game.state as DigitalChinchonState
  const seated = addLateSeats(current, members.filter((member) => !member.is_bot && !member.expelled).map((member) => ({ id: member.id, name: member.display_name })))
  if (action.type === 'join-game') {
    if (seated === current) return json({ ok: true, version: game.version })
    return saveGame(admin, roomId, Number(game.version), seated, me.id, 'chinchon_player_joined', {})
  }

  // En pausa solo se admiten las herramientas del anfitrión: jugar por el ausente (en la sala), expulsarlo o acabar.
  const absent = absentPlayers(seated, members, me.id)
  if (absent.length > 0 && action.type !== 'expel' && action.type !== 'end-game') return json({ error: 'paused', absent }, 409)

  if (action.type === 'expel') {
    const result = applyDigitalAction(seated, me.id, action, secureRandom)
    if (!result.ok) return json({ error: result.error }, 400)
    const response = await saveGame(admin, roomId, Number(game.version), result.state, me.id, 'chinchon_expel', { ...action })
    if (response.ok) await admin.from('room_members').update({ expelled: true, auto_play: false }).eq('id', action.playerId).eq('room_id', roomId)
    return response
  }

  if (action.type === 'bot-step') {
    const autoPlayIds = members.filter((member) => member.auto_play && !member.expelled).map((member) => member.id)
    const move = nextChinchonBotAction(seated, autoPlayIds)
    if (!move) return json({ ok: true, version: game.version, idle: true })
    const played = applyDigitalAction(seated, move.botId, move.action, secureRandom)
    if (!played.ok) return json({ error: played.error }, 400)
    return saveGame(admin, roomId, Number(game.version), played.state, move.botId, `chinchon_${move.action.type}`, publicEventData(move.action))
  }

  const result = applyDigitalAction(seated, me.id, action, secureRandom)
  if (!result.ok) return json({ error: result.error }, 400)
  return saveGame(admin, roomId, Number(game.version), result.state, me.id, `chinchon_${action.type}`, publicEventData(action))
})
