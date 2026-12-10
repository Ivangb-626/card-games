import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, TouchEvent, WheelEvent } from 'react'
import {
  canCloseRound,
  canRejoin,
  canReopenRound,
  canStartNextRound,
  eliminationScoreOf,
  getBustRoundPoints,
  getLowestScorePlayers,
  getMissingRoundScores,
  MAX_PLAYERS,
  MAX_ROUND_POINTS,
  getRejoinScore,
  getWinners,
  isGameFinished,
  isPlayerEliminated,
  PhysicalGame,
  PhysicalGameError,
  SetupError,
  TRADITIONAL_MAX_PLAYERS,
} from './domain/physicalGame'
import { physicalChinchonScoreboard, type PhysicalChinchonAction } from './domain/engines'
import { defaultVariants, type ChinchonVariants } from './domain/variants'
import { VariantsPanel } from './ui/VariantsPanel'
import { ShareResultButton } from './ui/ShareResultButton'
import { useKeepAwake } from './ui/gameEffects'
import { GenericCounter } from './ui/GenericCounter'
import { clearPhysicalGame, loadPhysicalGame, savePhysicalGame } from './infrastructure/storage/physicalGameStorage'
import { createGuestIdentity } from './domain/identity'
import type { DigitalRoom } from './domain/room'
import { loadGuestIdentity, saveGuestIdentity } from './infrastructure/storage/guestIdentityStorage'
import { clearSavedDigitalRoom, loadSavedDigitalRoom, saveDigitalRoom } from './infrastructure/storage/digitalRoomStorage'
import { DigitalChinchonRoom } from './ui/DigitalChinchonRoom'
import { DigitalPokerRoom } from './ui/DigitalPokerRoom'
import { DigitalRatscrewRoom } from './ui/DigitalRatscrewRoom'
import { DigitalBriscaRoom } from './ui/DigitalBriscaRoom'
import { DigitalEscobaRoom } from './ui/DigitalEscobaRoom'
import { DigitalTuteRoom } from './ui/DigitalTuteRoom'
import { DigitalCinquilloRoom } from './ui/DigitalCinquilloRoom'
import { DigitalSieteRoom } from './ui/DigitalSieteRoom'
import { DigitalBlackjackRoom } from './ui/DigitalBlackjackRoom'
import { RatscrewLocal } from './ui/RatscrewLocal'
import { LocalBrisca } from './ui/LocalBrisca'
import { BriscaCounter } from './ui/BriscaCounter'
import { LocalEscoba } from './ui/LocalEscoba'
import { EscobaCounter } from './ui/EscobaCounter'
import { LocalTute } from './ui/LocalTute'
import { TuteCounter } from './ui/TuteCounter'
import { LocalCinquillo } from './ui/LocalCinquillo'
import { CinquilloCounter } from './ui/CinquilloCounter'
import { LocalSiete } from './ui/LocalSiete'
import { SieteCounter } from './ui/SieteCounter'
import { LocalBlackjack } from './ui/LocalBlackjack'
import { BlackjackCounter } from './ui/BlackjackCounter'
import { LocalKlondike } from './ui/LocalKlondike'
import { KlondikeCounter } from './ui/KlondikeCounter'
import { LocalMus } from './ui/LocalMus'
import { DigitalMusRoom } from './ui/DigitalMusRoom'
import { DigitalKlondikeRoom } from './ui/DigitalKlondikeRoom'
import { LocalGin } from './ui/LocalGin'
import { GinCounter } from './ui/GinCounter'
import { DigitalGinRoom } from './ui/DigitalGinRoom'
import { LocalSpades } from './ui/LocalSpades'
import { SpadesCounter } from './ui/SpadesCounter'
import { DigitalSpadesRoom } from './ui/DigitalSpadesRoom'
import { LocalHearts } from './ui/LocalHearts'
import { HeartsCounter } from './ui/HeartsCounter'
import { DigitalHeartsRoom } from './ui/DigitalHeartsRoom'
import { LocalOcho } from './ui/LocalOcho'
import { OchoCounter } from './ui/OchoCounter'
import { DigitalOchoRoom } from './ui/DigitalOchoRoom'
import { MusCounter } from './ui/MusCounter'
import { LocalChinchon } from './ui/LocalChinchon'
import { LocalPoker } from './ui/LocalPoker'
import { PhysicalPokerTable } from './ui/PhysicalPokerTable'
import { readSupabasePublicConfig } from './infrastructure/supabase/config'
import {
  createRoomInSupabase,
  joinRoomInSupabase,
  type RoomRepositoryError,
  getRoomFromSupabase,
  subscribeToRoomInSupabase,
} from './infrastructure/supabase/roomRepository'
import type { Language } from './ui/language'
import { useAppSettings } from './ui/useAppSettings'
import { toggleFavorite, type GameMode } from './domain/appSettings'
import { LanguageToggle } from './ui/LanguageToggle'
import { gameMode, modeNames, SettingsButton, SettingsPage } from './ui/SettingsMenu'
import { gameCopy, GameSelection } from './ui/GameSelection'
import { LoginPrompt, loginPromptDismissed } from './ui/LoginPrompt'
import { HowToPlay } from './ui/HowToPlay'
import { CardGallery, LearnGamePage, LearnHub } from './ui/LearnMode'
import { learnCopy } from './ui/learnCopy'
import { useOnline } from './ui/useOnline'
import { AccountButton } from './ui/AccountButton'
import { AccountPage } from './ui/AccountPage'
import { useAccount } from './ui/useAccount'
import { useRoomHeartbeat } from './ui/RoomPresence'
import { routePath, type Route } from './ui/routes'
import { useRoute } from './ui/useRoute'

const ROOM_REFRESH_MS = 5000

type View = Exclude<Route['name'], 'room'>
type DigitalError = { field: 'name' | 'code' | 'general'; message: string }

/** Errores de sala que se muestran junto al campo que los produjo. */
const ROOM_ERROR_FIELDS: Partial<Record<RoomRepositoryError, DigitalError['field']>> = {
  'room-not-found': 'code',
  'room-full': 'code',
  'game-started': 'code',
  'name-duplicate': 'name',
}
type RoundEdit =
  | { kind: 'adjust'; amount: number }
  | { kind: 'value'; points: number }
  | { kind: 'type'; raw: string }
type PendingRoundEdit = { playerId: string; edit: RoundEdit; quickLabel?: string }

/**
 * `locks`: tras pulsarlo, el siguiente cambio del jugador en la ronda pide confirmación.
 * `tone`: en Chinchón menos puntos es mejor, así que −10/−50 son favorables (verde) y +5/+10 desfavorables (coral); 0 es neutro.
 */
const QUICK_ROUND_EDITS: { label: string; edit: RoundEdit; locks: boolean; tone: 'good' | 'neutral' | 'bad' }[] = [
  { label: '−10', edit: { kind: 'value', points: -10 }, locks: true, tone: 'good' },
  { label: '−50', edit: { kind: 'value', points: -50 }, locks: true, tone: 'good' },
  { label: '0', edit: { kind: 'value', points: 0 }, locks: true, tone: 'neutral' },
  { label: '+5', edit: { kind: 'adjust', amount: 5 }, locks: false, tone: 'bad' },
  { label: '+10', edit: { kind: 'adjust', amount: 10 }, locks: false, tone: 'bad' },
]

const copy = {
  es: {
    eyebrow: 'MESA ABIERTA · MVP VISUAL',
    title: 'Tus cartas, tu mesa, tu ritmo.',
    intro: 'Una base clara para jugar con cartas físicas hoy y preparar partidas digitales privadas mañana.',
    primary: 'Explorar la galería',
    secondary: 'Ver modos de juego',
    physical: 'Contadores',
    physicalText: 'Juegas con cartas de verdad y la app lleva los puntos o las fichas, incluso sin red.',
    digital: 'Salas con código',
    digitalText: 'Cada uno desde su móvil en una sala privada por invitación, con amigos o contra bots.',
    appName: 'Naipza',
    accountTitle: 'Cuenta',
    settingsTitle: 'Ajustes',
    local: 'Todo en uno',
    localText: 'Todo en un solo móvil: os lo pasáis en cada turno o jugáis contra bots, sin conexión.',
    gameSelectionLocalIntro: 'Juegos para jugar en este dispositivo, sin sala y sin conexión.',
    pokerChoiceTitle: 'Póker con cartas reales',
    pokerChoiceIntro: 'Jugáis con una baraja de verdad y la app lleva las fichas, las ciegas y los botes. Elige cómo:',
    pokerOneDevice: 'Un solo dispositivo',
    pokerOneDeviceText: 'Un móvil o tableta en el centro de la mesa lleva toda la partida.',
    pokerEachPhone: 'Cada uno desde su móvil',
    pokerEachPhoneText: 'Sala con código: cada jugador apuesta desde su móvil y el anfitrión asigna los botes.',
    pokerRoomTitle: 'Póker en sala con cartas reales',
    pokerPhysicalEntryIntro: 'Crea la sala o entra con su código. Las cartas son reales: la app no reparte, el anfitrión asigna los botes y aprueba las recompras. De 2 a 9 jugadores.',
    offline: 'No hay conexión a internet. Las salas con código la necesitan; los contadores y el modo todo en uno funcionan sin ella.',
    favoritesTitle: 'Tus juegos',
    backHome: 'Volver al inicio',
    homeIntro: 'Lleva el marcador de una partida en la mesa o juega una partida privada con amigos.',
    roomTitle: (code: string) => `Sala ${code}`,
    digitalEntryTitle: 'Crear o entrar en una sala',
    digitalEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 4 jugadores, y en la sala puedes añadir bots.',
    inviteIntro: (code: string) => `Te han invitado a la sala ${code}. Escribe tu nombre temporal y pulsa «Entrar».`,
    supabaseMissing: 'Falta la configuración pública de Supabase en este entorno. No se abrirá una sala simulada.',
    restoringRoom: (code: string) => `Volviendo a la sala ${code}…`,
    guestNameLabel: 'Nombre temporal',
    createRoom: 'Crear sala',
    creatingRoom: 'Creando sala…',
    roomOr: 'o',
    joinCodeLabel: 'Código de invitación',
    joinRoom: 'Entrar',
    joiningRoom: 'Entrando…',
    nameRequired: 'Escribe un nombre temporal.',
    codeRequired: 'Introduce el código de invitación.',
    createFailed: 'No se pudo crear la sala.',
    joinFailed: 'No se pudo entrar en la sala.',
    roomErrors: {
      'not-configured': 'Supabase no está configurado en este entorno.',
      'guest-session-failed': 'No se pudo iniciar la sesión de invitado en Supabase. Comprueba que el inicio de sesión anónimo está activado.',
      'room-not-found': 'El código no es válido o la sala ha caducado.',
      'room-full': 'La sala está llena.',
      'name-duplicate': 'Ya hay alguien con ese nombre en la sala.',
      'game-started': 'No se puede entrar ahora en esa sala: la partida ha terminado o, en el Chinchón, está a mitad de ronda (se puede entrar entre rondas).',
      'not-host': 'Solo el anfitrión puede hacer eso.',
      expelled: 'El anfitrión te ha expulsado de esa sala.',
    },
    featured: 'Estados de la mesa',
    featuredText: 'Diseñamos la experiencia alrededor de un estado visible y fácil de corregir.',
    lobby: 'Esperando jugadores',
    lobbyText: 'Sala lista · código 4K7M',
    turn: 'Turno propio',
    turnText: 'Tus acciones principales siempre están a mano.',
    reconnect: 'Reconexión',
    reconnectText: 'El asiento y el progreso se conservan.',
    spanish: 'Baraja española',
    american: 'Baraja americana',
    all: 'Todas',
    demo: 'Demostración visual',
    demoText: 'Estas cartas son datos de muestra; las reglas llegarán en una fase posterior.',
    back: 'Volver a modos',
    open: 'Abrir',
    demoStatus: 'Demo visual',
    ready: 'Preparado',
    demoValue: 'Muestra',
    safe: 'Demo',
    homeLabel: 'Naipza, inicio',
    note: 'Diseñado para una acción clara por contexto.',
    languageLabel: 'Idioma',
    filterLabel: 'Filtrar baraja',
    modesLabel: 'Modos disponibles',
    heroCardsLabel: 'Cartas de demostración',
    gameSelectionTitle: 'Elige un juego',
    gameSelectionPhysicalIntro: 'Selecciona el juego que quieres gestionar en una partida física.',
    gameSelectionDigitalIntro: 'Selecciona el juego con el que quieres preparar una partida digital.',
    botsIntro: 'Cada uno juega desde su móvil. Si no sois suficientes, al preparar la sala el anfitrión puede añadir bots: juegan solos, con las mismas reglas y sin ver las cartas de nadie.',
    spanishDeckGroup: 'Baraja española',
    englishDeckGroup: 'Baraja americana',
    chinchonText: 'Marcador físico para partidas de 2 a 4 jugadores (hasta 6 si queréis).',
    chinchonDigitalText: 'Partida privada por invitación, de 2 a 4 jugadores.',
    pokerDigitalText: "Texas Hold'em en una sala privada: cada uno ve sus cartas y apuesta desde su móvil.",
    pokerDigitalTitle: 'Póker digital',
    ratscrewTitle: 'Egyptian Ratscrew',
    ratscrewLocalTitle: 'Egyptian Ratscrew en este dispositivo',
    ratscrewPlayerRange: '2–6 jugadores',
    ratscrewText: 'Juego de reflejos: pon carta por turnos y golpea el montón con dobles o sándwich. En sala o en este dispositivo.',
    ratscrewEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 6 jugadores, con bots, y solo se entra antes de empezar.',
    briscaEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 4 jugadores (con 4, por parejas), con bots, y solo se entra antes de empezar.',
    escobaEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 4 jugadores (con 4, por parejas), con bots, y solo se entra antes de empezar.',
    tuteEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 4 jugadores (con 4, por parejas), con bots, y solo se entra antes de empezar.',
    cinquilloEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 3 a 6 jugadores, con bots, y solo se entra antes de empezar.',
    sieteEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 1 a 6 jugadores contra la banca de la máquina, con bots, y solo se entra antes de empezar.',
    ratscrewLocal: 'Jugar en este dispositivo',
    ratscrewLocalText: 'Sin sala: una o dos personas en la misma pantalla, con bots.',
    pokerEntryIntro: 'Tu nombre temporal se guarda en este dispositivo. La partida admite de 2 a 9 jugadores, puedes añadir bots en la sala y se puede entrar a mirar con la partida empezada.',
    selectGame: 'Seleccionar',
    chinchonDigitalTitle: 'Chinchón digital',
    chinchonDigitalIntro: 'La navegación está lista. Las reglas y las salas privadas se incorporarán en una fase posterior.',
    notAvailableYet: 'Funcionalidad en preparación',
    backToMode: 'Volver',
    playerRange: '2–4 jugadores',
    pokerPlayerRange: '2–9 jugadores',
    pokerPhysicalText: "Cartas reales y fichas en un solo dispositivo: apuestas, ciegas y botes de Texas Hold'em.",
    pokerTitle: 'Póker',
    cups: 'Copas',
    spades: 'Espadas',
    setupTitle: 'Configura la partida',
    setupIntro: 'Añade de 2 a 4 jugadores para crear sus contadores de puntuación. Si queréis, podéis llegar hasta 6.',
    playerName: (number: number) => `Nombre del jugador ${number}`,
    addPlayer: 'Añadir jugador',
    removePlayer: 'Quitar',
    startGame: 'Iniciar partida',
    playerCountError: 'La partida necesita entre 2 y 6 jugadores.',
    extraPlayerConfirmText: (number: number) => `Lo tradicional en Chinchón es jugar de 2 a 4. ¿Seguro que quieres añadir un ${number}.º jugador?`,
    extraPlayerConfirm: 'Sí, añadir',
    emptyNameError: 'Escribe un nombre para cada jugador.',
    duplicateNameError: 'Cada jugador debe tener un nombre distinto.',
    scoresTitle: 'Marcador de Chinchón',
    scoreLabel: 'puntos',
    scoreNote: 'Escribe los puntos de la ronda (máximo 70; en negativo solo -10 o -50) o usa − y +, la rueda del ratón o desliza arriba y abajo sobre cada jugador.',
    decreaseScore: (name: string) => `Restar un punto a la ronda de ${name}`,
    increaseScore: (name: string) => `Sumar un punto a la ronda de ${name}`,
    quickEditLabel: (label: string, name: string) => label.startsWith('+') ? `Sumar ${label.slice(1)} a los puntos de ${name} en esta ronda` : `Poner ${label} como puntos de ${name} en esta ronda`,
    bust: 'Pasarse',
    bustLabel: (name: string, points: number, limit: number) => `Pasarse: poner ${points} puntos a ${name} en esta ronda para llegar a ${limit}`,
    quickConfirmText: (label: string, name: string) => `Has hecho clic en ${label}. ¿Seguro que quieres modificar más los puntos de ${name} en esta ronda?`,
    quickConfirm: 'Sí, modificar',
    cancel: 'Cancelar',
    endGame: 'Acabar partida',
    endGameConfirmText: '¿Acabar la partida ahora? Se mostrará el resumen final sin ganador.',
    endGameMidRoundConfirmText: '¿Acabar la partida ahora? Los puntos de esta ronda no se contarán y se mostrará el resumen final sin ganador.',
    endedEarlyStatus: (names: string[]) => `Partida terminada antes de tiempo, sin ganador. ${names.length === 1 ? `${names[0]} es quien tiene` : `${names.join(' y ')} son quienes tienen`} menos puntos.`,
    winnerBadge: 'Ganador',
    lowestBadge: 'Menos puntos',
    endGameConfirm: 'Sí, acabar',
    roundLabel: (round: number) => `Ronda ${round}`,
    drawDealer: 'Sortear quién reparte',
    redrawDealer: 'Volver a sortear',
    dealerIs: (name: string) => `Reparte ${name}`,
    dealerBadge: 'Reparte',
    totalLabel: 'Total',
    roundPointsLabel: (name: string) => `Puntos de ${name} en esta ronda`,
    roundPointsShort: 'Esta ronda',
    sittingOut: 'No juega esta ronda',
    eliminatedBadge: 'Fuera',
    rejoinCount: (count: number) => count === 1 ? '1 reenganche' : `${count} reenganches`,
    summaryTitle: 'Fin de la partida',
    summaryRounds: (count: number) => count === 1 ? '1 ronda' : `${count} rondas`,
    summaryStandings: 'Clasificación final',
    summaryByRound: 'Resumen ronda a ronda',
    summaryRoundColumn: 'Ronda',
    summaryRejoin: (score: number) => `↺ reenganche a ${score}`,
    backToHome: 'Volver al inicio',
    roundOpenStatus: 'Introduce los puntos de cada jugador en esta ronda.',
    roundMissing: (count: number) => count === 1 ? 'Falta 1 puntuación por introducir.' : `Faltan ${count} puntuaciones por introducir.`,
    roundReady: 'Todas las puntuaciones están introducidas.',
    roundClosedStatus: (round: number) => `Ronda ${round} cerrada. Puntuaciones guardadas.`,
    rejoinStatus: (limit: number) => `Quien tenga ${limit} puntos o más puede reengancharse antes de empezar la siguiente ronda.`,
    closeRound: 'Cerrar ronda',
    reopenRound: 'Deshacer cierre',
    nextRound: (round: number) => `Empezar ronda ${round}`,
    rejoin: (score: number) => `Reengancharse con ${score}`,
    rejoinLabel: (name: string, score: number) => `Reenganchar a ${name} con ${score} puntos`,
    winnerStatus: (names: string[]) => `Fin de la partida: ${names.length === 1 ? 'gana' : 'ganan'} ${names.join(' y ')}.`,
    newGame: 'Nueva partida',
    rematch: 'Revancha',
    invalidScore: 'Esa puntuación no es válida.',
    invalidNegativeError: 'En negativo solo se permiten -10 y -50.',
    missingScorePlayer: 'No se encontró ese jugador en la partida.',
    playerEliminatedError: 'Ese jugador está fuera y no juega esta ronda.',
    roundClosedError: 'La ronda ya está cerrada.',
    roundOpenError: 'Cierra la ronda antes de empezar la siguiente.',
    missingScoresError: 'Faltan puntuaciones por introducir.',
    gameFinishedError: 'La partida ha terminado.',
    notEnoughPlayersError: 'Se necesitan al menos dos jugadores en juego para continuar.',
    rejoinUnavailableError: 'El reenganche solo está disponible entre rondas para quien haya quedado fuera.',
    reopenUnavailableError: 'Ya no se puede deshacer: alguien se ha reenganchado con esta ronda.',
    storageLoading: 'Recuperando la partida guardada…',
    storageSaved: 'Partida guardada en este dispositivo.',
    storageUnavailable: 'No se puede acceder al almacenamiento local. La partida solo estará disponible mientras esta pestaña permanezca abierta.',
    storageInvalid: 'El guardado local no se puede leer. Inicia una partida nueva para sustituirlo.',
    storageSaveError: 'No se pudo guardar la partida. Seguirá disponible en esta pestaña.',
    footer: 'Responsive · teclado · contraste AA',
  },
  en: {
    eyebrow: 'OPEN TABLE · VISUAL MVP',
    title: 'Your cards, your table, your pace.',
    intro: 'A clear foundation for playing with physical cards today and preparing private digital games tomorrow.',
    secondary: 'View game modes',
    physical: 'Scorekeepers',
    physicalText: 'You play with real cards and the app keeps the points or chips, even offline.',
    digital: 'Code rooms',
    digitalText: 'Each from their own phone in a private invite-only room, with friends or against bots.',
    appName: 'Naipza',
    accountTitle: 'Account',
    settingsTitle: 'Settings',
    local: 'All in one',
    localText: 'Everything on one phone: pass it around each turn or play against bots, offline.',
    gameSelectionLocalIntro: 'Games to play on this device, with no room and no connection.',
    pokerChoiceTitle: 'Poker with real cards',
    pokerChoiceIntro: 'You play with a real deck and the app keeps the chips, blinds and pots. Choose how:',
    pokerOneDevice: 'One device',
    pokerOneDeviceText: 'A phone or tablet in the middle of the table runs the whole game.',
    pokerEachPhone: 'Each from their phone',
    pokerEachPhoneText: 'Room with a code: each player bets from their phone and the host awards the pots.',
    pokerRoomTitle: 'Poker room with real cards',
    pokerPhysicalEntryIntro: 'Create the room or join with its code. The cards are real: the app does not deal, the host awards pots and approves rebuys. 2 to 9 players.',
    offline: 'No internet connection. Code rooms need one; scorekeepers and the all-in-one mode work without it.',
    favoritesTitle: 'Your games',
    backHome: 'Back to home',
    homeIntro: 'Keep score for a game at the table or play a private game with friends.',
    roomTitle: (code: string) => `Room ${code}`,
    digitalEntryTitle: 'Create or join a room',
    digitalEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 4 players, and you can add bots in the room.',
    inviteIntro: (code: string) => `You have been invited to room ${code}. Enter your temporary name and press "Join".`,
    supabaseMissing: 'The public Supabase configuration is missing here. No simulated room will be opened.',
    restoringRoom: (code: string) => `Returning to room ${code}…`,
    guestNameLabel: 'Temporary name',
    createRoom: 'Create room',
    creatingRoom: 'Creating room…',
    roomOr: 'or',
    joinCodeLabel: 'Invite code',
    joinRoom: 'Join',
    joiningRoom: 'Joining…',
    nameRequired: 'Enter a temporary name.',
    codeRequired: 'Enter the invite code.',
    createFailed: 'The room could not be created.',
    joinFailed: 'Could not join the room.',
    roomErrors: {
      'not-configured': 'Supabase is not configured here.',
      'guest-session-failed': 'The guest session could not be started in Supabase. Check that anonymous sign-ins are enabled.',
      'room-not-found': 'The code is not valid or the room has expired.',
      'room-full': 'The room is full.',
      'name-duplicate': 'Someone in the room already has that name.',
      'game-started': 'You cannot join that room right now: the game is over or, in Chinchón, a round is in progress (you can join between rounds).',
      'not-host': 'Only the host can do that.',
      expelled: 'The host removed you from that room.',
    },
    featured: 'Table states',
    featuredText: 'The experience is built around visible, recoverable state.',
    lobby: 'Waiting for players',
    lobbyText: 'Room ready · code 4K7M',
    turn: 'Your turn',
    turnText: 'Primary actions are always within reach.',
    reconnect: 'Reconnecting',
    reconnectText: 'Seat and progress are kept safe.',
    spanish: 'Spanish deck',
    american: 'American deck',
    all: 'All',
    demo: 'Visual demo',
    demoText: 'These cards are sample data; rules arrive in a later phase.',
    back: 'Back to modes',
    open: 'Open',
    demoStatus: 'Visual demo',
    ready: 'Ready',
    demoValue: 'Sample',
    safe: 'Demo',
    homeLabel: 'Naipza, home',
    note: 'Designed around one clear action at a time.',
    languageLabel: 'Language',
    filterLabel: 'Filter deck',
    modesLabel: 'Available modes',
    heroCardsLabel: 'Demo cards',
    gameSelectionTitle: 'Choose a game',
    gameSelectionPhysicalIntro: 'Choose the game you want to manage for an in-person match.',
    gameSelectionDigitalIntro: 'Choose the game you want to use for a private digital match.',
    botsIntro: "Everyone plays from their own phone. If you are short of players, the host can add bots when setting up the room: they play on their own, with the same rules and without seeing anyone's cards.",
    spanishDeckGroup: 'Spanish deck',
    englishDeckGroup: 'American deck',
    chinchonText: 'Physical scorekeeper for 2 to 4 players (up to 6 if you like).',
    chinchonDigitalText: 'Private invite-only game for 2 to 4 players.',
    pokerDigitalText: "Texas Hold'em in a private room: everyone sees their own cards and bets from their phone.",
    pokerDigitalTitle: 'Digital poker',
    ratscrewTitle: 'Egyptian Ratscrew',
    ratscrewLocalTitle: 'Egyptian Ratscrew on this device',
    ratscrewPlayerRange: '2–6 players',
    ratscrewText: 'A reflex game: take turns playing cards and slap the pile on doubles or sandwiches. In a room or on this device.',
    ratscrewEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 6 players, with bots, and you can only join before it starts.',
    briscaEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 4 players (with 4, in pairs), with bots, and you can only join before it starts.',
    escobaEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 4 players (with 4, in pairs), with bots, and you can only join before it starts.',
    tuteEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 4 players (with 4, in pairs), with bots, and you can only join before it starts.',
    cinquilloEntryIntro: 'Your temporary name is saved on this device. Games take 3 to 6 players, with bots, and you can only join before it starts.',
    sieteEntryIntro: 'Your temporary name is saved on this device. Games take 1 to 6 players against the machine’s bank, with bots, and you can only join before it starts.',
    ratscrewLocal: 'Play on this device',
    ratscrewLocalText: 'No room: one or two people on the same screen, with bots.',
    pokerEntryIntro: 'Your temporary name is saved on this device. Games take 2 to 9 players, you can add bots in the room and people can come in to watch mid-game.',
    selectGame: 'Select',
    chinchonDigitalTitle: 'Digital Chinchón',
    chinchonDigitalIntro: 'The navigation is ready. Rules and private rooms will be added in a later phase.',
    notAvailableYet: 'Feature in preparation',
    backToMode: 'Back',
    playerRange: '2–4 players',
    pokerPlayerRange: '2–9 players',
    pokerPhysicalText: "Real cards and chips on one device: Texas Hold'em bets, blinds and pots.",
    pokerTitle: 'Poker',
    cups: 'Cups',
    spades: 'Spades',
    setupTitle: 'Set up the game',
    setupIntro: 'Add 2 to 4 players to create their score counters. You can go up to 6 if you like.',
    playerName: (number: number) => `Player ${number} name`,
    addPlayer: 'Add player',
    removePlayer: 'Remove',
    startGame: 'Start game',
    playerCountError: 'The game needs 2 to 6 players.',
    extraPlayerConfirmText: (number: number) => `Chinchón is traditionally played with 2 to 4. Are you sure you want to add player ${number}?`,
    extraPlayerConfirm: 'Yes, add',
    emptyNameError: 'Enter a name for every player.',
    duplicateNameError: 'Each player needs a different name.',
    scoresTitle: 'Chinchón scorekeeper',
    scoreLabel: 'points',
    scoreNote: 'Type the round points (up to 70; negatives only -10 or -50) or use − and +, the mouse wheel, or swipe up and down on each player.',
    decreaseScore: (name: string) => `Subtract one round point from ${name}`,
    increaseScore: (name: string) => `Add one round point to ${name}`,
    quickEditLabel: (label: string, name: string) => label.startsWith('+') ? `Add ${label.slice(1)} to ${name}'s round points` : `Set ${name}'s round points to ${label}`,
    bust: 'Bust',
    bustLabel: (name: string, points: number, limit: number) => `Bust: give ${name} ${points} points this round to reach ${limit}`,
    quickConfirmText: (label: string, name: string) => `You tapped ${label}. Are you sure you want to change ${name}'s points again this round?`,
    quickConfirm: 'Yes, change',
    cancel: 'Cancel',
    endGame: 'End game',
    endGameConfirmText: 'End the game now? The final summary will be shown with no winner.',
    endGameMidRoundConfirmText: "End the game now? This round's points won't count and the final summary will be shown with no winner.",
    endedEarlyStatus: (names: string[]) => `Game ended early with no winner. ${names.join(' and ')} ${names.length === 1 ? 'has' : 'have'} the fewest points.`,
    winnerBadge: 'Winner',
    lowestBadge: 'Fewest points',
    endGameConfirm: 'Yes, end it',
    roundLabel: (round: number) => `Round ${round}`,
    drawDealer: 'Draw who deals',
    redrawDealer: 'Draw again',
    dealerIs: (name: string) => `${name} deals`,
    dealerBadge: 'Deals',
    totalLabel: 'Total',
    roundPointsLabel: (name: string) => `${name}'s points this round`,
    roundPointsShort: 'This round',
    sittingOut: 'Sitting out this round',
    eliminatedBadge: 'Out',
    rejoinCount: (count: number) => count === 1 ? '1 rejoin' : `${count} rejoins`,
    summaryTitle: 'Game over',
    summaryRounds: (count: number) => count === 1 ? '1 round' : `${count} rounds`,
    summaryStandings: 'Final standings',
    summaryByRound: 'Round by round',
    summaryRoundColumn: 'Round',
    summaryRejoin: (score: number) => `↺ rejoined at ${score}`,
    backToHome: 'Back to start',
    roundOpenStatus: "Enter every player's points for this round.",
    roundMissing: (count: number) => count === 1 ? '1 score still missing.' : `${count} scores still missing.`,
    roundReady: 'All scores have been entered.',
    roundClosedStatus: (round: number) => `Round ${round} closed. Scores saved.`,
    rejoinStatus: (limit: number) => `Players on ${limit} or more can rejoin before the next round starts.`,
    closeRound: 'Close round',
    reopenRound: 'Undo close',
    nextRound: (round: number) => `Start round ${round}`,
    rejoin: (score: number) => `Rejoin at ${score}`,
    rejoinLabel: (name: string, score: number) => `Rejoin ${name} at ${score} points`,
    winnerStatus: (names: string[]) => `Game over: ${names.join(' and ')} ${names.length === 1 ? 'wins' : 'win'}.`,
    newGame: 'New game',
    rematch: 'Rematch',
    invalidScore: 'That score is not valid.',
    invalidNegativeError: 'Only -10 and -50 are allowed as negative points.',
    missingScorePlayer: 'That player is not in this game.',
    playerEliminatedError: 'That player is out and sits out this round.',
    roundClosedError: 'The round is already closed.',
    roundOpenError: 'Close the round before starting the next one.',
    missingScoresError: 'Some scores are still missing.',
    gameFinishedError: 'The game is over.',
    notEnoughPlayersError: 'At least two players must be in to continue.',
    rejoinUnavailableError: 'Rejoining is only available between rounds for players who are out.',
    reopenUnavailableError: 'This can no longer be undone: someone has already rejoined with this round.',
    storageLoading: 'Restoring the saved game…',
    storageSaved: 'Game saved on this device.',
    storageUnavailable: 'Local storage is unavailable. This game will only remain available while this tab is open.',
    storageInvalid: 'The local save cannot be read. Start a new game to replace it.',
    storageSaveError: 'The game could not be saved. It will remain available in this tab.',
    footer: 'Responsive · keyboard · AA contrast',
  },
  it: {
    eyebrow: 'TAVOLO APERTO · MVP VISIVO',
    title: 'Le tue carte, il tuo tavolo, il tuo ritmo.',
    intro: 'Una base chiara per giocare oggi con carte vere e preparare domani partite digitali private.',
    secondary: 'Vedi le modalità',
    physical: 'Segnapunti',
    physicalText: 'Giocate con carte vere e l’app tiene i punti o le fiches, anche senza connessione.',
    digital: 'Stanze con codice',
    digitalText: 'Ognuno dal suo telefono in una stanza privata su invito, con amici o contro bot.',
    appName: 'Naipza',
    accountTitle: 'Account',
    settingsTitle: 'Impostazioni',
    local: 'Tutto in uno',
    localText: 'Tutto su un solo telefono: passatelo a ogni turno o giocate contro bot, senza connessione.',
    gameSelectionLocalIntro: 'Giochi da fare su questo dispositivo, senza stanza e senza connessione.',
    pokerChoiceTitle: 'Poker con carte vere',
    pokerChoiceIntro: 'Giocate con un mazzo vero e l’app tiene fiches, bui e piatti. Scegli come:',
    pokerOneDevice: 'Un solo dispositivo',
    pokerOneDeviceText: 'Un telefono o un tablet al centro del tavolo gestisce tutta la partita.',
    pokerEachPhone: 'Ognuno dal suo telefono',
    pokerEachPhoneText: 'Stanza con codice: ogni giocatore punta dal suo telefono e l’host assegna i piatti.',
    pokerRoomTitle: 'Stanza di poker con carte vere',
    pokerPhysicalEntryIntro: 'Crea la stanza o entra con il suo codice. Le carte sono vere: l’app non distribuisce, l’host assegna i piatti e approva le ricariche. Da 2 a 9 giocatori.',
    offline: 'Nessuna connessione a internet. Le stanze con codice ne hanno bisogno; i segnapunti e il tutto in uno funzionano senza.',
    favoritesTitle: 'I tuoi giochi',
    backHome: 'Torna all’inizio',
    homeIntro: 'Tieni i punti di una partita al tavolo o gioca una partita privata con gli amici.',
    roomTitle: (code: string) => `Stanza ${code}`,
    digitalEntryTitle: 'Crea o entra in una stanza',
    digitalEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 4 giocatori e nella stanza puoi aggiungere bot.',
    inviteIntro: (code: string) => `Ti hanno invitato nella stanza ${code}. Scrivi il tuo nome temporaneo e premi «Entra».`,
    supabaseMissing: 'Qui manca la configurazione pubblica di Supabase. Non si aprirà nessuna stanza simulata.',
    restoringRoom: (code: string) => `Torno nella stanza ${code}…`,
    guestNameLabel: 'Nome temporaneo',
    createRoom: 'Crea stanza',
    creatingRoom: 'Creazione della stanza…',
    roomOr: 'o',
    joinCodeLabel: 'Codice d’invito',
    joinRoom: 'Entra',
    joiningRoom: 'Entro…',
    nameRequired: 'Scrivi un nome temporaneo.',
    codeRequired: 'Scrivi il codice d’invito.',
    createFailed: 'Non è stato possibile creare la stanza.',
    joinFailed: 'Non è stato possibile entrare nella stanza.',
    roomErrors: {
      'not-configured': 'Supabase non è configurato qui.',
      'guest-session-failed': 'Non è stato possibile aprire la sessione da ospite in Supabase. Controlla che gli accessi anonimi siano attivi.',
      'room-not-found': 'Il codice non è valido o la stanza è scaduta.',
      'room-full': 'La stanza è piena.',
      'name-duplicate': 'Qualcuno nella stanza ha già quel nome.',
      'game-started': 'Ora non puoi entrare in quella stanza: la partita è finita o, nel Chinchón, c’è una mano in corso (puoi entrare tra una mano e l’altra).',
      'not-host': 'Solo l’host può farlo.',
      expelled: 'L’host ti ha espulso da quella stanza.',
    },
    featured: 'Stati del tavolo',
    featuredText: 'L’esperienza ruota attorno a uno stato visibile e recuperabile.',
    lobby: 'In attesa di giocatori',
    lobbyText: 'Stanza pronta · codice 4K7M',
    turn: 'Tocca a te',
    turnText: 'Le azioni principali sono sempre a portata di mano.',
    reconnect: 'Riconnessione',
    reconnectText: 'Posto e progressi restano al sicuro.',
    spanish: 'Mazzo spagnolo',
    american: 'Mazzo americano',
    all: 'Tutti',
    demo: 'Demo visiva',
    demoText: 'Queste carte sono dati di esempio; le regole arrivano in una fase successiva.',
    back: 'Torna alle modalità',
    open: 'Apri',
    demoStatus: 'Demo visiva',
    ready: 'Pronto',
    demoValue: 'Esempio',
    safe: 'Demo',
    homeLabel: 'Naipza, inizio',
    note: 'Pensato per un’azione chiara alla volta.',
    languageLabel: 'Lingua',
    filterLabel: 'Filtra mazzo',
    modesLabel: 'Modalità disponibili',
    heroCardsLabel: 'Carte di esempio',
    gameSelectionTitle: 'Scegli un gioco',
    gameSelectionPhysicalIntro: 'Scegli il gioco che vuoi gestire in una partita dal vivo.',
    gameSelectionDigitalIntro: 'Scegli il gioco che vuoi usare in una partita digitale privata.',
    botsIntro: 'Ognuno gioca dal suo telefono. Se mancano giocatori, l’host può aggiungere bot preparando la stanza: giocano da soli, con le stesse regole e senza vedere le carte di nessuno.',
    spanishDeckGroup: 'Mazzo spagnolo',
    englishDeckGroup: 'Mazzo americano',
    chinchonText: 'Segnapunti dal vivo da 2 a 4 giocatori (fino a 6 se volete).',
    chinchonDigitalText: 'Partita privata su invito da 2 a 4 giocatori.',
    pokerDigitalText: 'Texas Hold’em in una stanza privata: ognuno vede le sue carte e punta dal suo telefono.',
    pokerDigitalTitle: 'Poker digitale',
    ratscrewTitle: 'Egyptian Ratscrew',
    ratscrewLocalTitle: 'Egyptian Ratscrew su questo dispositivo',
    ratscrewPlayerRange: '2–6 giocatori',
    ratscrewText: 'Gioco di riflessi: mettete carte a turno e schiaffeggiate il mazzo con doppie o sandwich. In una stanza o su questo dispositivo.',
    ratscrewEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 6 giocatori, con bot, e si entra solo prima di iniziare.',
    briscaEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 4 giocatori (in 4, a coppie), con bot, e si entra solo prima di iniziare.',
    escobaEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 4 giocatori (in 4, a coppie), con bot, e si entra solo prima di iniziare.',
    tuteEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 4 giocatori (in 4, a coppie), con bot, e si entra solo prima di iniziare.',
    cinquilloEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 3 a 6 giocatori, con bot, e si entra solo prima di iniziare.',
    sieteEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 1 a 6 giocatori contro il banco della macchina, con bot, e si entra solo prima di iniziare.',
    ratscrewLocal: 'Gioca su questo dispositivo',
    ratscrewLocalText: 'Senza stanza: una o due persone sullo stesso schermo, con bot.',
    pokerEntryIntro: 'Il tuo nome temporaneo si salva su questo dispositivo. Le partite sono da 2 a 9 giocatori, nella stanza puoi aggiungere bot e si può entrare a guardare a partita iniziata.',
    selectGame: 'Scegli',
    chinchonDigitalTitle: 'Chinchón digitale',
    chinchonDigitalIntro: 'La navigazione è pronta. Regole e stanze private arriveranno in una fase successiva.',
    notAvailableYet: 'Funzione in preparazione',
    backToMode: 'Indietro',
    playerRange: '2–4 giocatori',
    pokerPlayerRange: '2–9 giocatori',
    pokerPhysicalText: 'Carte vere e fiches su un solo dispositivo: puntate, bui e piatti del Texas Hold’em.',
    pokerTitle: 'Poker',
    cups: 'Coppe',
    spades: 'Picche',
    setupTitle: 'Prepara la partita',
    setupIntro: 'Aggiungi da 2 a 4 giocatori per creare i loro segnapunti. Se volete, potete arrivare a 6.',
    playerName: (number: number) => `Nome del giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    removePlayer: 'Togli',
    startGame: 'Inizia la partita',
    playerCountError: 'La partita ha bisogno di 2 a 6 giocatori.',
    extraPlayerConfirmText: (number: number) => `Il Chinchón si gioca tradizionalmente in 2–4. Vuoi davvero aggiungere il giocatore ${number}?`,
    extraPlayerConfirm: 'Sì, aggiungi',
    emptyNameError: 'Scrivi un nome per ogni giocatore.',
    duplicateNameError: 'Ogni giocatore ha bisogno di un nome diverso.',
    scoresTitle: 'Segnapunti del Chinchón',
    scoreLabel: 'punti',
    scoreNote: 'Scrivi i punti della mano (fino a 70; negativi solo -10 o -50) oppure usa − e +, la rotellina del mouse o scorri su e giù su ogni giocatore.',
    decreaseScore: (name: string) => `Togli un punto della mano a ${name}`,
    increaseScore: (name: string) => `Aggiungi un punto della mano a ${name}`,
    quickEditLabel: (label: string, name: string) => label.startsWith('+') ? `Aggiungi ${label.slice(1)} ai punti della mano di ${name}` : `Metti a ${label} i punti della mano di ${name}`,
    bust: 'Sballa',
    bustLabel: (name: string, points: number, limit: number) => `Sballa: dai a ${name} ${points} punti in questa mano per arrivare a ${limit}`,
    quickConfirmText: (label: string, name: string) => `Hai toccato ${label}. Vuoi davvero cambiare di nuovo i punti di ${name} in questa mano?`,
    quickConfirm: 'Sì, cambia',
    cancel: 'Annulla',
    endGame: 'Termina la partita',
    endGameConfirmText: 'Terminare ora la partita? Si mostrerà il riepilogo finale senza vincitore.',
    endGameMidRoundConfirmText: 'Terminare ora la partita? I punti di questa mano non conteranno e si mostrerà il riepilogo finale senza vincitore.',
    endedEarlyStatus: (names: string[]) => `Partita terminata prima, senza vincitore. ${names.join(' e ')} ${names.length === 1 ? 'ha' : 'hanno'} meno punti.`,
    winnerBadge: 'Vincitore',
    lowestBadge: 'Meno punti',
    endGameConfirm: 'Sì, termina',
    roundLabel: (round: number) => `Mano ${round}`,
    drawDealer: 'Sorteggia chi distribuisce',
    redrawDealer: 'Sorteggia di nuovo',
    dealerIs: (name: string) => `Distribuisce ${name}`,
    dealerBadge: 'Distribuisce',
    totalLabel: 'Totale',
    roundPointsLabel: (name: string) => `Punti di ${name} in questa mano`,
    roundPointsShort: 'Questa mano',
    sittingOut: 'Salta questa mano',
    eliminatedBadge: 'Fuori',
    rejoinCount: (count: number) => count === 1 ? '1 rientro' : `${count} rientri`,
    summaryTitle: 'Partita finita',
    summaryRounds: (count: number) => count === 1 ? '1 mano' : `${count} mani`,
    summaryStandings: 'Classifica finale',
    summaryByRound: 'Mano per mano',
    summaryRoundColumn: 'Mano',
    summaryRejoin: (score: number) => `↺ rientrato a ${score}`,
    backToHome: 'Torna all’inizio',
    roundOpenStatus: 'Scrivi i punti di tutti i giocatori in questa mano.',
    roundMissing: (count: number) => count === 1 ? 'Manca ancora 1 punteggio.' : `Mancano ancora ${count} punteggi.`,
    roundReady: 'Tutti i punteggi sono stati inseriti.',
    roundClosedStatus: (round: number) => `Mano ${round} chiusa. Punteggi salvati.`,
    rejoinStatus: (limit: number) => `Chi ha ${limit} o più può rientrare prima che inizi la prossima mano.`,
    closeRound: 'Chiudi la mano',
    reopenRound: 'Annulla chiusura',
    nextRound: (round: number) => `Inizia la mano ${round}`,
    rejoin: (score: number) => `Rientra a ${score}`,
    rejoinLabel: (name: string, score: number) => `Fai rientrare ${name} a ${score} punti`,
    winnerStatus: (names: string[]) => `Partita finita: ${names.length === 1 ? 'vince' : 'vincono'} ${names.join(' e ')}.`,
    newGame: 'Nuova partita',
    rematch: 'Rivincita',
    invalidScore: 'Questo punteggio non è valido.',
    invalidNegativeError: 'Come punti negativi valgono solo -10 e -50.',
    missingScorePlayer: 'Questo giocatore non è in questa partita.',
    playerEliminatedError: 'Questo giocatore è fuori e salta questa mano.',
    roundClosedError: 'La mano è già chiusa.',
    roundOpenError: 'Chiudi la mano prima di iniziare la seguente.',
    missingScoresError: 'Mancano ancora dei punteggi.',
    gameFinishedError: 'La partita è finita.',
    notEnoughPlayersError: 'Per continuare devono restare almeno due giocatori.',
    rejoinUnavailableError: 'Si può rientrare solo tra una mano e l’altra e solo chi è fuori.',
    reopenUnavailableError: 'Non si può più annullare: qualcuno è già rientrato in questa mano.',
    storageLoading: 'Recupero la partita salvata…',
    storageSaved: 'Partita salvata su questo dispositivo.',
    storageUnavailable: 'La memoria locale non è disponibile. Questa partita resterà solo finché questa scheda è aperta.',
    storageInvalid: 'Il salvataggio locale non si può leggere. Inizia una nuova partita per sostituirlo.',
    storageSaveError: 'Non è stato possibile salvare la partita. Resterà disponibile in questa scheda.',
    footer: 'Responsive · tastiera · contrasto AA',
  },
  eu: {
    eyebrow: 'MAHAI IREKIA · MVP BISUALA',
    title: 'Zure kartak, zure mahaia, zure erritmoa.',
    intro: 'Oinarri argia gaur benetako kartekin jokatzeko eta bihar partida digital pribatuak prestatzeko.',
    secondary: 'Ikusi moduak',
    physical: 'Kontagailuak',
    physicalText: 'Benetako kartekin jokatzen duzue eta aplikazioak puntuak edo fitxak eramaten ditu, konexiorik gabe ere.',
    digital: 'Kode bidezko gelak',
    digitalText: 'Bakoitza bere mugikorretik gonbidapen bidezko gela pribatu batean, lagunekin edo boten aurka.',
    appName: 'Naipza',
    accountTitle: 'Kontua',
    settingsTitle: 'Ezarpenak',
    local: 'Dena batean',
    localText: 'Dena mugikor bakar batean: pasa ezazue txanda bakoitzean edo jokatu boten aurka, konexiorik gabe.',
    gameSelectionLocalIntro: 'Gailu honetan jokatzeko jokoak, gelarik eta konexiorik gabe.',
    pokerChoiceTitle: 'Pokerra benetako kartekin',
    pokerChoiceIntro: 'Benetako sorta batekin jokatzen duzue eta aplikazioak fitxak, itsuak eta poteak eramaten ditu. Aukeratu nola:',
    pokerOneDevice: 'Gailu bakarra',
    pokerOneDeviceText: 'Mahaiaren erdian dagoen mugikor edo tableta batek kudeatzen du partida osoa.',
    pokerEachPhone: 'Bakoitza bere mugikorretik',
    pokerEachPhoneText: 'Kode bidezko gela: jokalari bakoitzak bere mugikorretik egiten du apustu eta antolatzaileak poteak esleitzen ditu.',
    pokerRoomTitle: 'Poker gela benetako kartekin',
    pokerPhysicalEntryIntro: 'Sortu gela edo sartu bere kodearekin. Kartak benetakoak dira: aplikazioak ez du banatzen, antolatzaileak poteak esleitzen ditu eta berriz erosteak onartzen ditu. 2tik 9ra jokalari.',
    offline: 'Ez dago Interneteko konexiorik. Kode bidezko gelek behar dute; kontagailuek eta dena batean moduak gabe dabiltza.',
    favoritesTitle: 'Zure jokoak',
    backHome: 'Itzuli hasierara',
    homeIntro: 'Eraman mahaiko partida baten puntuak edo jokatu partida pribatu bat lagunekin.',
    roomTitle: (code: string) => `${code} gela`,
    digitalEntryTitle: 'Sortu gela bat edo sartu batean',
    digitalEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 4ra jokalarikoak dira eta gelan botak gehi ditzakezu.',
    inviteIntro: (code: string) => `${code} gelara gonbidatu zaituzte. Idatzi zure behin-behineko izena eta sakatu «Sartu».`,
    supabaseMissing: 'Hemen Supabaseren konfigurazio publikoa falta da. Ez da gela simulaturik irekiko.',
    restoringRoom: (code: string) => `${code} gelara itzultzen…`,
    guestNameLabel: 'Behin-behineko izena',
    createRoom: 'Sortu gela',
    creatingRoom: 'Gela sortzen…',
    roomOr: 'edo',
    joinCodeLabel: 'Gonbidapen-kodea',
    joinRoom: 'Sartu',
    joiningRoom: 'Sartzen…',
    nameRequired: 'Idatzi behin-behineko izen bat.',
    codeRequired: 'Idatzi gonbidapen-kodea.',
    createFailed: 'Ezin izan da gela sortu.',
    joinFailed: 'Ezin izan da gelan sartu.',
    roomErrors: {
      'not-configured': 'Supabase ez dago hemen konfiguratuta.',
      'guest-session-failed': 'Ezin izan da gonbidatuaren saioa ireki Supabasen. Begiratu saio anonimoak aktibatuta dauden.',
      'room-not-found': 'Kodea ez da baliozkoa edo gela iraungita dago.',
      'room-full': 'Gela beteta dago.',
      'name-duplicate': 'Gelako norbaitek badu izen hori.',
      'game-started': 'Orain ezin zara gela horretan sartu: partida amaituta dago edo, Chinchónean, txanda bat martxan dago (txanden artean sar zaitezke).',
      'not-host': 'Antolatzaileak bakarrik egin dezake hori.',
      expelled: 'Antolatzaileak gela horretatik kanporatu zaitu.',
    },
    featured: 'Mahaiaren egoerak',
    featuredText: 'Esperientzia egoera ikusgai eta berreskuragarri baten inguruan dago.',
    lobby: 'Jokalarien zain',
    lobbyText: 'Gela prest · 4K7M kodea',
    turn: 'Zure txanda',
    turnText: 'Ekintza nagusiak beti daude eskura.',
    reconnect: 'Berriro konektatzen',
    reconnectText: 'Lekua eta aurrerapena seguru daude.',
    spanish: 'Sorta espainiarra',
    american: 'Sorta amerikarra',
    all: 'Denak',
    demo: 'Demo bisuala',
    demoText: 'Karta hauek adibideko datuak dira; arauak geroago iritsiko dira.',
    back: 'Itzuli moduetara',
    open: 'Ireki',
    demoStatus: 'Demo bisuala',
    ready: 'Prest',
    demoValue: 'Adibidea',
    safe: 'Demoa',
    homeLabel: 'Naipza, hasiera',
    note: 'Aldi bakoitzean ekintza argi bat egiteko pentsatua.',
    languageLabel: 'Hizkuntza',
    filterLabel: 'Iragazi sorta',
    modesLabel: 'Modu erabilgarriak',
    heroCardsLabel: 'Adibideko kartak',
    gameSelectionTitle: 'Aukeratu joko bat',
    gameSelectionPhysicalIntro: 'Aukeratu aurrez aurreko partida batean kudeatu nahi duzun jokoa.',
    gameSelectionDigitalIntro: 'Aukeratu partida digital pribatu batean erabili nahi duzun jokoa.',
    botsIntro: 'Bakoitzak bere mugikorretik jokatzen du. Jokalariak falta badira, antolatzaileak botak gehi ditzake gela prestatzean: beren kabuz jokatzen dute, arau berberekin eta inoren kartak ikusi gabe.',
    spanishDeckGroup: 'Sorta espainiarra',
    englishDeckGroup: 'Sorta amerikarra',
    chinchonText: 'Aurrez aurreko kontagailua 2tik 4ra jokalarirentzat (6ra arte nahi baduzue).',
    chinchonDigitalText: 'Gonbidapen bidezko partida pribatua 2tik 4ra jokalarirentzat.',
    pokerDigitalText: 'Texas Hold’em gela pribatu batean: bakoitzak bere kartak ikusten ditu eta bere mugikorretik egiten du apustu.',
    pokerDigitalTitle: 'Poker digitala',
    ratscrewTitle: 'Egyptian Ratscrew',
    ratscrewLocalTitle: 'Egyptian Ratscrew gailu honetan',
    ratscrewPlayerRange: '2–6 jokalari',
    ratscrewText: 'Erreflexu-jokoa: jarri kartak txandaka eta eman kolpea pilari bikoitz edo ogitartekoetan. Gela batean edo gailu honetan.',
    ratscrewEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 6ra jokalarikoak dira, botekin, eta hasi aurretik bakarrik sar daiteke.',
    briscaEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 4ra jokalarikoak dira (4rekin, bikoteka), botekin, eta hasi aurretik bakarrik sar daiteke.',
    escobaEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 4ra jokalarikoak dira (4rekin, bikoteka), botekin, eta hasi aurretik bakarrik sar daiteke.',
    tuteEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 4ra jokalarikoak dira (4rekin, bikoteka), botekin, eta hasi aurretik bakarrik sar daiteke.',
    cinquilloEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 3tik 6ra jokalarikoak dira, botekin, eta hasi aurretik bakarrik sar daiteke.',
    sieteEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 1etik 6ra jokalarikoak dira makinaren bankaren aurka, botekin, eta hasi aurretik bakarrik sar daiteke.',
    ratscrewLocal: 'Jokatu gailu honetan',
    ratscrewLocalText: 'Gelarik gabe: pertsona bat edo bi pantaila berean, botekin.',
    pokerEntryIntro: 'Zure behin-behineko izena gailu honetan gordetzen da. Partidak 2tik 9ra jokalarikoak dira, gelan botak gehi ditzakezu eta partida hasita dagoela begiratzera sar daiteke.',
    selectGame: 'Aukeratu',
    chinchonDigitalTitle: 'Chinchón digitala',
    chinchonDigitalIntro: 'Nabigazioa prest dago. Arauak eta gela pribatuak geroago iritsiko dira.',
    notAvailableYet: 'Prestatzen ari den funtzioa',
    backToMode: 'Itzuli',
    playerRange: '2–4 jokalari',
    pokerPlayerRange: '2–9 jokalari',
    pokerPhysicalText: 'Benetako kartak eta fitxak gailu bakarrean: Texas Hold’em-eko apustuak, itsuak eta poteak.',
    pokerTitle: 'Pokerra',
    cups: 'Kopak',
    spades: 'Pikak',
    setupTitle: 'Prestatu partida',
    setupIntro: 'Gehitu 2tik 4ra jokalari beren kontagailuak sortzeko. Nahi baduzue, 6ra arte irits zaitezkete.',
    playerName: (number: number) => `${number}. jokalariaren izena`,
    addPlayer: 'Gehitu jokalaria',
    removePlayer: 'Kendu',
    startGame: 'Hasi partida',
    playerCountError: 'Partidak 2tik 6ra jokalari behar ditu.',
    extraPlayerConfirmText: (number: number) => `Chinchóna tradizioz 2–4 jokalarirekin jokatzen da. Ziur ${number}. jokalaria gehitu nahi duzula?`,
    extraPlayerConfirm: 'Bai, gehitu',
    emptyNameError: 'Idatzi izen bat jokalari bakoitzarentzat.',
    duplicateNameError: 'Jokalari bakoitzak izen desberdina behar du.',
    scoresTitle: 'Chinchónaren kontagailua',
    scoreLabel: 'puntu',
    scoreNote: 'Idatzi txandako puntuak (70 arte; negatiboak -10 edo -50 bakarrik) edo erabili − eta +, saguaren gurpila edo irristatu gora eta behera jokalari bakoitzean.',
    decreaseScore: (name: string) => `Kendu txandako puntu bat ${name}(r)i`,
    increaseScore: (name: string) => `Gehitu txandako puntu bat ${name}(r)i`,
    quickEditLabel: (label: string, name: string) => label.startsWith('+') ? `Gehitu ${label.slice(1)} ${name}(r)en txandako puntuei` : `Jarri ${name}(r)en txandako puntuak ${label}ean`,
    bust: 'Pasatu',
    bustLabel: (name: string, points: number, limit: number) => `Pasatu: eman ${name}(r)i ${points} puntu txanda honetan ${limit}ra iristeko`,
    quickConfirmText: (label: string, name: string) => `${label} ukitu duzu. Ziur ${name}(r)en puntuak berriro aldatu nahi dituzula txanda honetan?`,
    quickConfirm: 'Bai, aldatu',
    cancel: 'Utzi',
    endGame: 'Amaitu partida',
    endGameConfirmText: 'Partida orain amaitu? Azken laburpena irabazlerik gabe erakutsiko da.',
    endGameMidRoundConfirmText: 'Partida orain amaitu? Txanda honetako puntuek ez dute balioko eta azken laburpena irabazlerik gabe erakutsiko da.',
    endedEarlyStatus: (names: string[]) => `Partida aurretik amaitu da, irabazlerik gabe. Puntu gutxien: ${names.join(' eta ')}.`,
    winnerBadge: 'Irabazlea',
    lowestBadge: 'Puntu gutxien',
    endGameConfirm: 'Bai, amaitu',
    roundLabel: (round: number) => `${round}. txanda`,
    drawDealer: 'Zozketatu nork banatzen duen',
    redrawDealer: 'Zozketatu berriro',
    dealerIs: (name: string) => `${name}(e)k banatzen du`,
    dealerBadge: 'Banatzen du',
    totalLabel: 'Guztira',
    roundPointsLabel: (name: string) => `${name}(r)en puntuak txanda honetan`,
    roundPointsShort: 'Txanda honetan',
    sittingOut: 'Txanda hau ez du jokatzen',
    eliminatedBadge: 'Kanpoan',
    rejoinCount: (count: number) => count === 1 ? 'Itzulera 1' : `${count} itzulera`,
    summaryTitle: 'Partida amaituta',
    summaryRounds: (count: number) => count === 1 ? 'Txanda 1' : `${count} txanda`,
    summaryStandings: 'Azken sailkapena',
    summaryByRound: 'Txandaz txanda',
    summaryRoundColumn: 'Txanda',
    summaryRejoin: (score: number) => `↺ ${score}ean itzulia`,
    backToHome: 'Itzuli hasierara',
    roundOpenStatus: 'Idatzi jokalari guztien puntuak txanda honetan.',
    roundMissing: (count: number) => count === 1 ? 'Puntuazio 1 falta da oraindik.' : `${count} puntuazio falta dira oraindik.`,
    roundReady: 'Puntuazio guztiak sartu dira.',
    roundClosedStatus: (round: number) => `${round}. txanda itxita. Puntuazioak gordeta.`,
    rejoinStatus: (limit: number) => `${limit} edo gehiago dutenak itzul daitezke hurrengo txanda hasi aurretik.`,
    closeRound: 'Itxi txanda',
    reopenRound: 'Desegin itxiera',
    nextRound: (round: number) => `Hasi ${round}. txanda`,
    rejoin: (score: number) => `Itzuli ${score}ean`,
    rejoinLabel: (name: string, score: number) => `Itzularazi ${name} ${score} puntutan`,
    winnerStatus: (names: string[]) => `Partida amaituta: irabazlea ${names.join(' eta ')}.`,
    newGame: 'Partida berria',
    rematch: 'Mendekua',
    invalidScore: 'Puntuazio hori ez da baliozkoa.',
    invalidNegativeError: 'Puntu negatibo gisa -10 eta -50 bakarrik onartzen dira.',
    missingScorePlayer: 'Jokalari hori ez dago partida honetan.',
    playerEliminatedError: 'Jokalari hori kanpoan dago eta txanda hau ez du jokatzen.',
    roundClosedError: 'Txanda itxita dago jada.',
    roundOpenError: 'Itxi txanda hurrengoa hasi aurretik.',
    missingScoresError: 'Oraindik puntuazioak falta dira.',
    gameFinishedError: 'Partida amaituta dago.',
    notEnoughPlayersError: 'Jarraitzeko gutxienez bi jokalarik egon behar dute.',
    rejoinUnavailableError: 'Txanden artean bakarrik itzul daiteke, eta kanpoan daudenak bakarrik.',
    reopenUnavailableError: 'Jada ez da desegin daiteke: norbait txanda honetara itzuli da jada.',
    storageLoading: 'Gordetako partida berreskuratzen…',
    storageSaved: 'Partida gailu honetan gordeta.',
    storageUnavailable: 'Tokiko biltegia ez dago erabilgarri. Partida hau fitxa hau irekita dagoen bitartean bakarrik egongo da.',
    storageInvalid: 'Tokiko gordetzea ezin da irakurri. Hasi partida berri bat ordezteko.',
    storageSaveError: 'Ezin izan da partida gorde. Fitxa honetan erabilgarri egongo da.',
    footer: 'Responsive · teklatua · AA kontrastea',
  },
} as const

function App() {
  const { route, navigate: goTo, linkProps } = useRoute()
  const [digitalRoom, setDigitalRoom] = useState<DigitalRoom | null>(null)
  // Una sala abre la pantalla de su juego; las salas antiguas, sin tipo, son de Chinchón.
  const roomView: View = digitalRoom?.gameType === 'poker'
    ? (digitalRoom.physical ? 'physical-poker-room' : 'digital-poker')
    : digitalRoom?.gameType === 'ratscrew' ? 'digital-ratscrew'
    : digitalRoom?.gameType === 'brisca' ? 'digital-brisca'
    : digitalRoom?.gameType === 'escoba' ? 'digital-escoba'
    : digitalRoom?.gameType === 'tute' ? 'digital-tute'
    : digitalRoom?.gameType === 'cinquillo' ? 'digital-cinquillo'
    : digitalRoom?.gameType === 'sieteymedio' ? 'digital-sieteymedio'
    : digitalRoom?.gameType === 'blackjack' ? 'digital-blackjack'
    : digitalRoom?.gameType === 'ocho' ? 'digital-ocho'
    : digitalRoom?.gameType === 'hearts' ? 'digital-hearts'
    : digitalRoom?.gameType === 'spades' ? 'digital-spades'
    : digitalRoom?.gameType === 'gin' ? 'digital-gin'
    : digitalRoom?.gameType === 'klondike' ? 'digital-klondike'
    : digitalRoom?.gameType === 'mus' ? 'digital-mus' : 'digital'
  const view: View = route.name === 'room' ? roomView : route.name
  const digitalView = view === 'digital' || view === 'digital-poker' || view === 'digital-ratscrew' || view === 'digital-brisca' || view === 'digital-escoba' || view === 'digital-tute' || view === 'digital-cinquillo' || view === 'digital-sieteymedio' || view === 'digital-blackjack' || view === 'digital-ocho' || view === 'digital-hearts' || view === 'digital-spades' || view === 'digital-gin' || view === 'digital-klondike' || view === 'digital-mus' || view === 'physical-poker-room'
  const digitalGameType = view === 'digital-poker' || view === 'physical-poker-room' ? 'poker' : view === 'digital-ratscrew' ? 'ratscrew' : view === 'digital-brisca' ? 'brisca' : view === 'digital-escoba' ? 'escoba' : view === 'digital-tute' ? 'tute' : view === 'digital-cinquillo' ? 'cinquillo' : view === 'digital-sieteymedio' ? 'sieteymedio' : view === 'digital-blackjack' ? 'blackjack' : view === 'digital-ocho' ? 'ocho' : view === 'digital-hearts' ? 'hearts' : view === 'digital-spades' ? 'spades' : view === 'digital-gin' ? 'gin' : view === 'digital-klondike' ? 'klondike' : view === 'digital-mus' ? 'mus' : 'chinchon'
  // Sala de póker con cartas reales: se crea desde el modo físico.
  const physicalPokerEntry = view === 'physical-poker-room'
  const mainRef = useRef<HTMLElement>(null)
  const [playerNames, setPlayerNames] = useState(['', ''])
  const [physicalGame, setPhysicalGame] = useState<PhysicalGame | null>(null)
  const [setupError, setSetupError] = useState<SetupError | null>(null)
  const [scoreError, setScoreError] = useState<PhysicalGameError | null>(null)
  const [roundScoreDrafts, setRoundScoreDrafts] = useState<Record<string, string>>({})
  const [quickEditLocks, setQuickEditLocks] = useState<Record<string, string>>({})
  const [pendingRoundEdit, setPendingRoundEdit] = useState<PendingRoundEdit | null>(null)
  const [confirmingEndGame, setConfirmingEndGame] = useState(false)
  const [confirmingExtraPlayer, setConfirmingExtraPlayer] = useState(false)
  /** Deslizamiento en curso sobre el recuadro de un jugador: los pasos se aplican una vez por fotograma. */
  const scoreSwipe = useRef<{ playerId: string; lastY: number; travelled: number; carry: number; pending: number; frame: number | null } | null>(null)
  const suppressTouchClick = useRef(false)
  const [storageStatus, setStorageStatus] = useState<'loading' | 'ready' | 'saved' | 'unavailable' | 'invalid-data' | 'save-failed'>('loading')
  const [guestName, setGuestName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [digitalIdentityId, setDigitalIdentityId] = useState<string | null>(null)
  const [digitalError, setDigitalError] = useState<DigitalError | null>(null)
  const [digitalPending, setDigitalPending] = useState<'create' | 'join' | null>(null)
  const [restoringRoomCode, setRestoringRoomCode] = useState<string | null>(() => loadSavedDigitalRoom()?.code ?? null)
  const supabaseConfiguration = readSupabasePublicConfig()
  const accountController = useAccount(guestName)
  const accountProfile = accountController.profile
  const accountPending = accountController.account.kind === 'pending-email' || accountController.account.kind === 'needs-password'
  const accountUserId = accountController.account.kind === 'signed-in' ? accountController.account.userId : null
  // Idioma, animaciones, tema, tapete y reverso: en el dispositivo y, con la sesión iniciada, en la cuenta.
  const online = useOnline()
  const accountResolved = accountController.account.kind !== 'loading'
  const signedIn = accountUserId !== null
  const { settings, update: updateSettings } = useAppSettings(accountUserId, accountResolved)
  const { language, animations } = settings
  const t = copy[language]
  const routeRoomCode = route.name === 'room' ? route.code : null
  const showingRoom = digitalRoom !== null && routeRoomCode === digitalRoom.code
  // Mientras hay una sala abierta, el servidor sabe que sigues en ella (pausa por ausencia a los 30 s).
  useRoomHeartbeat(digitalRoom?.id ?? null)

  const changeLanguage = (next: Language) => updateSettings({ language: next })
  // Combinaciones de reglas guardadas: solo con la sesión iniciada.
  const variantPresets = signedIn ? settings.variantPresets : null
  const physicalDefault = defaultVariants('chinchon', variantPresets ?? {})
  const [physicalVariants, setPhysicalVariants] = useState<ChinchonVariants>(physicalDefault)
  const physicalDefaultKey = JSON.stringify(physicalDefault)
  useEffect(() => setPhysicalVariants(physicalDefault), [physicalDefaultKey])

  const [loginPromptClosed, setLoginPromptClosed] = useState(loginPromptDismissed)
  const showLoginPrompt = accountResolved && !signedIn && supabaseConfiguration.ok && !loginPromptClosed
    && (view === 'physical-games' || view === 'digital-games' || view === 'local-games' || view === 'learn')
  const modeName = (mode: GameMode) => modeNames(language)[mode]

  useEffect(() => {
    const titles: Record<Route['name'], string> = {
      home: t.appName,
      'physical-games': t.physical,
      physical: t.scoresTitle,
      'physical-poker': t.pokerTitle,
      'digital-games': t.digital,
      digital: t.chinchonDigitalTitle,
      'digital-poker': t.pokerDigitalTitle,
      'digital-ratscrew': t.ratscrewTitle,
      'digital-brisca': `${gameCopy[language].games['digital-brisca'].title} · ${t.digital}`,
      'digital-escoba': `${gameCopy[language].games['digital-escoba'].title} · ${t.digital}`,
      'digital-tute': `Tute · ${t.digital}`,
      'digital-cinquillo': `Cinquillo · ${t.digital}`,
      'digital-sieteymedio': `${gameCopy[language].games['digital-sieteymedio'].title} · ${t.digital}`,
      'digital-blackjack': `${gameCopy[language].games['digital-blackjack'].title} · ${t.digital}`,
      'digital-ocho': `${gameCopy[language].games['digital-ocho'].title} · ${t.digital}`,
      'digital-hearts': `${gameCopy[language].games['digital-hearts'].title} · ${t.digital}`,
      'digital-spades': `${gameCopy[language].games['digital-spades'].title} · ${t.digital}`,
      'digital-gin': `${gameCopy[language].games['digital-gin'].title} · ${t.digital}`,
      'digital-klondike': `${gameCopy[language].games['digital-klondike'].title} · ${t.digital}`,
      'digital-mus': `${gameCopy[language].games['digital-mus'].title} · ${t.digital}`,
      'sieteymedio-local': `${gameCopy[language].games['sieteymedio-local'].title} · ${t.local}`,
      'blackjack-local': `${gameCopy[language].games['blackjack-local'].title} · ${t.local}`,
      'ocho-local': `${gameCopy[language].games['ocho-local'].title} · ${t.local}`,
      'hearts-local': `${gameCopy[language].games['hearts-local'].title} · ${t.local}`,
      'spades-local': `${gameCopy[language].games['spades-local'].title} · ${t.local}`,
      'gin-local': `${gameCopy[language].games['gin-local'].title} · ${t.local}`,
      'klondike-local': `${gameCopy[language].games['klondike-local'].title} · ${t.local}`,
      'mus-local': `${gameCopy[language].games['mus-local'].title} · ${t.local}`,
      'physical-sieteymedio': `${gameCopy[language].games['physical-sieteymedio'].title} · ${t.physical}`,
      'physical-blackjack': `${gameCopy[language].games['physical-blackjack'].title} · ${t.physical}`,
      'physical-ocho': `${gameCopy[language].games['physical-ocho'].title} · ${t.physical}`,
      'physical-hearts': `${gameCopy[language].games['physical-hearts'].title} · ${t.physical}`,
      'physical-spades': `${gameCopy[language].games['physical-spades'].title} · ${t.physical}`,
      'physical-gin': `${gameCopy[language].games['physical-gin'].title} · ${t.physical}`,
      'physical-klondike': `${gameCopy[language].games['physical-klondike'].title} · ${t.physical}`,
      'learn-sieteymedio': `${gameCopy[language].games['sieteymedio-local'].title} · ${learnCopy[language].title}`,
      'learn-blackjack': `${gameCopy[language].games['blackjack-local'].title} · ${learnCopy[language].title}`,
      'learn-ocho': `${gameCopy[language].games['ocho-local'].title} · ${learnCopy[language].title}`,
      'learn-hearts': `${gameCopy[language].games['hearts-local'].title} · ${learnCopy[language].title}`,
      'learn-spades': `${gameCopy[language].games['spades-local'].title} · ${learnCopy[language].title}`,
      'learn-gin': `${gameCopy[language].games['gin-local'].title} · ${learnCopy[language].title}`,
      'learn-klondike': `${gameCopy[language].games['klondike-local'].title} · ${learnCopy[language].title}`,
      'physical-mus': `${gameCopy[language].games['physical-mus'].title} · ${t.physical}`,
      'learn-mus': `${gameCopy[language].games['physical-mus'].title} · ${learnCopy[language].title}`,
      'cinquillo-local': `Cinquillo · ${t.local}`,
      'physical-cinquillo': `Cinquillo · ${t.physical}`,
      'learn-cinquillo': `Cinquillo · ${learnCopy[language].title}`,
      'tute-local': `Tute · ${t.local}`,
      'physical-tute': `Tute · ${t.physical}`,
      'learn-tute': `Tute · ${learnCopy[language].title}`,
      'ratscrew-local': t.ratscrewLocalTitle,
      'chinchon-local': `Chinchón · ${t.local}`,
      'brisca-local': `${gameCopy[language].games['brisca-local'].title} · ${t.local}`,
      'physical-brisca': `${gameCopy[language].games['physical-brisca'].title} · ${t.physical}`,
      'learn-brisca': `${gameCopy[language].games['brisca-local'].title} · ${learnCopy[language].title}`,
      'escoba-local': `${gameCopy[language].games['escoba-local'].title} · ${t.local}`,
      'physical-escoba': `${gameCopy[language].games['physical-escoba'].title} · ${t.physical}`,
      'learn-escoba': `${gameCopy[language].games['escoba-local'].title} · ${learnCopy[language].title}`,
      'poker-local': `${t.pokerTitle} · ${t.local}`,
      settings: t.settingsTitle,
      'local-games': t.local,
      learn: learnCopy[language].title,
      'learn-chinchon': `Chinchón · ${learnCopy[language].title}`,
      'learn-poker': `${t.pokerTitle} · ${learnCopy[language].title}`,
      'learn-ratscrew': `${t.ratscrewTitle} · ${learnCopy[language].title}`,
      'learn-gallery': learnCopy[language].galleryTitle,
      'physical-poker-table': t.pokerTitle,
      'physical-counter': gameCopy[language].games['physical-counter'].title,
      'physical-poker-room': t.pokerRoomTitle,
      room: t.roomTitle(routeRoomCode ?? ''),
      account: t.accountTitle,
    }
    document.title = route.name === 'home' ? t.appName : `${titles[route.name]} · ${t.appName}`
  }, [route.name, routeRoomCode, t])

  // Al cambiar de pantalla, el foco pasa al contenido para que el lector de pantalla lo anuncie.
  const firstRoute = useRef(true)
  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false
      return
    }
    mainRef.current?.focus({ preventScroll: true })
  }, [route.name, routeRoomCode])

  useEffect(() => {
    const result = loadPhysicalGame()
    if (result.ok) {
      setPhysicalGame(result.game)
      setStorageStatus('ready')
    } else {
      setStorageStatus(result.error)
    }
  }, [])

  useEffect(() => {
    const result = loadGuestIdentity()
    if (result.ok) setGuestName(result.identity?.name ?? '')
  }, [])

  // Con cuenta, el nombre para las salas es el del perfil (se puede cambiar para una sala concreta).
  useEffect(() => {
    if (accountProfile) setGuestName(accountProfile.displayName)
  }, [accountProfile?.displayName])

  // En el marcador físico, el jugador 1 es el del perfil (se puede cambiar antes de empezar).
  useEffect(() => {
    const name = accountProfile?.displayName
    if (name) setPlayerNames((current) => current[0] === '' ? [name, ...current.slice(1)] : current)
  }, [accountProfile?.displayName])

  // Reconexión: si este dispositivo estaba en una sala, vuelve a entrar con la misma identidad.
  useEffect(() => {
    const saved = loadSavedDigitalRoom()
    const identityResult = loadGuestIdentity()
    const identity = identityResult.ok ? identityResult.identity : null
    if (!saved || !identity || !supabaseConfiguration.ok) {
      setRestoringRoomCode(null)
      return
    }
    let cancelled = false
    void joinRoomInSupabase(saved.code, identity.id, identity.name).then((result) => {
      if (cancelled) return
      if (result.ok) {
        setDigitalIdentityId(identity.id)
        // Si mientras tanto ya has entrado en otra sala, se queda esa.
        setDigitalRoom((current) => current ?? result.room)
      } else {
        clearSavedDigitalRoom()
      }
      setRestoringRoomCode(null)
    })
    return () => { cancelled = true }
  }, [supabaseConfiguration.ok])

  // La pantalla de entrada al modo digital lleva directamente a la sala en la que ya estás.
  useEffect(() => {
    // Solo si la sala es del juego elegido: con una sala de Chinchón guardada se puede preparar una de póker.
    const roomGame = digitalRoom?.gameType ?? 'chinchon'
    const routeGame = route.name === 'digital' ? 'chinchon'
      : route.name === 'digital-poker' || route.name === 'physical-poker-room' ? 'poker'
      : route.name === 'digital-ratscrew' ? 'ratscrew'
      : route.name === 'digital-brisca' ? 'brisca'
      : route.name === 'digital-escoba' ? 'escoba'
      : route.name === 'digital-tute' ? 'tute'
      : route.name === 'digital-cinquillo' ? 'cinquillo'
      : route.name === 'digital-sieteymedio' ? 'sieteymedio'
      : route.name === 'digital-blackjack' ? 'blackjack'
      : route.name === 'digital-ocho' ? 'ocho'
      : route.name === 'digital-hearts' ? 'hearts'
      : route.name === 'digital-spades' ? 'spades'
      : route.name === 'digital-gin' ? 'gin'
      : route.name === 'digital-klondike' ? 'klondike'
      : route.name === 'digital-mus' ? 'mus' : null
    // El póker con cartas reales y el digital son salas distintas.
    const samePokerKind = roomGame !== 'poker' || (digitalRoom?.physical === true) === (route.name === 'physical-poker-room')
    if (digitalRoom && routeGame === roomGame && samePokerKind) goTo({ name: 'room', code: digitalRoom.code }, { replace: true })
  }, [route.name, digitalRoom?.code, digitalRoom?.gameType, digitalRoom?.physical, goTo])

  // Un enlace de sala rellena el código de invitación.
  useEffect(() => {
    if (routeRoomCode && routeRoomCode !== digitalRoom?.code) setJoinCode(routeRoomCode)
  }, [routeRoomCode, digitalRoom?.code])

  useEffect(() => {
    if (!physicalGame || !['ready', 'saved', 'save-failed'].includes(storageStatus)) return
    setStorageStatus(savePhysicalGame(physicalGame) ? 'saved' : 'save-failed')
  }, [physicalGame, storageStatus])

  useEffect(() => {
    if (!digitalRoom) return
    const roomId = digitalRoom.id
    // Un aviso o una relectura de esta sala que llega después de cambiar a otra no debe devolvernos a ella.
    const refresh = (room: DigitalRoom) => setDigitalRoom((current) => current?.id === roomId && room.id === roomId ? room : current)
    const unsubscribe = subscribeToRoomInSupabase(roomId, refresh)
    // Respaldo por si se pierde algún aviso de Realtime: la sala se relee cada pocos segundos.
    const interval = window.setInterval(() => {
      void getRoomFromSupabase(roomId).then((result) => {
        if (result.ok) refresh(result.room)
      })
    }, ROOM_REFRESH_MS)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
  }, [digitalRoom?.id])

  const navigate = (nextView: View) => goTo({ name: nextView })

  const addPlayer = () => {
    setConfirmingExtraPlayer(false)
    setPlayerNames((current) => current.length < MAX_PLAYERS ? [...current, ''] : current)
  }

  const requestAddPlayer = () => {
    if (playerNames.length >= TRADITIONAL_MAX_PLAYERS) {
      setConfirmingExtraPlayer(true)
      return
    }
    addPlayer()
  }

  const startPhysicalGame = () => {
    const result = physicalChinchonScoreboard.start({ names: playerNames, variants: physicalVariants })
    if (!result.ok) {
      setSetupError(result.error)
      return
    }
    setSetupError(null)
    setPhysicalGame(result.state)
    if (storageStatus === 'invalid-data' || storageStatus === 'unavailable') setStorageStatus('ready')
  }

  /** Aplica una anotación al marcador; si se rechaza, muestra el motivo. */
  const applyGameAction = (game: PhysicalGame, action: PhysicalChinchonAction): boolean => {
    const result = physicalChinchonScoreboard.apply(game, null, action, { now: Date.now(), random: Math.random })
    if (!result.ok) {
      setScoreError(result.error)
      return false
    }
    setScoreError(null)
    setPhysicalGame(result.state)
    return true
  }

  const clearRoundScoreDraft = (playerId: string) => {
    setRoundScoreDrafts((current) => {
      const { [playerId]: _removed, ...rest } = current
      return rest
    })
  }

  const resetRoundEditing = () => {
    setRoundScoreDrafts({})
    setQuickEditLocks({})
    setPendingRoundEdit(null)
  }

  const applyRoundEdit = (playerId: string, edit: RoundEdit): boolean => {
    if (!physicalGame) return false
    if (edit.kind === 'type') {
      // "-", "-1" y "-5" son pasos intermedios hacia -10 o -50: cuentan como vacío.
      const partialNegative = /^-[15]?$/.test(edit.raw)
      const points = edit.raw === '' || partialNegative ? null : Number(edit.raw)
      if (!applyGameAction(physicalGame, { type: 'set-score', playerId, points })) return false
      const shown = points !== null && points > MAX_ROUND_POINTS ? String(MAX_ROUND_POINTS) : edit.raw
      setRoundScoreDrafts((current) => ({ ...current, [playerId]: shown }))
      return true
    }
    const action: PhysicalChinchonAction = edit.kind === 'adjust'
      ? { type: 'adjust-score', playerId, amount: edit.amount }
      : { type: 'set-score', playerId, points: edit.points }
    if (!applyGameAction(physicalGame, action)) return false
    clearRoundScoreDraft(playerId)
    return true
  }

  const lockAfterQuickEdit = (playerId: string, quickLabel?: string) => {
    setQuickEditLocks((current) => {
      const { [playerId]: _previous, ...rest } = current
      return quickLabel ? { ...rest, [playerId]: quickLabel } : rest
    })
  }

  /** Tras un botón rápido (−10, −50, 0), cualquier otro cambio del jugador en la ronda pide confirmación. */
  const requestRoundEdit = (playerId: string, edit: RoundEdit, quickLabel?: string) => {
    if (pendingRoundEdit) return
    if (edit.kind === 'type' && !/^-?\d*$/.test(edit.raw)) return
    if (quickEditLocks[playerId]) {
      setPendingRoundEdit({ playerId, edit, quickLabel })
      return
    }
    if (applyRoundEdit(playerId, edit) && quickLabel) lockAfterQuickEdit(playerId, quickLabel)
  }

  const confirmPendingRoundEdit = () => {
    if (!pendingRoundEdit) return
    const { playerId, edit, quickLabel } = pendingRoundEdit
    setPendingRoundEdit(null)
    if (applyRoundEdit(playerId, edit)) lockAfterQuickEdit(playerId, quickLabel)
  }

  const changePlayerScore = (playerId: string, amount: number) => requestRoundEdit(playerId, { kind: 'adjust', amount })

  const typeRoundScore = (playerId: string, raw: string) => requestRoundEdit(playerId, { kind: 'type', raw })

  const closeCurrentRound = () => {
    if (!physicalGame) return
    if (applyGameAction(physicalGame, { type: 'close-round' })) resetRoundEditing()
  }

  const reopenCurrentRound = () => {
    if (!physicalGame) return
    applyGameAction(physicalGame, { type: 'reopen-round' })
  }

  const beginNextRound = () => {
    if (!physicalGame) return
    if (!applyGameAction(physicalGame, { type: 'start-next-round' })) return
    resetRoundEditing()
    setConfirmingEndGame(false)
  }

  const rejoinPhysicalPlayer = (playerId: string) => {
    if (!physicalGame) return
    applyGameAction(physicalGame, { type: 'rejoin', playerId })
  }

  const discardPhysicalGame = () => {
    if (!physicalGame) return
    setPlayerNames(physicalGame.players.map((player) => player.name))
    clearPhysicalGame()
    setPhysicalGame(null)
    setScoreError(null)
    setConfirmingEndGame(false)
    resetRoundEditing()
  }

  const startNewPhysicalGame = () => discardPhysicalGame()

  /** Revancha: otra partida con los mismos jugadores y los mismos puntos de eliminación. */
  const rematchPhysicalGame = () => {
    if (!physicalGame) return
    const result = physicalChinchonScoreboard.start({
      names: physicalGame.players.map((player) => player.name),
      variants: { eliminationScore: eliminationScoreOf(physicalGame) as ChinchonVariants['eliminationScore'] },
    })
    if (!result.ok) return
    setPhysicalGame(result.state)
    setScoreError(null)
    setConfirmingEndGame(false)
    resetRoundEditing()
    window.scrollTo({ top: 0 })
  }

  const returnHomeFromPhysicalGame = () => {
    discardPhysicalGame()
    navigate('home')
  }

  const endPhysicalGame = () => {
    if (!physicalGame) return
    setConfirmingEndGame(false)
    if (!applyGameAction(physicalGame, { type: 'end-game' })) return
    resetRoundEditing()
    window.scrollTo({ top: 0 })
  }

  const changeScoreWithWheel = (event: WheelEvent<HTMLElement>, playerId: string) => {
    event.preventDefault()
    if (event.deltaY !== 0) changePlayerScore(playerId, event.deltaY < 0 ? 1 : -1)
  }

  // Deslizar arriba o abajo por todo el recuadro suma o resta puntos mientras se mueve el dedo: un punto cada
  // 16 px y, si el dedo va rápido, cada 9 px. Se aplica una vez por fotograma para no perder pasos.
  const changeScoreRef = useRef(changePlayerScore)
  changeScoreRef.current = changePlayerScore

  const flushScoreSwipe = () => {
    const swipe = scoreSwipe.current
    if (!swipe) return
    swipe.frame = null
    const steps = swipe.pending
    swipe.pending = 0
    if (steps !== 0) changeScoreRef.current(swipe.playerId, steps)
  }

  const startScoreSwipe = (event: TouchEvent<HTMLElement>, playerId: string) => {
    const y = event.touches[0]?.clientY
    if (y === undefined || event.touches.length > 1) return
    scoreSwipe.current = { playerId, lastY: y, travelled: 0, carry: 0, pending: 0, frame: null }
  }

  const moveScoreSwipe = (event: TouchEvent<HTMLElement>) => {
    const swipe = scoreSwipe.current
    const y = event.touches[0]?.clientY
    if (!swipe || y === undefined) return
    const delta = swipe.lastY - y
    swipe.lastY = y
    swipe.travelled += Math.abs(delta)
    const step = Math.abs(delta) > 10 ? 9 : 16
    swipe.carry += delta
    while (Math.abs(swipe.carry) >= step) {
      const direction = Math.sign(swipe.carry)
      swipe.pending += direction
      swipe.carry -= direction * step
    }
    if (swipe.pending !== 0 && swipe.frame === null) swipe.frame = window.requestAnimationFrame(flushScoreSwipe)
  }

  const finishScoreSwipe = () => {
    const swipe = scoreSwipe.current
    if (!swipe) return
    if (swipe.frame !== null) window.cancelAnimationFrame(swipe.frame)
    flushScoreSwipe()
    // Un deslizamiento no cuenta como toque en los botones del recuadro.
    if (swipe.travelled > 8) {
      suppressTouchClick.current = true
      window.setTimeout(() => { suppressTouchClick.current = false }, 350)
    }
    scoreSwipe.current = null
  }

  const handleCounterKeyDown = (event: KeyboardEvent<HTMLElement>, playerId: string) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      changePlayerScore(playerId, 1)
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      changePlayerScore(playerId, -1)
    }
  }

  const resolveGuestIdentity = (): { id: string; name: string } | null => {
    const current = loadGuestIdentity()
    const existing = current.ok ? current.identity : null
    const enteredName = guestName.trim()
    if (existing && enteredName && existing.name !== enteredName) {
      const updated = { ...existing, name: enteredName }
      if (saveGuestIdentity(updated)) return updated
    }
    if (existing) return enteredName ? existing : null
    const created = createGuestIdentity(guestName)
    if (!created) return null
    if (!saveGuestIdentity(created)) return null
    return created
  }

  const enterDigitalRoom = (room: DigitalRoom, identityId: string) => {
    setDigitalIdentityId(identityId)
    setDigitalRoom(room)
    saveDigitalRoom({ roomId: room.id, code: room.code })
    goTo({ name: 'room', code: room.code }, { replace: true })
  }

  const leaveDigitalRoom = (target: View = 'digital') => {
    setDigitalRoom(null)
    clearSavedDigitalRoom()
    // Desde la sala se vuelve a la entrada del modo digital sin dejar la sala en el historial.
    goTo({ name: target }, { replace: target === 'digital' || target === 'digital-poker' || target === 'digital-ratscrew' || target === 'digital-brisca' || target === 'digital-escoba' || target === 'digital-tute' || target === 'digital-cinquillo' || target === 'digital-sieteymedio' || target === 'digital-blackjack' || target === 'digital-ocho' || target === 'digital-hearts' || target === 'digital-spades' || target === 'digital-gin' || target === 'digital-klondike' || target === 'digital-mus' || target === 'physical-poker-room' })
  }

  const roomError = (error: RoomRepositoryError, detail: string | undefined, fallback: string): DigitalError => {
    // Sin red, el error de Supabase no dice nada útil: se explica que falta la conexión.
    const offline = !navigator.onLine || /fetch|network|load failed/i.test(detail ?? '')
    if (offline && (error === 'guest-session-failed' || error === 'supabase-error')) return { field: 'general', message: t.offline }
    const message = error === 'supabase-error' ? fallback : t.roomErrors[error]
    return {
      field: ROOM_ERROR_FIELDS[error] ?? 'general',
      message: detail && (error === 'guest-session-failed' || error === 'supabase-error') ? `${message} (${detail})` : message,
    }
  }

  const createDigitalRoom = async () => {
    if (!supabaseConfiguration.ok) {
      setDigitalError({ field: 'general', message: t.roomErrors['not-configured'] })
      return
    }
    setDigitalPending('create')
    setDigitalError(null)
    const identity = resolveGuestIdentity()
    if (!identity) {
      setDigitalError({ field: 'name', message: t.nameRequired })
      setDigitalPending(null)
      return
    }
    const result = await createRoomInSupabase(identity.id, identity.name, digitalGameType, physicalPokerEntry)
    if (!result.ok) {
      setDigitalError(roomError(result.error, result.detail, t.createFailed))
    } else {
      enterDigitalRoom(result.room, identity.id)
    }
    setDigitalPending(null)
  }

  const joinDigitalRoom = async () => {
    if (!supabaseConfiguration.ok) {
      setDigitalError({ field: 'general', message: t.roomErrors['not-configured'] })
      return
    }
    if (!joinCode.trim()) {
      setDigitalError({ field: 'code', message: t.codeRequired })
      return
    }
    setDigitalPending('join')
    setDigitalError(null)
    const identity = resolveGuestIdentity()
    if (!identity) {
      setDigitalError({ field: 'name', message: t.nameRequired })
      setDigitalPending(null)
      return
    }
    const result = await joinRoomInSupabase(joinCode, identity.id, identity.name)
    if (!result.ok) {
      setDigitalError(roomError(result.error, result.detail, t.joinFailed))
    } else {
      enterDigitalRoom(result.room, identity.id)
    }
    setDigitalPending(null)
  }

  const setupErrorText = setupError === 'player-count'
    ? t.playerCountError
    : setupError === 'empty-name'
      ? t.emptyNameError
      : setupError === 'duplicate-name'
        ? t.duplicateNameError
        : null

  const storageStatusText = storageStatus === 'loading'
    ? t.storageLoading
    : storageStatus === 'saved'
      ? t.storageSaved
      : storageStatus === 'unavailable'
        ? t.storageUnavailable
        : storageStatus === 'invalid-data'
          ? t.storageInvalid
          : storageStatus === 'save-failed'
            ? t.storageSaveError
            : null

  const scoreErrorText = scoreError === null ? null : {
    'invalid-score': t.invalidScore,
    'invalid-negative': t.invalidNegativeError,
    'player-not-found': t.missingScorePlayer,
    'player-eliminated': t.playerEliminatedError,
    'round-closed': t.roundClosedError,
    'round-open': t.roundOpenError,
    'missing-scores': t.missingScoresError,
    'game-finished': t.gameFinishedError,
    'not-enough-players': t.notEnoughPlayersError,
    'rejoin-unavailable': t.rejoinUnavailableError,
    'rejoin-done': t.reopenUnavailableError,
  }[scoreError]

  const winners = physicalGame ? getWinners(physicalGame) : []
  const winnerIds = new Set(winners.map((player) => player.id))
  const lowestScorePlayers = physicalGame ? getLowestScorePlayers(physicalGame) : []
  const lowestScoreIds = new Set(lowestScorePlayers.map((player) => player.id))
  const gameFinished = physicalGame ? isGameFinished(physicalGame) : false
  const rejoinScore = physicalGame ? getRejoinScore(physicalGame) : null
  const missingRoundScores = physicalGame ? getMissingRoundScores(physicalGame).length : 0
  const formatRoundPoints = (points: number | null) => points === null ? '—' : points > 0 ? `+${points}` : String(points)
  // Con el marcador abierto, la pantalla no se apaga.
  useKeepAwake(view === 'physical' && physicalGame !== null && !gameFinished)

  return (
    <div className={`${view === 'home' ? 'app-shell mode-picker-shell' : 'app-shell'}${view === 'physical' && physicalGame && !gameFinished ? ' scorekeeper-shell' : ''}`}>
      <main ref={mainRef} tabIndex={-1}>
        {view === 'home' && (
          <section className="home">
            <div className="home-bar">
              <div className="top-tools">
              <LanguageToggle language={language} label={t.languageLabel} onChange={changeLanguage} />
              <SettingsButton language={language} link={linkProps({ name: 'settings' })} />
              <AccountButton language={language} profile={accountProfile} pending={accountPending} link={linkProps({ name: 'account' })} />
            </div>
            </div>
            <div className="home-heading">
              <h1>{t.appName}</h1>
              <p>{t.homeIntro}</p>
            </div>
            {settings.favorites.length > 0 && (
              <section className="home-favorites" aria-labelledby="home-favorites-title">
                <h2 id="home-favorites-title"><span aria-hidden="true">★</span> {t.favoritesTitle}</h2>
                <div className="home-favorites-list">
                  {settings.favorites.map((game) => (
                    <a key={game} className="home-favorite" {...linkProps({ name: game })}>
                      {gameCopy[language].games[game].title} <small>· {modeName(gameMode(game))}</small> <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              </section>
            )}
            <nav className={`mode-picker modes-${settings.modeOrder.filter((mode) => !settings.hiddenModes.includes(mode)).length}`} aria-label={t.modesLabel}>
              {settings.modeOrder.filter((mode) => !settings.hiddenModes.includes(mode)).map((mode) => {
                const card = {
                  physical: { route: 'physical-games' as const, icon: '♧', title: t.physical, text: t.physicalText },
                  digital: { route: 'digital-games' as const, icon: '◈', title: t.digital, text: t.digitalText },
                  local: { route: 'local-games' as const, icon: '▣', title: t.local, text: t.localText },
                  learn: { route: 'learn' as const, icon: '✎', title: learnCopy[language].title, text: learnCopy[language].modeText },
                }[mode]
                return (
                  <a key={mode} className={`mode-picker-card ${mode}-mode`} {...linkProps({ name: card.route })}>
                    <span className="mode-icon" aria-hidden="true">{card.icon}</span>
                    <span className="mode-picker-copy">
                      <strong>{card.title}</strong>
                      <span>{card.text}</span>
                    </span>
                    <span className="arrow" aria-hidden="true">↗</span>
                  </a>
                )
              })}
            </nav>
          </section>
        )}

        {view !== 'home' && (
          <section className="subpage">
            <div className="subpage-bar">
              <a
                className="back-link"
                {...linkProps({
                  name: view === 'physical' || view === 'physical-brisca' || view === 'physical-escoba' || view === 'physical-tute' || view === 'physical-cinquillo' || view === 'physical-sieteymedio' || view === 'physical-blackjack' || view === 'physical-ocho' || view === 'physical-hearts' || view === 'physical-spades' || view === 'physical-gin' || view === 'physical-klondike' || view === 'physical-mus' || view === 'physical-poker' || view === 'physical-counter' ? 'physical-games'
                    : view === 'physical-poker-table' || view === 'physical-poker-room' ? 'physical-poker'
                    : view === 'ratscrew-local' || view === 'chinchon-local' || view === 'brisca-local' || view === 'escoba-local' || view === 'tute-local' || view === 'cinquillo-local' || view === 'sieteymedio-local' || view === 'blackjack-local' || view === 'ocho-local' || view === 'hearts-local' || view === 'spades-local' || view === 'gin-local' || view === 'klondike-local' || view === 'mus-local' || view === 'poker-local' ? 'local-games'
                    : view === 'learn-chinchon' || view === 'learn-brisca' || view === 'learn-escoba' || view === 'learn-tute' || view === 'learn-cinquillo' || view === 'learn-sieteymedio' || view === 'learn-blackjack' || view === 'learn-ocho' || view === 'learn-hearts' || view === 'learn-spades' || view === 'learn-gin' || view === 'learn-klondike' || view === 'learn-mus' || view === 'learn-poker' || view === 'learn-ratscrew' || view === 'learn-gallery' ? 'learn'
                    : digitalView ? 'digital-games' : 'home',
                })}
              ><span aria-hidden="true">←</span> <span className="back-link-text">{view === 'account' || view === 'settings' ? t.backHome : view === 'physical-games' || view === 'digital-games' || view === 'local-games' || view === 'learn' ? t.back : t.backToMode}</span></a>
              <div className="top-tools">
                <LanguageToggle language={language} label={t.languageLabel} onChange={changeLanguage} />
                <SettingsButton language={language} link={linkProps({ name: 'settings' })} />
                <AccountButton language={language} profile={accountProfile} pending={accountPending} link={linkProps({ name: 'account' })} />
              </div>
            </div>
            {view === 'account' ? (
              <AccountPage
                language={language}
                controller={accountController}
                guestName={guestName}
                accountPath={routePath({ name: 'account' }, import.meta.env.BASE_URL)}
                settings={settings}
                onSettingsChange={updateSettings}
              />
            ) : view === 'settings' ? (
              <SettingsPage
                language={language}
                settings={settings}
                signedIn={signedIn}
                linkProps={linkProps}
                onLanguageChange={changeLanguage}
                onChange={updateSettings}
              />
            ) : view === 'physical-games' ? (
              <>
                <div className="subpage-heading">
                  <p className="eyebrow">01 · {t.physical}</p>
                  <h1>{t.gameSelectionTitle}</h1>
                  <p>{t.gameSelectionPhysicalIntro}</p>
                </div>
                <GameSelection
                  mode="physical"
                  language={language}
                  settings={settings}
                  canFavorite={signedIn}
                  linkProps={linkProps}
                  onToggleFavorite={(game) => updateSettings({ favorites: toggleFavorite(settings.favorites, game) })}
                />
              </>
            ) : view === 'physical-poker' ? (
              <>
                <div className="subpage-heading">
                  <p className="eyebrow">01 · {t.physical} · {t.pokerTitle}</p>
                  <h1>{t.pokerChoiceTitle}</h1>
                  <p>{t.pokerChoiceIntro}</p>
                </div>
                <div className="game-selection-grid poker-choice">
                  <a className="game-selection-card" {...linkProps({ name: 'physical-poker-table' })}>
                    <span className="game-selection-icon" aria-hidden="true">▣</span>
                    <span className="game-selection-copy">
                      <strong>{t.pokerOneDevice}</strong>
                      <span>{t.pokerOneDeviceText}</span>
                    </span>
                    <span className="arrow" aria-hidden="true">↗</span>
                  </a>
                  <a className="game-selection-card digital-game-card" {...linkProps({ name: 'physical-poker-room' })}>
                    <span className="game-selection-icon" aria-hidden="true">◈</span>
                    <span className="game-selection-copy">
                      <strong>{t.pokerEachPhone}</strong>
                      <span>{t.pokerEachPhoneText}</span>
                    </span>
                    <span className="arrow" aria-hidden="true">↗</span>
                  </a>
                </div>
                <HowToPlay game="poker" language={language} />
              </>
            ) : view === 'physical-counter' ? (
              <GenericCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'physical-poker-table' ? (
              <PhysicalPokerTable
                language={language}
                defaultName={accountProfile?.displayName}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'digital-games' ? (
              <>
                <div className="subpage-heading">
                  <p className="eyebrow">02 · {t.digital}</p>
                  <h1>{t.gameSelectionTitle}</h1>
                  <p>{t.gameSelectionDigitalIntro}</p>
                  <p className="bots-intro"><span aria-hidden="true">◈</span> {t.botsIntro}</p>
                </div>
                <GameSelection
                  mode="digital"
                  language={language}
                  settings={settings}
                  canFavorite={signedIn}
                  linkProps={linkProps}
                  onToggleFavorite={(game) => updateSettings({ favorites: toggleFavorite(settings.favorites, game) })}
                />
              </>
            ) : view === 'local-games' ? (
              <>
                <div className="subpage-heading">
                  <p className="eyebrow">03 · {t.local}</p>
                  <h1>{t.gameSelectionTitle}</h1>
                  <p>{t.gameSelectionLocalIntro}</p>
                </div>
                <GameSelection
                  mode="local"
                  language={language}
                  settings={settings}
                  canFavorite={signedIn}
                  linkProps={linkProps}
                  onToggleFavorite={(game) => updateSettings({ favorites: toggleFavorite(settings.favorites, game) })}
                />
              </>
            ) : view === 'learn' ? (
              <LearnHub language={language} linkProps={linkProps} />
            ) : view === 'learn-chinchon' || view === 'learn-brisca' || view === 'learn-escoba' || view === 'learn-tute' || view === 'learn-cinquillo' || view === 'learn-sieteymedio' || view === 'learn-blackjack' || view === 'learn-ocho' || view === 'learn-hearts' || view === 'learn-spades' || view === 'learn-gin' || view === 'learn-klondike' || view === 'learn-mus' || view === 'learn-poker' || view === 'learn-ratscrew' ? (
              <LearnGamePage key={view} game={view === 'learn-chinchon' ? 'chinchon' : view === 'learn-brisca' ? 'brisca' : view === 'learn-escoba' ? 'escoba' : view === 'learn-tute' ? 'tute' : view === 'learn-cinquillo' ? 'cinquillo' : view === 'learn-sieteymedio' ? 'sieteymedio' : view === 'learn-blackjack' ? 'blackjack' : view === 'learn-ocho' ? 'ocho' : view === 'learn-hearts' ? 'hearts' : view === 'learn-spades' ? 'spades' : view === 'learn-gin' ? 'gin' : view === 'learn-klondike' ? 'klondike' : view === 'learn-mus' ? 'mus' : view === 'learn-poker' ? 'poker' : 'ratscrew'} language={language} profile={accountProfile} />
            ) : view === 'learn-gallery' ? (
              <CardGallery language={language} />
            ) : view === 'brisca-local' ? (
              <LocalBrisca
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical-brisca' ? (
              <BriscaCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'escoba-local' ? (
              <LocalEscoba
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical-escoba' ? (
              <EscobaCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'tute-local' ? (
              <LocalTute
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical-tute' ? (
              <TuteCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'cinquillo-local' ? (
              <LocalCinquillo
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical-cinquillo' ? (
              <CinquilloCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'sieteymedio-local' ? (
              <LocalSiete
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical-sieteymedio' ? (
              <SieteCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'blackjack-local' ? (
              <LocalBlackjack language={language} profile={accountProfile} />
            ) : view === 'physical-blackjack' ? (
              <BlackjackCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'ocho-local' ? (
              <LocalOcho language={language} profile={accountProfile} />
            ) : view === 'physical-ocho' ? (
              <OchoCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'hearts-local' ? (
              <LocalHearts language={language} profile={accountProfile} />
            ) : view === 'physical-hearts' ? (
              <HeartsCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'spades-local' ? (
              <LocalSpades language={language} profile={accountProfile} />
            ) : view === 'physical-spades' ? (
              <SpadesCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'gin-local' ? (
              <LocalGin language={language} profile={accountProfile} />
            ) : view === 'physical-gin' ? (
              <GinCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'klondike-local' ? (
              <LocalKlondike language={language} profile={accountProfile} />
            ) : view === 'physical-klondike' ? (
              <KlondikeCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'mus-local' ? (
              <LocalMus language={language} profile={accountProfile} />
            ) : view === 'physical-mus' ? (
              <MusCounter language={language} defaultName={accountProfile?.displayName} />
            ) : view === 'chinchon-local' ? (
              <LocalChinchon
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'poker-local' ? (
              <LocalPoker
                language={language}
                profile={accountProfile}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'ratscrew-local' ? (
              <RatscrewLocal
                language={language}
                defaultName={accountProfile?.displayName}
                variantPresets={variantPresets}
                onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
              />
            ) : view === 'physical' ? (
                <div className={physicalGame && !gameFinished ? `physical-panel scorekeeper-panel players-${physicalGame.players.length}` : physicalGame ? 'physical-panel game-summary-panel' : 'physical-panel'}>
                  {storageStatusText && <p className={storageStatus === 'saved' ? 'storage-message success' : 'storage-message'} role={storageStatus === 'saved' ? 'status' : 'alert'}>{storageStatusText}</p>}
                  {!physicalGame ? (
                    <>
                      <p className="eyebrow">01 · {t.physical}</p>
                      <h1>{t.setupTitle}</h1>
                      <p>{t.setupIntro}</p>
                      <HowToPlay game="chinchon" language={language} />
                      <div className="player-fields">
                        {playerNames.map((name, index) => (
                          <div className="player-field" key={index}>
                            <label htmlFor={`player-name-${index}`}>{t.playerName(index + 1)}</label>
                            <div>
                              <input
                                id={`player-name-${index}`}
                                value={name}
                                onChange={(event) => setPlayerNames((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
                                aria-invalid={Boolean(setupError)}
                                aria-describedby={setupErrorText ? 'setup-error' : undefined}
                                autoComplete="off"
                              />
                              {playerNames.length > 2 && <button className="remove-player" type="button" onClick={() => { setConfirmingExtraPlayer(false); setPlayerNames((current) => current.filter((_, itemIndex) => itemIndex !== index)) }}>{t.removePlayer}</button>}
                            </div>
                          </div>
                        ))}
                      </div>
                      {playerNames.length < MAX_PLAYERS && !confirmingExtraPlayer && (
                        <button className="add-player-button" type="button" onClick={requestAddPlayer}><span aria-hidden="true">+</span> {t.addPlayer}</button>
                      )}
                      {confirmingExtraPlayer && (
                        <div className="extra-player-confirm" role="alertdialog" aria-label={t.extraPlayerConfirmText(playerNames.length + 1)}>
                          <p>{t.extraPlayerConfirmText(playerNames.length + 1)}</p>
                          <div>
                            <button className="button primary" type="button" onClick={addPlayer} autoFocus>{t.extraPlayerConfirm}</button>
                            <button className="button secondary" type="button" onClick={() => setConfirmingExtraPlayer(false)}>{t.cancel}</button>
                          </div>
                        </div>
                      )}
                      {/* En Contadores solo cuenta la variante del marcador: a cuántos puntos se queda fuera. */}
                      <VariantsPanel game="chinchon" fields="scoreboard" language={language} value={physicalVariants} onChange={setPhysicalVariants} presets={variantPresets} onPresetsChange={(presets) => updateSettings({ variantPresets: presets })} />
                      {setupErrorText && <p className="form-error" id="setup-error" role="alert">{setupErrorText}</p>}
                      <button className="button primary start-game" type="button" onClick={startPhysicalGame} disabled={storageStatus === 'loading'}>{t.startGame}<span aria-hidden="true">↗</span></button>
                    </>
                  ) : gameFinished ? (
                    <>
                      <p className="eyebrow">{t.physical} · Chinchón · {t.summaryRounds(physicalGame.rounds.length)}</p>
                      <h1>{t.summaryTitle}</h1>
                      {winners.length > 0 ? (
                        <p className="summary-winner" role="status">
                          <span aria-hidden="true">🏆</span> {t.winnerStatus(winners.map((player) => player.name))}
                        </p>
                      ) : (
                        <p className="summary-lowest" role="status">
                          {t.endedEarlyStatus(lowestScorePlayers.map((player) => player.name))}
                        </p>
                      )}
                      <ol className="summary-standings" aria-label={t.summaryStandings}>
                        {[...physicalGame.players]
                          .sort((first, second) => physicalGame.scores[first.id] - physicalGame.scores[second.id])
                          .map((player) => (
                            <li
                              key={player.id}
                              className={winnerIds.has(player.id)
                                ? 'is-winner'
                                : winners.length === 0 && lowestScoreIds.has(player.id)
                                  ? 'is-lowest'
                                  : isPlayerEliminated(physicalGame, player.id) ? 'is-eliminated' : undefined}
                            >
                              <strong>
                                {player.name}
                                {winnerIds.has(player.id) && <span className="score-badge winner">{t.winnerBadge}</span>}
                                {winners.length === 0 && lowestScoreIds.has(player.id) && <span className="score-badge lowest">{t.lowestBadge}</span>}
                              </strong>
                              <span>{physicalGame.scores[player.id]} {t.scoreLabel}</span>
                              <span>{t.rejoinCount(physicalGame.rejoins[player.id] ?? 0)}</span>
                            </li>
                          ))}
                      </ol>
                      <h2 className="summary-heading">{t.summaryByRound}</h2>
                      <div className="summary-table-wrap">
                        <table className="summary-table">
                          <thead>
                            <tr>
                              <th scope="col">{t.summaryRoundColumn}</th>
                              {physicalGame.players.map((player) => <th scope="col" key={player.id}>{player.name}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {physicalGame.rounds.map((record) => (
                              <tr key={record.round}>
                                <th scope="row">{record.round}</th>
                                {physicalGame.players.map((player) => {
                                  const rejoin = record.rejoins.find((item) => item.playerId === player.id)
                                  const points = record.points[player.id] ?? null
                                  return (
                                    <td key={player.id}>
                                      <span className="summary-points">{points === null ? '—' : formatRoundPoints(points)}</span>
                                      <span className="summary-total">{record.totals[player.id]}</span>
                                      {rejoin && <span className="summary-rejoin">{t.summaryRejoin(rejoin.score)}</span>}
                                    </td>
                                  )
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="summary-actions">
                        <button className="button primary" type="button" onClick={rematchPhysicalGame}>{t.rematch}</button>
                        <ShareResultButton
                          language={language}
                          title={`${t.physical} · Chinchón`}
                          subtitle={winners.length > 0 ? t.winnerStatus(winners.map((player) => player.name)) : t.endedEarlyStatus(lowestScorePlayers.map((player) => player.name))}
                          rows={[...physicalGame.players]
                            .sort((first, second) => physicalGame.scores[first.id] - physicalGame.scores[second.id])
                            .map((player) => ({ name: player.name, value: String(physicalGame.scores[player.id]), winner: winnerIds.has(player.id) }))}
                        />
                        <button className="button secondary" type="button" onClick={startNewPhysicalGame}>{t.newGame}</button>
                        <button className="button secondary" type="button" onClick={returnHomeFromPhysicalGame}>{t.backToHome}</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="game-heading">
                        <div><p className="eyebrow">{t.physical} · Chinchón</p><h1>{t.scoresTitle}</h1></div>
                        <p className="round-indicator" aria-live="polite">{t.roundLabel(physicalGame.round)}</p>
                      </div>
                      {/* Quién reparte: se sortea al principio y rota a la izquierda en cada ronda. */}
                      <div className="dealer-line">
                        {physicalGame.dealerId && (
                          <p aria-live="polite"><span aria-hidden="true">🂠</span> {t.dealerIs(physicalGame.players.find((player) => player.id === physicalGame.dealerId)?.name ?? '')}</p>
                        )}
                        {(!physicalGame.dealerId || physicalGame.round === 1) && (
                          <button className="text-button" type="button" onClick={() => applyGameAction(physicalGame, { type: 'draw-dealer' })}>
                            {physicalGame.dealerId ? t.redrawDealer : t.drawDealer}
                          </button>
                        )}
                      </div>
                      <section className="scoreboard" aria-label={t.scoresTitle}>
                        <div className={`score-counter-grid players-${physicalGame.players.length}`}>
                          {physicalGame.players.map((player) => {
                            const eliminated = isPlayerEliminated(physicalGame, player.id)
                            const editable = !physicalGame.roundClosed && !eliminated
                            const total = physicalGame.scores[player.id] ?? 0
                            const roundPoints = physicalGame.roundScores[player.id] ?? null
                            const bustPoints = getBustRoundPoints(physicalGame, player.id)
                            // Con más de 4 jugadores el marcador puede desplazarse, así que el deslizamiento táctil se reserva al scroll.
                            const swipeEnabled = editable && physicalGame.players.length <= TRADITIONAL_MAX_PLAYERS
                            return (
                              <article
                                className={`score-counter${eliminated ? ' is-eliminated' : ''}${swipeEnabled ? ' is-swipeable' : ''}`}
                                key={player.id}
                                tabIndex={editable ? 0 : undefined}
                                role="group"
                                aria-label={`${player.name}: ${total} ${t.scoreLabel}.${editable ? ` ${t.scoreNote}` : ''}`}
                                onWheel={editable ? (event) => changeScoreWithWheel(event, player.id) : undefined}
                                onTouchStart={swipeEnabled ? (event) => startScoreSwipe(event, player.id) : undefined}
                                onTouchMove={swipeEnabled ? moveScoreSwipe : undefined}
                                onTouchEnd={swipeEnabled ? finishScoreSwipe : undefined}
                                onTouchCancel={swipeEnabled ? finishScoreSwipe : undefined}
                                onClickCapture={(event) => {
                                  if (suppressTouchClick.current) {
                                    event.preventDefault()
                                    event.stopPropagation()
                                  }
                                }}
                                onKeyDown={editable ? (event) => handleCounterKeyDown(event, player.id) : undefined}
                              >
                                <div className="score-counter-header">
                                  <h2 className="score-player-name">{player.name}</h2>
                                  {eliminated && <span className="score-badge out">{t.eliminatedBadge}</span>}
                                  {physicalGame.dealerId === player.id && <span className="score-badge dealer">{t.dealerBadge}</span>}
                                  {physicalGame.roundClosed && (
                                    <span className="score-badge rejoins">{t.rejoinCount(physicalGame.rejoins[player.id] ?? 0)}</span>
                                  )}
                                </div>
                                <p className="score-total">
                                  <span>{t.totalLabel}</span>
                                  <output className="score-value" aria-label={`${player.name}: ${t.totalLabel}`} aria-live="polite">{total}</output>
                                </p>
                                {editable ? (
                                  <div className="score-counter-controls">
                                    <button
                                      className="score-step"
                                      type="button"
                                      onClick={() => changePlayerScore(player.id, -1)}
                                      aria-label={t.decreaseScore(player.name)}
                                    >−1</button>
                                    <input
                                      className="round-score-input"
                                      type="text"
                                      inputMode="numeric"
                                      pattern="-?[0-9]*"
                                      maxLength={3}
                                      placeholder="0"
                                      autoComplete="off"
                                      aria-label={t.roundPointsLabel(player.name)}
                                      value={roundScoreDrafts[player.id] ?? (roundPoints === null ? '' : String(roundPoints))}
                                      onChange={(event) => typeRoundScore(player.id, event.target.value)}
                                      onBlur={() => clearRoundScoreDraft(player.id)}
                                    />
                                    <button
                                      className="score-step"
                                      type="button"
                                      onClick={() => changePlayerScore(player.id, 1)}
                                      aria-label={t.increaseScore(player.name)}
                                    >+1</button>
                                  </div>
                                ) : physicalGame.roundClosed && canRejoin(physicalGame, player.id) && rejoinScore !== null ? (
                                  <button
                                    className="button primary rejoin-button"
                                    type="button"
                                    onClick={() => rejoinPhysicalPlayer(player.id)}
                                    aria-label={t.rejoinLabel(player.name, rejoinScore)}
                                  >{t.rejoin(rejoinScore)}</button>
                                ) : (
                                  <p className="round-result">
                                    {eliminated && !physicalGame.roundClosed
                                      ? t.sittingOut
                                      : `${t.roundPointsShort}: ${eliminated && roundPoints === null ? '—' : formatRoundPoints(roundPoints)}`}
                                  </p>
                                )}
                                {editable && (
                                  <div className="score-quick-steps">
                                    {QUICK_ROUND_EDITS.map(({ label, edit, locks, tone }) => (
                                      <button
                                        key={label}
                                        className={`score-quick-step is-${tone}`}
                                        type="button"
                                        onClick={() => requestRoundEdit(player.id, edit, locks ? label : undefined)}
                                        aria-label={t.quickEditLabel(label, player.name)}
                                      >{label}</button>
                                    ))}
                                    {bustPoints !== null && (
                                      <button
                                        className="score-quick-step is-bust"
                                        type="button"
                                        onClick={() => requestRoundEdit(player.id, { kind: 'value', points: bustPoints }, t.bust)}
                                        aria-label={t.bustLabel(player.name, bustPoints, eliminationScoreOf(physicalGame))}
                                        title={`+${bustPoints}`}
                                      >{t.bust}</button>
                                    )}
                                  </div>
                                )}
                                {pendingRoundEdit?.playerId === player.id && (
                                  <div
                                    className="quick-confirm"
                                    role="alertdialog"
                                    aria-label={t.quickConfirmText(quickEditLocks[player.id] ?? '', player.name)}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Escape') setPendingRoundEdit(null)
                                    }}
                                  >
                                    <p>{t.quickConfirmText(quickEditLocks[player.id] ?? '', player.name)}</p>
                                    <div>
                                      <button className="button primary" type="button" onClick={confirmPendingRoundEdit} autoFocus>{t.quickConfirm}</button>
                                      <button className="button secondary" type="button" onClick={() => setPendingRoundEdit(null)}>{t.cancel}</button>
                                    </div>
                                  </div>
                                )}
                              </article>
                            )
                          })}
                        </div>
                      </section>
                      <div className="round-actions">
                        <p className="round-status" role="status">
                          {physicalGame.roundClosed
                            ? `${t.roundClosedStatus(physicalGame.round)}${physicalGame.players.some((player) => canRejoin(physicalGame, player.id)) ? ` ${t.rejoinStatus(eliminationScoreOf(physicalGame))}` : ''}`
                            : missingRoundScores > 0
                              ? `${t.roundOpenStatus} ${t.roundMissing(missingRoundScores)}`
                              : t.roundReady}
                        </p>
                        {!physicalGame.roundClosed && canCloseRound(physicalGame) && (
                          <button className="button primary" type="button" onClick={closeCurrentRound}>{t.closeRound}</button>
                        )}
                        {canStartNextRound(physicalGame) && (
                          <button className="button primary" type="button" onClick={beginNextRound}>{t.nextRound(physicalGame.round + 1)}</button>
                        )}
                        {canReopenRound(physicalGame) && (
                          <button className="button secondary" type="button" onClick={reopenCurrentRound}>{t.reopenRound}</button>
                        )}
                        {!confirmingEndGame && (
                          <button className="button secondary end-game-button" type="button" onClick={() => setConfirmingEndGame(true)}>{t.endGame}</button>
                        )}
                      </div>
                      {confirmingEndGame && (
                        <div className="end-game-confirm" role="alertdialog" aria-label={physicalGame.roundClosed ? t.endGameConfirmText : t.endGameMidRoundConfirmText}>
                          <p>{physicalGame.roundClosed ? t.endGameConfirmText : t.endGameMidRoundConfirmText}</p>
                          <button className="button primary danger" type="button" onClick={endPhysicalGame} autoFocus>{t.endGameConfirm}</button>
                          <button className="button secondary" type="button" onClick={() => setConfirmingEndGame(false)}>{t.cancel}</button>
                        </div>
                      )}
                      {!physicalGame.roundClosed && <p className="score-note">{t.scoreNote}</p>}
                      {scoreErrorText && <p className="form-error" role="alert">{scoreErrorText}</p>}
                    </>
                  )}
                </div>
              ) : showingRoom && digitalRoom?.gameType === 'ratscrew' ? (
                  <DigitalRatscrewRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-ratscrew')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'brisca' ? (
                  <DigitalBriscaRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-brisca')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'sieteymedio' ? (
                  <DigitalSieteRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-sieteymedio')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'blackjack' ? (
                  <DigitalBlackjackRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-blackjack')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'ocho' ? (
                  <DigitalOchoRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-ocho')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'hearts' ? (
                  <DigitalHeartsRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-hearts')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'spades' ? (
                  <DigitalSpadesRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-spades')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'gin' ? (
                  <DigitalGinRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-gin')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'klondike' ? (
                  <DigitalKlondikeRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-klondike')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'mus' ? (
                  <DigitalMusRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-mus')}
                    onRoomChange={setDigitalRoom}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'cinquillo' ? (
                  <DigitalCinquilloRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-cinquillo')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'tute' ? (
                  <DigitalTuteRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-tute')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'escoba' ? (
                  <DigitalEscobaRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom('digital-escoba')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom?.gameType === 'poker' ? (
                  <DigitalPokerRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom(digitalRoom.physical ? 'physical-poker-room' : 'digital-poker')}
                    onGoHome={() => leaveDigitalRoom('home')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : showingRoom && digitalRoom ? (
                  <DigitalChinchonRoom
                    room={digitalRoom}
                    memberId={digitalRoom.members.find((member) => member.identityId === digitalIdentityId)?.id ?? null}
                    language={language}
                    onLeave={() => leaveDigitalRoom()}
                    onGoHome={() => leaveDigitalRoom('home')}
                    onRoomChange={setDigitalRoom}
                    variantPresets={variantPresets}
                    onVariantPresetsChange={(presets) => updateSettings({ variantPresets: presets })}
                    signedIn={signedIn}
                  />
              ) : (
                  <div className="digital-room-panel">
                    <p className="eyebrow">{physicalPokerEntry ? `01 · ${t.physical}` : `02 · ${t.digital}`}{routeRoomCode ? '' : ` · ${digitalGameType === 'poker' ? t.pokerTitle : digitalGameType === 'ratscrew' ? t.ratscrewTitle : digitalGameType === 'brisca' ? gameCopy[language].games['digital-brisca'].title : digitalGameType === 'escoba' ? gameCopy[language].games['digital-escoba'].title : digitalGameType === 'tute' ? 'Tute' : digitalGameType === 'cinquillo' ? 'Cinquillo' : digitalGameType === 'sieteymedio' ? gameCopy[language].games['digital-sieteymedio'].title : digitalGameType === 'blackjack' ? gameCopy[language].games['digital-blackjack'].title : digitalGameType === 'ocho' ? gameCopy[language].games['digital-ocho'].title : digitalGameType === 'hearts' ? gameCopy[language].games['digital-hearts'].title : digitalGameType === 'spades' ? gameCopy[language].games['digital-spades'].title : digitalGameType === 'gin' ? gameCopy[language].games['digital-gin'].title : digitalGameType === 'klondike' ? gameCopy[language].games['digital-klondike'].title : digitalGameType === 'mus' ? gameCopy[language].games['digital-mus'].title : 'Chinchón'}`}</p>
                    <h1>{physicalPokerEntry ? t.pokerRoomTitle : t.digitalEntryTitle}</h1>
                    <p>{routeRoomCode ? t.inviteIntro(routeRoomCode) : physicalPokerEntry ? t.pokerPhysicalEntryIntro : digitalGameType === 'poker' ? t.pokerEntryIntro : digitalGameType === 'ratscrew' ? t.ratscrewEntryIntro : digitalGameType === 'brisca' ? t.briscaEntryIntro : digitalGameType === 'escoba' ? t.escobaEntryIntro : digitalGameType === 'tute' ? t.tuteEntryIntro : digitalGameType === 'cinquillo' ? t.cinquilloEntryIntro : digitalGameType === 'sieteymedio' ? t.sieteEntryIntro : digitalGameType === 'blackjack' ? gameCopy[language].games['digital-blackjack'].text : digitalGameType === 'ocho' ? gameCopy[language].games['digital-ocho'].text : digitalGameType === 'hearts' ? gameCopy[language].games['digital-hearts'].text : digitalGameType === 'spades' ? gameCopy[language].games['digital-spades'].text : digitalGameType === 'gin' ? gameCopy[language].games['digital-gin'].text : digitalGameType === 'klondike' ? gameCopy[language].games['digital-klondike'].text : digitalGameType === 'mus' ? gameCopy[language].games['digital-mus'].text : t.digitalEntryIntro}</p>
                    {!routeRoomCode && <HowToPlay game={digitalGameType} language={language} />}
                    {!supabaseConfiguration.ok && (
                      <p className="room-config-error" role="alert">{t.supabaseMissing}</p>
                    )}
                    {!online && <p className="room-config-error" role="alert">{t.offline}</p>}
                    {restoringRoomCode && <p className="room-status" role="status">{t.restoringRoom(restoringRoomCode)}</p>}
                    <div className="room-identity">
                      <label htmlFor="guest-name">{t.guestNameLabel}</label>
                      <input
                        id="guest-name"
                        value={guestName}
                        onChange={(event) => setGuestName(event.target.value)}
                        autoComplete="nickname"
                        maxLength={24}
                        aria-invalid={digitalError?.field === 'name'}
                        aria-describedby={digitalError?.field === 'name' ? 'guest-name-error' : undefined}
                      />
                      {digitalError?.field === 'name' && <p className="form-error" id="guest-name-error" role="alert">{digitalError.message}</p>}
                    </div>
                    <div className={routeRoomCode ? 'room-actions is-invite' : 'room-actions'}>
                      <div className="room-action-block">
                        <button
                          className={routeRoomCode ? 'button secondary' : 'button primary'}
                          type="button"
                          onClick={createDigitalRoom}
                          disabled={digitalPending !== null || restoringRoomCode !== null || !supabaseConfiguration.ok}
                        >{digitalPending === 'create' ? t.creatingRoom : t.createRoom}</button>
                      </div>
                      <div className="room-actions-divider" aria-hidden="true"><span>{t.roomOr}</span></div>
                      <form
                        className="join-room room-action-block"
                        onSubmit={(event) => {
                          event.preventDefault()
                          void joinDigitalRoom()
                        }}
                      >
                        <label htmlFor="join-code">{t.joinCodeLabel}</label>
                        <input
                          id="join-code"
                          value={joinCode}
                          onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                          maxLength={6}
                          autoComplete="off"
                          autoCapitalize="characters"
                          spellCheck={false}
                          aria-invalid={digitalError?.field === 'code'}
                          aria-describedby={digitalError?.field === 'code' ? 'join-code-error' : undefined}
                        />
                        <button
                          className={routeRoomCode ? 'button primary' : 'button secondary'}
                          type="submit"
                          disabled={digitalPending !== null || restoringRoomCode !== null || !supabaseConfiguration.ok}
                        >{digitalPending === 'join' ? t.joiningRoom : t.joinRoom}</button>
                        {digitalError?.field === 'code' && <p className="form-error" id="join-code-error" role="alert">{digitalError.message}</p>}
                      </form>
                    </div>
                    {digitalError?.field === 'general' && <p className="form-error" role="alert">{digitalError.message}</p>}
                  </div>
              )
            }
          </section>
        )}
      </main>
      {showLoginPrompt && (
        <LoginPrompt language={language} accountLink={linkProps({ name: 'account' })} onClose={() => setLoginPromptClosed(true)} />
      )}

    </div>
  )
}

export default App
