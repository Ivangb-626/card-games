// Árbitro común de las salas con código: autentica, carga la sala y sus miembros, pausa la partida si falta alguien,
// juega por la máquina y guarda cada jugada con control de versión. Cada juego aporta su motor (`engines.ts`) y lo
// que le es propio. Solo existe en las Edge Functions: no se copia desde src/domain.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { EngineContext, GameEngine, MatchSeat } from './gameEngine.ts'

export type RoomMember = {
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

export type RoomRow = {
  id: string
  status: string
  game_type: string
  physical: boolean | null
}

/** Lo que sabe el servidor de la petición: la sala, sus miembros y quién la hace. */
export type RoomRequest = {
  admin: SupabaseClient
  roomId: string
  room: RoomRow
  members: RoomMember[]
  me: RoomMember
  context: EngineContext
}

export type SaveGame<S> = (state: S, memberId: string, eventType: string, eventData: Record<string, unknown>) => Promise<Response>

/** La partida guardada (`stored`), la misma ya preparada con lo que dice la sala y cómo guardar la siguiente versión. */
export type LoadedGame<S> = RoomRequest & {
  stored: S
  state: S
  version: number
  save: SaveGame<S>
}

/**
 * Configuración de un juego. Sus peticiones (`Action`) incluyen dos comunes: `start-game`, del anfitrión, y `bot-step`,
 * que cualquiera de la sala envía para que juegue la máquina cuando toca.
 */
export type RoomGameConfig<S, A, V, H, E extends string, Setup, Action extends { type: string }> = {
  engine: GameEngine<S, A, V, H, E, Setup>
  /** Prefijo de los eventos: con `chinchon`, un descarte se guarda como `chinchon_discard`. */
  eventPrefix: string
  readAction: (value: unknown) => Action | null
  /** El anfitrión puede pedir que la máquina juegue por un ausente (`auto_play`). */
  autoPlay: boolean
  /** Un expulsado puede seguir enviando peticiones; el motor decide cuáles admite. */
  expelledMayCall?: boolean
  /** Asientos y configuración con los que empieza la partida, y los datos del evento de inicio. */
  setup: (request: RoomRequest, action: Action) => { seats: MatchSeat[]; setup: Setup; eventData: Record<string, unknown> }
  /**
   * Revancha: asientos y configuración de la partida nueva a partir de la terminada (mismas reglas). `seats` son los
   * miembros de la sala que siguen en ella, bots incluidos, sin los expulsados; el juego puede quitar los que no juegan.
   */
  rematch: (state: S, request: RoomRequest, seats: MatchSeat[]) => { seats: MatchSeat[]; setup: Setup }
  /** Ajusta el estado guardado a la sala actual (asientos nuevos, ausentes que juega la máquina). */
  prepare?: (state: S, request: RoomRequest) => S
  /** Jugadas propias de la sala, que se tratan antes de la pausa. Devuelve `null` si no es una de ellas. */
  handle?: (action: Action, game: LoadedGame<S>) => Promise<Response | null>
  /** Jugadas admitidas con la partida en pausa por un ausente. */
  allowedWhilePaused?: (action: Action) => boolean
  /** Jugada del motor a partir de la petición. */
  toEngineAction: (action: Action, me: RoomMember) => A
  /** Datos públicos del evento: nunca cartas ocultas. */
  eventData: (action: A) => Record<string, unknown>
  /** Código HTTP de un rechazo del motor; 400 si no se indica. */
  errorStatus?: (error: E) => number
  /** Si la jugada de la máquina se rechaza, se responde como si no hubiera nada que hacer en lugar de con error. */
  idleOnBotError?: boolean
}

/** Tras 30 s sin latido un jugador está ausente y la partida queda en pausa (`room_presence`). */
const ABSENT_AFTER_MS = 30_000

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

export function secureRandom(): number {
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return value[0] / 2 ** 32
}

/** Jugadores ausentes por los que nadie juega: mientras haya alguno, la partida está en pausa. */
function absentPlayers(waiting: string[], members: RoomMember[], callerId: string, autoPlay: boolean): string[] {
  const now = Date.now()
  const awaited = new Set(waiting)
  return members
    .filter((member) => !member.is_bot && !(autoPlay && member.auto_play) && !member.expelled && member.id !== callerId)
    .filter((member) => awaited.has(member.id))
    .filter((member) => now - new Date(member.last_seen_at).getTime() > ABSENT_AFTER_MS)
    .map((member) => member.id)
}

function saver<S, A, V, H, E extends string, Setup>(
  engine: GameEngine<S, A, V, H, E, Setup>,
  admin: SupabaseClient,
  roomId: string,
  expectedVersion: number,
): SaveGame<S> {
  return async (state, memberId, eventType, eventData) => {
    // save_chinchon_game es genérica: guarda el estado, la vista común y las manos con control de versión.
    const { data, error } = await admin.rpc('save_chinchon_game', {
      p_room_id: roomId,
      p_expected_version: expectedVersion,
      p_state: state,
      p_view: engine.publicView(state),
      p_hands: engine.privateHands(state),
      p_member_id: memberId,
      p_event_type: eventType,
      p_event_data: eventData,
      p_room_status: engine.summary(state).status === 'finished' ? 'finished' : 'playing',
    })
    if (error) {
      const conflict = error.message.includes('version_conflict')
      return json({ error: conflict ? 'version-conflict' : 'save-failed' }, conflict ? 409 : 500)
    }
    return json({ ok: true, version: data })
  }
}

export function serveRoomGame<S, A, V, H, E extends string, Setup, Action extends { type: string }>(
  game: RoomGameConfig<S, A, V, H, E, Setup, Action>,
): void {
  const { engine, eventPrefix } = game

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
    const action = game.readAction(body.action)
    if (!roomId || !action) return json({ error: 'invalid-request' }, 400)

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
    const { data: room } = await admin.from('rooms').select('id, status, game_type, physical').eq('id', roomId).maybeSingle()
    if (!room) return json({ error: 'room-not-found' }, 404)
    if (room.game_type !== engine.game) return json({ error: 'wrong-game' }, 409)

    const { data: memberRows } = await admin
      .from('room_members')
      .select('id, display_name, seat, auth_user_id, is_host, is_bot, last_seen_at, auto_play, expelled')
      .eq('room_id', roomId)
      .order('seat')
    const members = (memberRows ?? []) as RoomMember[]
    const me = members.find((member) => !member.is_bot && (game.expelledMayCall || !member.expelled) && member.auth_user_id === userData.user.id)
    if (!me) return json({ error: 'not-a-player' }, 403)
    const roomRequest: RoomRequest = { admin, roomId, room: room as RoomRow, members, me, context: { now: Date.now(), random: secureRandom } }

    if (action.type === 'start-game') {
      if (!me.is_host) return json({ error: 'not-host' }, 403)
      if (room.status !== 'waiting') return json({ error: 'invalid-phase' }, 409)
      const { seats, setup, eventData } = game.setup(roomRequest, action)
      const started = engine.start(seats, setup, roomRequest.context)
      if (!started.ok) return json({ error: started.error }, 400)
      return saver(engine, admin, roomId, 0)(started.state, me.id, `${eventPrefix}_game_started`, eventData)
    }

    const { data: saved } = await admin.from('room_games').select('state, version').eq('room_id', roomId).maybeSingle()
    if (!saved) return json({ error: 'game-not-started' }, 409)
    const version = Number(saved.version)
    const stored = saved.state as S
    const state = game.prepare ? game.prepare(stored, roomRequest) : stored
    const loaded: LoadedGame<S> = { ...roomRequest, stored, state, version, save: saver(engine, admin, roomId, version) }

    // Revancha: el anfitrión empieza otra partida igual con la terminada, en la misma sala.
    if (action.type === 'rematch') {
      if (!me.is_host) return json({ error: 'not-host' }, 403)
      if (engine.summary(stored).status !== 'finished') return json({ error: 'invalid-phase' }, 409)
      const seats = members.filter((member) => !member.expelled).map((member) => member.is_bot
        ? { id: member.id, name: member.display_name, bot: true as const }
        : { id: member.id, name: member.display_name })
      const next = game.rematch(stored, roomRequest, seats)
      const started = engine.start(next.seats, next.setup, roomRequest.context)
      if (!started.ok) return json({ error: started.error }, 400)
      return loaded.save(started.state, me.id, `${eventPrefix}_rematch`, {})
    }

    const handled = game.handle ? await game.handle(action, loaded) : null
    if (handled) return handled

    const absent = absentPlayers(engine.waitsFor(state), members, me.id, game.autoPlay)
    if (absent.length > 0 && !game.allowedWhilePaused?.(action)) return json({ error: 'paused', absent }, 409)

    if (action.type === 'bot-step') {
      const autoPlayIds = game.autoPlay ? members.filter((member) => member.auto_play && !member.expelled).map((member) => member.id) : []
      const move = engine.nextBotMove(state, roomRequest.context, autoPlayIds)
      if (!move || 'wait' in move) return json({ ok: true, version, idle: true, wait: move ? move.wait : null })
      const played = engine.apply(state, move.actorId, move.action, roomRequest.context)
      if (!played.ok) return game.idleOnBotError ? json({ ok: true, version, idle: true }) : json({ error: played.error }, 400)
      return loaded.save(played.state, move.actorId, `${eventPrefix}_${actionType(move.action)}`, game.eventData(move.action))
    }

    const engineAction = game.toEngineAction(action, me)
    const result = engine.apply(state, me.id, engineAction, roomRequest.context)
    if (!result.ok) return json({ error: result.error }, game.errorStatus?.(result.error) ?? 400)
    return loaded.save(result.state, me.id, `${eventPrefix}_${actionType(engineAction)}`, game.eventData(engineAction))
  })
}

function actionType(action: unknown): string {
  return (action as { type: string }).type
}
