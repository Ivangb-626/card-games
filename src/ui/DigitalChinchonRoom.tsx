import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type DOMAttributes, type PointerEvent as ReactPointerEvent } from 'react'
import {
  canPinJoker,
  isJoker,
  jokerEndOptions,
  jokerRankForEnd,
  jokerSuitOptions,
  layOffJokerEnds,
  manualArrangement,
  meldsWithCard,
  orderedMeldCards,
  placeMeld,
  preferredClosingArrangement,
  sortCards,
  rankLabel,
  type ChinchonCard,
  type JokerEnd,
  type JokerPins,
  type MeldSlot,
  type SpanishSuit,
} from '../domain/chinchon'
import { DIGITAL_MAX_PLAYERS, requiredNextRoundReady, startDrawWinner, type DigitalPublicView, type DigitalRevealedHand } from '../domain/digitalChinchon'
import { canRejoin, getLowestScorePlayers, getRejoinScore, getWinners, isPlayerEliminated } from '../domain/physicalGame'
import type { DigitalRoom } from '../domain/room'
import type { VariantPresets } from '../domain/variants'
import {
  supabaseChinchonSource,
  type GameAction,
  type GameSnapshot,
  type GameSource,
} from '../infrastructure/supabase/gameRepository'
import { addBotInSupabase, expelMemberInSupabase, removeBotInSupabase, setMemberAutoPlayInSupabase } from '../infrastructure/supabase/roomRepository'
import type { Language } from './language'
import { HowToPlay } from './HowToPlay'
import { PlayerAvatar } from './PlayerAvatar'
import { AbsencePanel, absentPlayers, ConfirmButton, presenceCopy, presenceStatusLabel, ShareRoomLink } from './RoomPresence'
import { CardBack, SpanishCardFace, SuitIcon } from './SpanishCard'
import { motionEnabled, useCardMotion } from './useCardMotion'
import { StartDrawReveal } from './StartDrawReveal'
import { TurnCountdown, useTurnCountdown } from './TurnCountdown'
import { playSound, turnNotice, useKeepAwake, useSoundOnChange, useTurnAlert } from './gameEffects'
import { RoomReactions } from './RoomReactions'
import { ShareResultButton } from './ShareResultButton'
import { useRoomVariants } from './useRoomVariants'
import { HostChoosesRules, VariantsPanel, VariantsSummary } from './VariantsPanel'

const GAME_REFRESH_MS = 4000
/** Píxeles que hay que mover el comodín para que cuente como arrastre y no como clic. */
const DRAG_THRESHOLD = 6
/** Margen (px) alrededor de cada carta en el que aún cuenta soltar otra encima. */
const DROP_MARGIN = 14

const SUIT_NAMES: Record<Language, Record<Exclude<ChinchonCard['suit'], 'comodin'>, string>> = {
  es: { oros: 'oros', copas: 'copas', espadas: 'espadas', bastos: 'bastos' },
  en: { oros: 'coins', copas: 'cups', espadas: 'swords', bastos: 'clubs' },
  it: { oros: 'denari', copas: 'coppe', espadas: 'spade', bastos: 'bastoni' },
  eu: { oros: 'urreak', copas: 'kopak', espadas: 'ezpatak', bastos: 'bastoiak' },
}
const RANK_NAMES: Record<Language, Record<number, string>> = {
  es: { 1: 'As', 10: 'Sota', 11: 'Caballo', 12: 'Rey' },
  en: { 1: 'Ace', 10: 'Jack', 11: 'Knight', 12: 'King' },
  it: { 1: 'Asso', 10: 'Fante', 11: 'Cavallo', 12: 'Re' },
  eu: { 1: 'Bateko', 10: 'Txanka', 11: 'Zaldia', 12: 'Errege' },
}

const copy = {
  es: {
    room: (code: string) => `Sala ${code}`,
    shareCode: 'Comparte este código para que se unan. La sala admite de 2 a 4 jugadores.',
    players: 'Jugadores de la sala',
    host: 'Anfitrión',
    you: 'Tú',
    bot: 'Bot',
    addBot: 'Añadir bot',
    addingBot: 'Añadiendo…',
    removeBot: (name: string) => `Quitar a ${name}`,
    botHint: 'Los bots juegan solos, con las mismas reglas y sin ver las cartas de nadie.',
    startGame: 'Empezar partida',
    needPlayers: 'Hacen falta al menos 2 jugadores para empezar.',
    waitingHost: 'Esperando a que el anfitrión empiece la partida…',
    leave: 'Salir de la sala',
    loading: 'Cargando la partida…',
    round: (round: number) => `Ronda ${round}`,
    roundColumn: 'Ronda',
    deck: (count: number) => `Mazo · ${count}`,
    drawDeck: 'Robar del mazo',
    drawDiscard: 'Coger del descarte',
    drewDeck: (name: string) => `${name} roba del mazo`,
    drewDiscard: (name: string, card: string) => `${name} coge del descarte: ${card}`,
    emptyDiscard: 'Descarte vacío',
    yourTurnDraw: 'Tu turno: roba del mazo o coge la carta del descarte.',
    yourTurnDiscard: 'Elige una carta para descartar o cerrar.',
    turnOf: (name: string) => `Turno de ${name}.`,
    yourHand: 'Tu mano',
    looseLabel: (points: number) => `Puntos sueltos: ${points}`,
    groupHint: 'Junta tú tus combinaciones: arrastra una carta encima de otra, o tócala y elige con cuáles va.',
    tiePlace: 'Juntar con:',
    tieAuto: 'Suelta',
    tieHint: 'También puedes arrastrar una carta encima de otra para juntarlas en la misma combinación.',
    tieCannot: 'Esas cartas no forman una combinación: hacen falta 3 o más del mismo número, o seguidas del mismo palo.',
    fixedMeld: 'Combinación elegida por ti',
    discard: 'Descartar',
    close: 'Cerrar con esta carta',
    closeHint: 'Para cerrar, la carta elegida se aparta y con las otras 7 solo puede quedar una carta suelta de 5 o menos.',
    firstLapHint: 'En la primera vuelta de la ronda no se puede cerrar: hay que esperar a que todos hayan jugado un turno.',
    closeJokerAs: (label: string) => `Cerrar con el comodín como ${label}`,
    jokerEnd: 'El comodín hace de:',
    jokerAs: (label: string) => `comodín como ${label}`,
    jokerPlace: 'Poner el comodín con:',
    jokerAuto: 'Suelto',
    jokerHint: 'También puedes arrastrar el comodín encima de una carta: en su mitad izquierda hace de la carta anterior y en la derecha, de la siguiente.',
    jokerCannot: 'El comodín no puede formar combinación con esa carta.',
    joining: 'Entrando en la partida…',
    lateJoinNote: 'Has entrado con la partida empezada: jugarás desde la siguiente ronda.',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} cartas`,
    out: 'Fuera',
    closedBy: (name: string) => `${name} ha cerrado. Coloca tus cartas sueltas en sus combinaciones y pulsa «Listo».`,
    closerWaiting: 'Has cerrado. Los demás están ligando sus cartas.',
    layOffHere: 'Ligar aquí',
    layOffAs: (rank: string) => `Ligar como ${rank}`,
    takeBack: (label: string) => `Devolver ${label} a tu mano`,
    ready: 'Listo',
    readyDone: 'Listo. Esperando al resto…',
    waitingFor: (names: string[]) => `Esperando a: ${names.join(', ')}`,
    roundResults: (round: number) => `Resultado de la ronda ${round}`,
    closingCard: 'Carta apartada al cerrar',
    laidOff: 'Ligadas',
    loose: 'Sueltas',
    roundPoints: (points: number) => `${points > 0 ? '+' : ''}${points} puntos`,
    scoreboard: 'Marcador',
    total: 'Total',
    rejoins: 'Reenganches',
    rejoin: (score: number) => `Reengancharme con ${score}`,
    startNextRound: (round: number) => `Empezar ronda ${round}`,
    readyNextRound: 'Listo para la siguiente ronda',
    nextRoundReady: (count: number, required: number) => `Listos: ${count} de ${required}. El anfitrión también puede empezarla.`,
    waitingNextRound: 'Esperando a que empiece la siguiente ronda…',
    eliminatedWait: 'Estás fuera: no juegas esta ronda.',
    finished: 'Fin de la partida',
    summaryRounds: (count: number) => count === 1 ? '1 ronda' : `${count} rondas`,
    standings: 'Clasificación final',
    byRound: 'Resumen ronda a ronda',
    winnerBadge: 'Ganador',
    lowestBadge: 'Menos puntos',
    pointsShort: (points: number) => `${points} puntos`,
    rejoinCount: (count: number) => count === 1 ? '1 reenganche' : `${count} reenganches`,
    lastRound: 'Ver las manos de la última ronda',
    newRoom: 'Crear o entrar en otra sala',
    // En un solo dispositivo (Todo en uno) no hay sala.
    leaveLocal: 'Salir de la partida',
    newGameLocal: 'Nueva partida',
    rematch: 'Revancha',
    rematchWait: 'Si el anfitrión quiere, lanzará aquí la revancha con los mismos jugadores.',
    backToHome: 'Volver al inicio',
    winner: (names: string[]) => `${names.length === 1 ? 'Gana' : 'Ganan'} ${names.join(' y ')}.`,
    lowest: (names: string[]) => `Sin ganador. Menos puntos: ${names.join(' y ')}.`,
    undo: (what: string) => `Deshacer: ${what}`,
    undoRoundEnd: 'Deshacer el cierre de la ronda',
    undoActions: {
      'draw-deck': 'robar del mazo', 'draw-discard': 'robar del descarte', discard: 'descartar', close: 'cerrar',
      'lay-off': 'ligar', 'take-back': 'devolver la carta', 'lay-off-ready': 'listo',
    } as Record<string, string>,
    errors: {
      'not-your-turn': 'No es tu turno.',
      'already-drawn': 'Ya has robado en este turno.',
      'must-draw-first': 'Primero tienes que robar una carta.',
      'deck-empty': 'No quedan cartas para robar.',
      'card-not-in-hand': 'Esa carta no está en tu mano.',
      'cannot-close': 'No puedes cerrar con esa carta.',
      'first-lap': 'En la primera vuelta de la ronda todavía no se puede cerrar.',
      'cannot-lay-off': 'Esa carta no encaja en esa combinación.',
      'invalid-meld': 'No puedes devolver esa carta: otra carta ligada depende de ella.',
      'already-ready': 'Ya has marcado «Listo».',
      'not-host': 'Solo el anfitrión puede hacer eso.',
      paused: 'La partida está en pausa hasta que vuelva quien falta.',
      'nothing-to-undo': 'No hay nada que deshacer: alguien ha jugado después.',
      'cannot-expel-host': 'No se puede expulsar al anfitrión.',
      'version-conflict': 'La mesa ha cambiado mientras jugabas. Vuelve a intentarlo.',
      'not-configured': 'Supabase no está configurado en este entorno.',
      network: 'Sin conexión a internet: la jugada no se ha enviado. Se volverá a ver la mesa al recuperar la conexión.',
      default: 'No se pudo completar la jugada.',
    } as Record<string, string>,
  },
  en: {
    room: (code: string) => `Room ${code}`,
    shareCode: 'Share this code so others can join. Rooms take 2 to 4 players.',
    players: 'Players in the room',
    host: 'Host',
    you: 'You',
    bot: 'Bot',
    addBot: 'Add bot',
    addingBot: 'Adding…',
    removeBot: (name: string) => `Remove ${name}`,
    botHint: 'Bots play on their own, with the same rules and without seeing anyone\'s cards.',
    startGame: 'Start game',
    needPlayers: 'At least 2 players are needed to start.',
    waitingHost: 'Waiting for the host to start the game…',
    leave: 'Leave room',
    loading: 'Loading the game…',
    round: (round: number) => `Round ${round}`,
    roundColumn: 'Round',
    deck: (count: number) => `Deck · ${count}`,
    drawDeck: 'Draw from deck',
    drawDiscard: 'Take the discard',
    drewDeck: (name: string) => `${name} draws from the deck`,
    drewDiscard: (name: string, card: string) => `${name} takes from the discard: ${card}`,
    emptyDiscard: 'Empty discard',
    yourTurnDraw: 'Your turn: draw from the deck or take the discard.',
    yourTurnDiscard: 'Choose a card to discard or to close with.',
    turnOf: (name: string) => `${name}'s turn.`,
    yourHand: 'Your hand',
    looseLabel: (points: number) => `Loose points: ${points}`,
    groupHint: 'Group your combinations yourself: drag a card onto another, or tap it and choose what it goes with.',
    tiePlace: 'Join with:',
    tieAuto: 'Loose',
    tieHint: 'You can also drag a card onto another one to put them in the same combination.',
    tieCannot: 'Those cards do not form a combination: you need 3 or more of the same number, or in a row of the same suit.',
    fixedMeld: 'Combination you chose',
    discard: 'Discard',
    close: 'Close with this card',
    closeHint: 'To close, the chosen card is set aside and the other 7 may leave at most one loose card worth 5 or less.',
    firstLapHint: 'Nobody can close in the first lap of the round: wait until everyone has played a turn.',
    closeJokerAs: (label: string) => `Close with the joker as ${label}`,
    jokerEnd: 'The joker plays as:',
    jokerAs: (label: string) => `joker as ${label}`,
    jokerPlace: 'Put the joker with:',
    jokerAuto: 'Loose',
    jokerHint: 'You can also drag the joker onto a card: on its left half it plays as the card before, on its right half as the card after.',
    jokerCannot: "The joker can't form a meld with that card.",
    joining: 'Joining the game…',
    lateJoinNote: 'You joined a game in progress: you will play from the next round.',
    cards: (count: number) => count === 1 ? '1 card' : `${count} cards`,
    out: 'Out',
    closedBy: (name: string) => `${name} has closed. Lay your loose cards on their melds and press "Ready".`,
    closerWaiting: 'You closed. The others are laying off their cards.',
    layOffHere: 'Lay off here',
    layOffAs: (rank: string) => `Lay off as ${rank}`,
    takeBack: (label: string) => `Take ${label} back`,
    ready: 'Ready',
    readyDone: 'Ready. Waiting for the others…',
    waitingFor: (names: string[]) => `Waiting for: ${names.join(', ')}`,
    roundResults: (round: number) => `Round ${round} results`,
    closingCard: 'Card set aside to close',
    laidOff: 'Laid off',
    loose: 'Loose',
    roundPoints: (points: number) => `${points > 0 ? '+' : ''}${points} points`,
    scoreboard: 'Scoreboard',
    total: 'Total',
    rejoins: 'Rejoins',
    rejoin: (score: number) => `Rejoin at ${score}`,
    startNextRound: (round: number) => `Start round ${round}`,
    readyNextRound: 'Ready for the next round',
    nextRoundReady: (count: number, required: number) => `Ready: ${count} of ${required}. The host can also start it.`,
    waitingNextRound: 'Waiting for the next round to start…',
    eliminatedWait: 'You are out: you sit this round out.',
    finished: 'Game over',
    summaryRounds: (count: number) => count === 1 ? '1 round' : `${count} rounds`,
    standings: 'Final standings',
    byRound: 'Round by round',
    winnerBadge: 'Winner',
    lowestBadge: 'Fewest points',
    pointsShort: (points: number) => `${points} points`,
    rejoinCount: (count: number) => count === 1 ? '1 rejoin' : `${count} rejoins`,
    lastRound: 'Show the hands of the last round',
    newRoom: 'Create or join another room',
    leaveLocal: 'Leave the game',
    newGameLocal: 'New game',
    rematch: 'Rematch',
    rematchWait: 'If the host wants, they will start a rematch here with the same players.',
    backToHome: 'Back to start',
    winner: (names: string[]) => `${names.join(' and ')} ${names.length === 1 ? 'wins' : 'win'}.`,
    lowest: (names: string[]) => `No winner. Fewest points: ${names.join(' and ')}.`,
    undo: (what: string) => `Undo: ${what}`,
    undoRoundEnd: 'Undo the end of the round',
    undoActions: {
      'draw-deck': 'draw from the deck', 'draw-discard': 'draw from the discard', discard: 'discard', close: 'close',
      'lay-off': 'lay off', 'take-back': 'take the card back', 'lay-off-ready': 'ready',
    } as Record<string, string>,
    errors: {
      'not-your-turn': "It's not your turn.",
      'already-drawn': 'You have already drawn this turn.',
      'must-draw-first': 'Draw a card first.',
      'deck-empty': 'There are no cards left to draw.',
      'card-not-in-hand': 'That card is not in your hand.',
      'cannot-close': "You can't close with that card.",
      'first-lap': "You can't close yet: it is the first lap of the round.",
      'cannot-lay-off': "That card doesn't fit that meld.",
      'invalid-meld': "You can't take that card back: another laid-off card depends on it.",
      'already-ready': 'You are already marked as ready.',
      'not-host': 'Only the host can do that.',
      paused: 'The game is paused until whoever is missing comes back.',
      'nothing-to-undo': 'Nothing to undo: someone has played since.',
      'cannot-expel-host': 'The host cannot be removed.',
      'version-conflict': 'The table changed while you were playing. Try again.',
      'not-configured': 'Supabase is not configured here.',
      network: 'No internet connection: the move was not sent. The table comes back when the connection returns.',
      default: 'That move could not be completed.',
    } as Record<string, string>,
  },
  it: {
    room: (code: string) => `Stanza ${code}`,
    shareCode: 'Condividi questo codice perché entrino. La stanza ammette da 2 a 4 giocatori.',
    players: 'Giocatori della stanza',
    host: 'Host',
    you: 'Tu',
    bot: 'Bot',
    addBot: 'Aggiungi bot',
    addingBot: 'Aggiunta…',
    removeBot: (name: string) => `Togli ${name}`,
    botHint: 'I bot giocano da soli, con le stesse regole e senza vedere le carte di nessuno.',
    startGame: 'Inizia la partita',
    needPlayers: 'Servono almeno 2 giocatori per iniziare.',
    waitingHost: 'In attesa che l’host inizi la partita…',
    leave: 'Esci dalla stanza',
    loading: 'Carico la partita…',
    round: (round: number) => `Mano ${round}`,
    roundColumn: 'Mano',
    deck: (count: number) => `Mazzo · ${count}`,
    drawDeck: 'Pesca dal mazzo',
    drawDiscard: 'Prendi dagli scarti',
    drewDeck: (name: string) => `${name} pesca dal mazzo`,
    drewDiscard: (name: string, card: string) => `${name} prende dagli scarti: ${card}`,
    emptyDiscard: 'Scarti vuoti',
    yourTurnDraw: 'Tocca a te: pesca dal mazzo o prendi dagli scarti.',
    yourTurnDiscard: 'Scegli una carta da scartare o con cui chiudere.',
    turnOf: (name: string) => `Turno di ${name}.`,
    yourHand: 'La tua mano',
    looseLabel: (points: number) => `Punti sciolti: ${points}`,
    groupHint: 'Raggruppa tu le combinazioni: trascina una carta su un’altra, o toccala e scegli con cosa va.',
    tiePlace: 'Unisci con:',
    tieAuto: 'Sciolta',
    tieHint: 'Puoi anche trascinare una carta su un’altra per metterle nella stessa combinazione.',
    tieCannot: 'Queste carte non fanno combinazione: servono 3 o più dello stesso numero, o in fila dello stesso seme.',
    fixedMeld: 'Combinazione scelta da te',
    discard: 'Scarta',
    close: 'Chiudi con questa carta',
    closeHint: 'Per chiudere, la carta scelta si mette da parte e le altre 7 possono lasciare al massimo una carta sciolta da 5 o meno.',
    firstLapHint: 'Nessuno può chiudere nel primo giro della mano: aspetta che tutti abbiano giocato un turno.',
    closeJokerAs: (label: string) => `Chiudi con il jolly come ${label}`,
    jokerEnd: 'Il jolly fa da:',
    jokerAs: (label: string) => `jolly come ${label}`,
    jokerPlace: 'Metti il jolly con:',
    jokerAuto: 'Sciolto',
    jokerHint: 'Puoi anche trascinare il jolly su una carta: sulla metà sinistra fa da carta precedente, sulla destra da carta seguente.',
    jokerCannot: 'Il jolly non può fare combinazione con quella carta.',
    joining: 'Entro nella partita…',
    lateJoinNote: 'Sei entrato in una partita iniziata: giocherai dalla prossima mano.',
    cards: (count: number) => count === 1 ? '1 carta' : `${count} carte`,
    out: 'Fuori',
    closedBy: (name: string) => `${name} ha chiuso. Attacca le tue carte sciolte alle sue combinazioni e premi «Pronto».`,
    closerWaiting: 'Hai chiuso. Gli altri stanno attaccando le loro carte.',
    layOffHere: 'Attacca qui',
    layOffAs: (rank: string) => `Attacca come ${rank}`,
    takeBack: (label: string) => `Riprendi ${label}`,
    ready: 'Pronto',
    readyDone: 'Pronto. In attesa degli altri…',
    waitingFor: (names: string[]) => `In attesa di: ${names.join(', ')}`,
    roundResults: (round: number) => `Risultati della mano ${round}`,
    closingCard: 'Carta messa da parte per chiudere',
    laidOff: 'Attaccate',
    loose: 'Sciolte',
    roundPoints: (points: number) => `${points > 0 ? '+' : ''}${points} punti`,
    scoreboard: 'Segnapunti',
    total: 'Totale',
    rejoins: 'Rientri',
    rejoin: (score: number) => `Rientra a ${score}`,
    startNextRound: (round: number) => `Inizia la mano ${round}`,
    readyNextRound: 'Pronto per la prossima mano',
    nextRoundReady: (count: number, required: number) => `Pronti: ${count} su ${required}. Anche l’host può iniziarla.`,
    waitingNextRound: 'In attesa che inizi la prossima mano…',
    eliminatedWait: 'Sei fuori: salti questa mano.',
    finished: 'Partita finita',
    summaryRounds: (count: number) => count === 1 ? '1 mano' : `${count} mani`,
    standings: 'Classifica finale',
    byRound: 'Mano per mano',
    winnerBadge: 'Vincitore',
    lowestBadge: 'Meno punti',
    pointsShort: (points: number) => `${points} punti`,
    rejoinCount: (count: number) => count === 1 ? '1 rientro' : `${count} rientri`,
    lastRound: 'Mostra le mani dell’ultima mano',
    newRoom: 'Crea o entra in un’altra stanza',
    leaveLocal: 'Esci dalla partita',
    newGameLocal: 'Nuova partita',
    rematch: 'Rivincita',
    rematchWait: 'Se l’host vuole, lancerà qui la rivincita con gli stessi giocatori.',
    backToHome: 'Torna all’inizio',
    winner: (names: string[]) => `${names.length === 1 ? 'Vince' : 'Vincono'} ${names.join(' e ')}.`,
    lowest: (names: string[]) => `Nessun vincitore. Meno punti: ${names.join(' e ')}.`,
    undo: (what: string) => `Annulla: ${what}`,
    undoRoundEnd: 'Annulla la fine della mano',
    undoActions: {
      'draw-deck': 'pescare dal mazzo', 'draw-discard': 'pescare dagli scarti', discard: 'scartare', close: 'chiudere',
      'lay-off': 'attaccare', 'take-back': 'riprendere la carta', 'lay-off-ready': 'pronto',
    } as Record<string, string>,
    errors: {
      'not-your-turn': 'Non è il tuo turno.',
      'already-drawn': 'Hai già pescato in questo turno.',
      'must-draw-first': 'Prima pesca una carta.',
      'deck-empty': 'Non restano carte da pescare.',
      'card-not-in-hand': 'Questa carta non è nella tua mano.',
      'cannot-close': 'Non puoi chiudere con questa carta.',
      'first-lap': 'Non puoi ancora chiudere: è il primo giro della mano.',
      'cannot-lay-off': 'Questa carta non va in quella combinazione.',
      'invalid-meld': 'Non puoi riprendere questa carta: un’altra carta attaccata dipende da lei.',
      'already-ready': 'Sei già segnato come pronto.',
      'not-host': 'Solo l’host può farlo.',
      paused: 'La partita è in pausa finché non torna chi manca.',
      'nothing-to-undo': 'Niente da annullare: qualcuno ha già giocato.',
      'cannot-expel-host': 'L’host non può essere espulso.',
      'version-conflict': 'Il tavolo è cambiato mentre giocavi. Riprova.',
      'not-configured': 'Supabase non è configurato qui.',
      network: 'Nessuna connessione a internet: la giocata non è stata inviata. Il tavolo torna quando torna la connessione.',
      default: 'Non è stato possibile fare la giocata.',
    } as Record<string, string>,
  },
  eu: {
    room: (code: string) => `${code} gela`,
    shareCode: 'Partekatu kode hau besteak sar daitezen. Gelak 2tik 4ra jokalari onartzen ditu.',
    players: 'Gelako jokalariak',
    host: 'Antolatzailea',
    you: 'Zu',
    bot: 'Bota',
    addBot: 'Gehitu bota',
    addingBot: 'Gehitzen…',
    removeBot: (name: string) => `Kendu ${name}`,
    botHint: 'Botek beren kabuz jokatzen dute, arau berberekin eta inoren kartak ikusi gabe.',
    startGame: 'Hasi partida',
    needPlayers: 'Gutxienez 2 jokalari behar dira hasteko.',
    waitingHost: 'Antolatzaileak partida hastearen zain…',
    leave: 'Irten gelatik',
    loading: 'Partida kargatzen…',
    round: (round: number) => `${round}. txanda`,
    roundColumn: 'Txanda',
    deck: (count: number) => `Sorta · ${count}`,
    drawDeck: 'Hartu sortatik',
    drawDiscard: 'Hartu baztertuetatik',
    drewDeck: (name: string) => `${name}(e)k sortatik hartu du`,
    drewDiscard: (name: string, card: string) => `${name}(e)k baztertuetatik hartu du: ${card}`,
    emptyDiscard: 'Baztertuak hutsik',
    yourTurnDraw: 'Zure txanda: hartu sortatik edo baztertuetatik.',
    yourTurnDiscard: 'Aukeratu karta bat baztertzeko edo ixteko.',
    turnOf: (name: string) => `${name}(r)en txanda.`,
    yourHand: 'Zure eskua',
    looseLabel: (points: number) => `Puntu solteak: ${points}`,
    groupHint: 'Zuk zeuk bildu konbinazioak: arrastatu karta bat beste baten gainera, edo ukitu eta aukeratu zerekin doan.',
    tiePlace: 'Lotu honekin:',
    tieAuto: 'Soltea',
    tieHint: 'Karta bat beste baten gainera arrasta dezakezu konbinazio berean jartzeko.',
    tieCannot: 'Karta horiek ez dute konbinaziorik osatzen: zenbaki bereko 3 edo gehiago behar dira, edo palo bereko segidan.',
    fixedMeld: 'Zuk aukeratutako konbinazioa',
    discard: 'Baztertu',
    close: 'Itxi karta honekin',
    closeHint: 'Ixteko, aukeratutako karta alde batera uzten da eta beste 7ek gehienez 5 edo gutxiagoko karta solte bat utz dezakete.',
    firstLapHint: 'Inork ezin du itxi txandaren lehen itzulian: itxaron denek txanda bat jokatu arte.',
    closeJokerAs: (label: string) => `Itxi jokerra ${label} gisa`,
    jokerEnd: 'Jokerrak egiten du:',
    jokerAs: (label: string) => `jokerra ${label} gisa`,
    jokerPlace: 'Jarri jokerra honekin:',
    jokerAuto: 'Soltea',
    jokerHint: 'Jokerra karta baten gainera ere arrasta dezakezu: ezkerreko erdian aurreko karta da, eskuinekoan hurrengoa.',
    jokerCannot: 'Jokerrak ezin du karta horrekin konbinaziorik osatu.',
    joining: 'Partidan sartzen…',
    lateJoinNote: 'Hasita zegoen partida batean sartu zara: hurrengo txandatik jokatuko duzu.',
    cards: (count: number) => count === 1 ? 'karta 1' : `${count} karta`,
    out: 'Kanpoan',
    closedBy: (name: string) => `${name}(e)k itxi du. Lotu zure karta solteak bere konbinazioetara eta sakatu «Prest».`,
    closerWaiting: 'Itxi duzu. Besteak beren kartak lotzen ari dira.',
    layOffHere: 'Lotu hemen',
    layOffAs: (rank: string) => `Lotu ${rank} gisa`,
    takeBack: (label: string) => `Hartu berriro ${label}`,
    ready: 'Prest',
    readyDone: 'Prest. Besteen zain…',
    waitingFor: (names: string[]) => `Hauen zain: ${names.join(', ')}`,
    roundResults: (round: number) => `${round}. txandaren emaitzak`,
    closingCard: 'Ixteko alde batera utzitako karta',
    laidOff: 'Lotuak',
    loose: 'Solteak',
    roundPoints: (points: number) => `${points > 0 ? '+' : ''}${points} puntu`,
    scoreboard: 'Markagailua',
    total: 'Guztira',
    rejoins: 'Itzulerak',
    rejoin: (score: number) => `Itzuli ${score}ean`,
    startNextRound: (round: number) => `Hasi ${round}. txanda`,
    readyNextRound: 'Prest hurrengo txandarako',
    nextRoundReady: (count: number, required: number) => `Prest: ${required}tik ${count}. Antolatzaileak ere has dezake.`,
    waitingNextRound: 'Hurrengo txanda hastearen zain…',
    eliminatedWait: 'Kanpoan zaude: txanda hau ez duzu jokatzen.',
    finished: 'Partida amaituta',
    summaryRounds: (count: number) => count === 1 ? 'Txanda 1' : `${count} txanda`,
    standings: 'Azken sailkapena',
    byRound: 'Txandaz txanda',
    winnerBadge: 'Irabazlea',
    lowestBadge: 'Puntu gutxien',
    pointsShort: (points: number) => `${points} puntu`,
    rejoinCount: (count: number) => count === 1 ? 'Itzulera 1' : `${count} itzulera`,
    lastRound: 'Erakutsi azken txandako eskuak',
    newRoom: 'Sortu beste gela bat edo sartu batean',
    leaveLocal: 'Irten partidatik',
    newGameLocal: 'Partida berria',
    rematch: 'Mendekua',
    rematchWait: 'Antolatzaileak nahi badu, mendekua hemen bertan abiaraziko du jokalari berberekin.',
    backToHome: 'Itzuli hasierara',
    winner: (names: string[]) => `Irabazlea: ${names.join(' eta ')}.`,
    lowest: (names: string[]) => `Irabazlerik ez. Puntu gutxien: ${names.join(' eta ')}.`,
    undo: (what: string) => `Desegin: ${what}`,
    undoRoundEnd: 'Desegin txandaren amaiera',
    undoActions: {
      'draw-deck': 'sortatik hartzea', 'draw-discard': 'baztertuetatik hartzea', discard: 'baztertzea', close: 'ixtea',
      'lay-off': 'lotzea', 'take-back': 'karta berriro hartzea', 'lay-off-ready': 'prest',
    } as Record<string, string>,
    errors: {
      'not-your-turn': 'Ez da zure txanda.',
      'already-drawn': 'Txanda honetan hartu duzu jada.',
      'must-draw-first': 'Hartu karta bat lehenik.',
      'deck-empty': 'Ez da hartzeko kartarik geratzen.',
      'card-not-in-hand': 'Karta hori ez dago zure eskuan.',
      'cannot-close': 'Ezin duzu karta horrekin itxi.',
      'first-lap': 'Oraindik ezin duzu itxi: txandaren lehen itzulia da.',
      'cannot-lay-off': 'Karta hori ez dator konbinazio horretan.',
      'invalid-meld': 'Ezin duzu karta hori berriro hartu: lotutako beste karta bat haren menpe dago.',
      'already-ready': 'Prest gisa markatuta zaude jada.',
      'not-host': 'Antolatzaileak bakarrik egin dezake hori.',
      paused: 'Partida etenda dago falta dena itzuli arte.',
      'nothing-to-undo': 'Ez dago desegiteko ezer: norbaitek jokatu du ordutik.',
      'cannot-expel-host': 'Antolatzailea ezin da kanporatu.',
      'version-conflict': 'Mahaia aldatu da jokatzen ari zinen bitartean. Saiatu berriro.',
      'not-configured': 'Supabase ez dago hemen konfiguratuta.',
      network: 'Ez dago Interneteko konexiorik: jokaldia ez da bidali. Mahaia konexioa itzultzean itzuliko da.',
      default: 'Ezin izan da jokaldia egin.',
    } as Record<string, string>,
  },
} as const

export function cardName(card: ChinchonCard, language: Language): string {
  if (card.suit === 'comodin') return { es: 'Comodín', en: 'Joker', it: 'Jolly', eu: 'Jokerra' }[language]
  const rank = RANK_NAMES[language][card.rank] ?? String(card.rank)
  const suit = SUIT_NAMES[language][card.suit]
  return { es: `${rank} de ${suit}`, en: `${rank} of ${suit}`, it: `${rank} di ${suit}`, eu: `${suit} ${rank}` }[language]
}

type CardProps = {
  card: ChinchonCard
  language: Language
  /** Número que representa un comodín ya colocado. */
  as?: number | null
  /** Palo que representa el comodín en un grupo. */
  asSuit?: SpanishSuit
  selected?: boolean
  muted?: boolean
  onClick?: () => void
  disabled?: boolean
  label?: string
  className?: string
  /** Origen de la animación si la carta aparece nueva: el mazo o el asiento de un jugador. */
  flipFrom?: string
  dragHandlers?: DOMAttributes<HTMLButtonElement>
}

function CardFace({ card, language, as, asSuit, selected, muted, onClick, disabled, label, className: extra, flipFrom, dragHandlers }: CardProps) {
  const className = `dc-card suit-${card.suit}${selected ? ' is-selected' : ''}${muted ? ' is-muted' : ''}${extra ? ` ${extra}` : ''}`
  const asLabel = as ? rankLabel({ id: '', suit: 'oros', rank: as }) : null
  const content = (
    <>
      <SpanishCardFace card={card} />
      {asLabel && <span className="dc-card-as" aria-hidden="true">={asLabel}{asSuit && <SuitIcon suit={asSuit} />}</span>}
    </>
  )
  const represented = as && asSuit ? cardName({ id: '', suit: asSuit, rank: as }, language) : asLabel
  const name = represented ? `${cardName(card, language)} (${copy[language].jokerAs(represented)})` : cardName(card, language)
  // La animación va en un envoltorio para no mezclarse con el desplazamiento de la carta seleccionada.
  return (
    <span className="dc-slot" data-flip-id={card.id} data-flip-from={flipFrom}>
      {onClick ? (
        <button
          className={className}
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-pressed={selected}
          aria-label={label ?? name}
          data-card-id={card.id}
          {...dragHandlers}
        >
          {content}
        </button>
      ) : <span className={className} role="img" aria-label={label ?? name}>{content}</span>}
    </span>
  )
}

/**
 * Cartas de una combinación en orden de mesa, con lo que representa el comodín. Sin `jokerSuits`
 * no se sabe qué palo eligió el jugador en un grupo, así que no se muestra.
 */
function meldDisplay(meld: ChinchonCard[], jokerEnds: Record<string, JokerEnd> = {}, jokerSuits?: Record<string, SpanishSuit>): MeldSlot[] {
  const joker = meld.find(isJoker)
  const placed = placeMeld(meld, joker ? jokerEnds[joker.id] : undefined, joker ? jokerSuits?.[joker.id] : undefined)
  if (!placed) return sortCards(meld).map((card) => ({ card, as: null }))
  return orderedMeldCards(placed).map((slot) => jokerSuits ? slot : { ...slot, asSuit: undefined })
}

type Props = {
  room: DigitalRoom
  memberId: string | null
  language: Language
  onLeave: () => void
  onGoHome: () => void
  /** La sala actualizada tras añadir o quitar un bot, sin esperar al aviso de Realtime. */
  onRoomChange?: (room: DigitalRoom) => void
  /** Partida en un solo dispositivo: el motor local en lugar de la sala de Supabase. */
  source?: GameSource<GameAction, GameSnapshot>
  /** Título en lugar de «Sala CÓDIGO» (modo de un solo dispositivo). */
  tableLabel?: string
  /** Combinaciones de reglas guardadas del anfitrión; `null` sin la sesión iniciada. */
  variantPresets?: VariantPresets | null
  onVariantPresetsChange?: (presets: VariantPresets) => void
  /** En un solo dispositivo: otra partida igual (mismas personas, bots y reglas). En las salas la lanza el anfitrión. */
  onRematch?: () => void
  /** Con la sesión iniciada hay más reacciones rápidas. */
  signedIn?: boolean
}

/** Robo que acaba de hacer un jugador: de dónde y, si era del descarte, qué carta (que todos veían). */
type DrawEvent = { playerId: string; source: 'deck' | 'discard'; card: ChinchonCard | null }

/**
 * Compara la mesa con la anterior para saber si alguien acaba de robar. Del descarte, si ha cambiado la carta
 * visible sin que baje el mazo; si no, del mazo.
 */
function detectDraw(previous: DigitalPublicView | null, next: DigitalPublicView): DrawEvent | null {
  if (!previous || previous.phase !== 'playing' || next.phase !== 'playing' || !next.hasDrawn) return null
  if (previous.hasDrawn && previous.activePlayerId === next.activePlayerId) return null
  const fromDiscard = previous.discardTop !== null && next.discardTop?.id !== previous.discardTop.id && next.deckCount === previous.deckCount
  return { playerId: next.activePlayerId, source: fromDiscard ? 'discard' : 'deck', card: fromDiscard ? previous.discardTop : null }
}

const DRAW_NOTICE_MS = 2600

/** Carta que vuela del mazo (boca abajo) o del descarte (boca arriba) al asiento de quien la ha cogido. */
function FlyingCard({ draw }: { draw: DrawEvent & { key: number } }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const element = ref.current
    const from = document.querySelector(`[data-flip-anchor="${draw.source}"]`)
    const to = document.querySelector(`[data-flip-anchor="seat-${draw.playerId}"]`)
    if (!element || !from || !to) return
    const start = from.getBoundingClientRect()
    const end = to.getBoundingClientRect()
    Object.assign(element.style, { left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px` })
    const dx = end.left + end.width / 2 - (start.left + start.width / 2)
    const dy = end.top + end.height / 2 - (start.top + start.height / 2)
    element.animate([
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(.85) rotate(${dx > 0 ? 8 : -8}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(.45) rotate(0deg)`, opacity: 1, offset: 0.85 },
      { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0 },
    ], { duration: 1100, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
  }, [draw.key])
  return (
    <span ref={ref} className="dc-flying-card" aria-hidden="true">
      {draw.card ? <SpanishCardFace card={draw.card} /> : <CardBack />}
    </span>
  )
}

/** Pausa antes de cada jugada de un bot, para que la mesa muestre cada paso. */
const BOT_DELAY_MS = 900

/**
 * Indica si algún bot tiene que actuar según la vista común: jugar su turno, ligar o reengancharse.
 * `autoPlayIds`: ausentes por los que juega el bot a petición del anfitrión.
 */
function botPending(view: DigitalPublicView, autoPlayIds: string[]): boolean {
  const isBot = (id: string) => view.seats.some((seat) => seat.id === id && seat.bot) || autoPlayIds.includes(id)
  if (view.phase === 'playing') return isBot(view.activePlayerId)
  if (view.phase === 'laying-off' && view.closing) {
    const closing = view.closing
    return view.turnOrder.some((id) => isBot(id) && id !== closing.closerId && !closing.ready.includes(id))
  }
  if (view.phase === 'round-ended') return view.seats.some((seat) => seat.bot && canRejoin(view.scoreboard, seat.id))
  return false
}

export function DigitalChinchonRoom({ room, memberId, language, onLeave, onGoHome, onRoomChange, source: localSource, tableLabel, variantPresets = null, onVariantPresetsChange, onRematch, signedIn = false }: Props) {
  const source = useMemo(() => localSource ?? supabaseChinchonSource(room.id), [localSource, room.id])
  const t = copy[language]
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null)
  // De quién es la mano que se ve ahora. En un solo dispositivo cambia al pasar el móvil, y llega después que el nombre.
  const [shownFor, setShownFor] = useState(memberId ?? '')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [jokerPins, setJokerPins] = useState<JokerPins>({})
  /** Combinaciones que el jugador ha fijado a mano (ids de carta), por ejemplo 5-6-7 en lugar del trío de sietes. */
  const [fixedMelds, setFixedMelds] = useState<string[][]>([])
  /** Extremo de la escalera que ocupa cada comodín cuando puede ir por los dos (3-4 → 2 o 5). */
  const [jokerEnds, setJokerEnds] = useState<Record<string, JokerEnd>>({})
  /** Palo que representa cada comodín en un grupo con dos palos libres (4-4 → 4 de espadas o de bastos). */
  const [jokerSuits, setJokerSuits] = useState<Record<string, SpanishSuit>>({})
  const [dropTarget, setDropTarget] = useState<{ id: string; valid: boolean } | null>(null)
  const [, setDragTick] = useState(0)
  const drag = useRef<{ cardId: string; pointerId: number; x: number; y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const tableRef = useRef<HTMLDivElement>(null)
  // La mano de otra persona aparece tal cual cuando llega, no al cambiar el nombre (aún se veía la anterior).
  const rememberPosition = useCardMotion(tableRef, shownFor)
  // Quién jugaba en el render anterior: si cambia el turno, la carta nueva del descarte sale de su asiento.
  const lastActive = useRef<string | null>(null)

  const reload = useCallback(async () => {
    if (!memberId) return
    const next = await source.load(memberId)
    if (!next) return
    setSnapshot((current) => current && current.version > next.version ? current : next)
    setShownFor(memberId)
  }, [source, memberId])

  useEffect(() => {
    void reload()
    const unsubscribe = source.subscribe(() => { void reload() })
    // Respaldo por si se pierde algún aviso de Realtime.
    const interval = window.setInterval(() => { void reload() }, GAME_REFRESH_MS)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
  }, [reload, room.id, room.status])

  // Quien entra con la partida empezada pide a la Edge Function que lo siente entre rondas.
  const lateJoinRequested = useRef(false)
  const seatedInGame = snapshot?.view.seats.some((seat) => seat.id === memberId) ?? true
  useEffect(() => {
    if (seatedInGame || lateJoinRequested.current || snapshot?.view.phase !== 'round-ended') return
    lateJoinRequested.current = true
    void source.send({ type: 'join-game' }).then(() => reload())
  }, [seatedInGame, snapshot?.view.phase, room.id, reload])

  // Presencia: con un jugador ausente la partida está en pausa hasta que vuelva o el anfitrión actúe.
  const inRound = snapshot?.view.phase === 'playing' || snapshot?.view.phase === 'laying-off'
  const absent = inRound ? absentPlayers(room.members, snapshot.view.seats.map((seat) => seat.id), memberId) : []
  const autoPlayed = room.members.filter((member) => member.autoPlay && !member.expelled && snapshot?.view.seats.some((seat) => seat.id === member.id))
  const autoPlayIds = autoPlayed.map((member) => member.id)

  // Cuando le toca a un bot, cualquier jugador de la sala pide al servidor que juegue. Si dos lo piden a la vez,
  // el servidor solo acepta una jugada.
  const pendingBot = snapshot && absent.length === 0 ? botPending(snapshot.view, autoPlayIds) : false
  // Si la jugada del bot falla (por ejemplo, sin conexión), la mesa no cambia: se vuelve a pedir al rato.
  const [botRetry, setBotRetry] = useState(0)
  useEffect(() => {
    if (!pendingBot || botRetry >= 10) return
    const timer = window.setTimeout(() => {
      void source.send({ type: 'bot-step' }).then((result) => {
        setBotRetry((current) => result.ok ? 0 : current + 1)
        return reload()
      })
    }, BOT_DELAY_MS * (botRetry > 0 ? 2 : 1) + Math.random() * 300)
    return () => window.clearTimeout(timer)
  }, [pendingBot, snapshot?.version, botRetry, room.id, reload])

  const changeBots = async (change: () => ReturnType<typeof addBotInSupabase>) => {
    setPending(true)
    const result = await change()
    if (result.ok) {
      setError(null)
      onRoomChange?.(result.room)
    } else {
      setError(t.errors[result.error] ?? t.errors.default)
    }
    setPending(false)
  }

  const run = async (action: GameAction) => {
    setPending(true)
    const result = await source.send(action)
    if (result.ok) {
      setError(null)
      setSelectedCardId(null)
    } else {
      setError(t.errors[result.error] ?? t.errors.default)
    }
    await reload()
    setPending(false)
  }

  const view = snapshot?.view ?? null
  // Efectos de juego: pantalla encendida, aviso de turno (en las salas) y sonidos de la mesa.
  useKeepAwake(view !== null && view.phase !== 'finished')
  const myTurnKey = !localSource && view?.phase === 'playing' && view.activePlayerId === memberId
    ? `${view.scoreboard.round}-${view.discardTop?.id ?? ''}-${view.turnOrder.length}`
    : null
  useTurnAlert(myTurnKey, language, turnNotice(language, tableLabel ?? `Chinchón · ${room.code}`))
  useSoundOnChange(view ? `${view.scoreboard.round}-${view.phase === 'playing'}` : null, view?.phase === 'playing' ? 'deal' : null)
  useSoundOnChange(view?.discardTop?.id ?? null, 'discard')
  useSoundOnChange(view?.phase === 'finished' ? 'finished' : null, 'win')
  // Temporizador de turno: al agotarse, se pide al servidor que juegue la máquina ese turno.
  const turnLeft = useTurnCountdown(
    view?.phase === 'playing' ? view.turnStartedAt : null,
    view?.variants.turnTimer ?? 0,
    () => { void source.send({ type: 'bot-step' }).then(() => reload()) },
  )
  const p = presenceCopy[language]
  const setAutoPlay = (targetId: string, on: boolean) => void changeBots(() => setMemberAutoPlayInSupabase(room.id, targetId, on))

  // Robo de otro jugador o propio en este render: la carta vuela desde donde se cogió y un aviso lo cuenta.
  const previousView = useRef<DigitalPublicView | null>(null)
  const draw = view ? detectDraw(previousView.current, view) : null
  useEffect(() => { previousView.current = view })
  const [lastDraw, setLastDraw] = useState<(DrawEvent & { key: number }) | null>(null)
  useEffect(() => {
    if (!draw) return
    setLastDraw({ ...draw, key: Date.now() })
    playSound('draw')
  }, [snapshot?.version])
  // El aviso se borra a su tiempo aunque llegue otra jugada antes: si el temporizador dependiera de la versión, una
  // jugada rápida lo cancelaba y el aviso y la carta voladora se quedaban montados y se repetían.
  useEffect(() => {
    if (!lastDraw) return
    const timer = window.setTimeout(() => setLastDraw(null), DRAW_NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [lastDraw?.key])
  const round = view?.scoreboard.round ?? 0
  // Los comodines colocados a mano solo valen para la ronda en curso.
  useEffect(() => {
    setJokerPins({})
    setJokerEnds({})
    setJokerSuits({})
    setFixedMelds([])
  }, [round])
  const activeNow = view?.phase === 'playing' ? view.activePlayerId : null
  useEffect(() => { lastActive.current = activeNow })
  const names = useMemo(() => Object.fromEntries(room.members.map((member) => [member.id, member.name])), [room.members])
  const membersById = useMemo(() => Object.fromEntries(room.members.map((member) => [member.id, member])), [room.members])
  const nameOf = (id: string) => names[id] ?? view?.seats.find((seat) => seat.id === id)?.name ?? '?'
  const isHost = memberId !== null && memberId === room.hostMemberId
  // Reglas que elige el anfitrión en la sala de espera; los demás las ven en directo.
  const { variants, setVariants, roomVariants } = useRoomVariants('chinchon', room, isHost, Boolean(localSource), variantPresets, onRoomChange)

  const lobby = (
    <>
      <h1>{t.room(room.code)}</h1>
      <p>{t.shareCode}</p>
      <ShareRoomLink code={room.code} language={language} />
      <HowToPlay game="chinchon" language={language} />
      {isHost ? (
        <VariantsPanel game="chinchon" language={language} value={variants} onChange={setVariants} presets={variantPresets} onPresetsChange={onVariantPresetsChange} />
      ) : (
        <>
          <VariantsSummary game="chinchon" variants={roomVariants} language={language} />
          <HostChoosesRules language={language} />
        </>
      )}
      <div className="room-members" aria-label={t.players}>
        {room.members.map((member) => (
          <article className="room-member" key={member.id}>
            <span className={`connection-dot ${member.connection}`} aria-hidden="true" />
            <span className="sr-only">{presenceStatusLabel(member.connection, language)}</span>
            <strong className="member-name"><PlayerAvatar name={member.name} avatar={member.avatar} color={member.color} photoUrl={member.avatarUrl} />{member.name}{member.id === memberId ? ` (${t.you})` : ''}</strong>
            {member.isHost && <span className="host-badge">{t.host}</span>}
            {member.isBot && <span className="host-badge is-bot">{t.bot}</span>}
            {member.isBot && isHost && (
              <button className="text-button" type="button" disabled={pending} onClick={() => void changeBots(() => removeBotInSupabase(room.id, member.id))}>
                {t.removeBot(member.name)}
              </button>
            )}
            {!member.isBot && !member.isHost && isHost && (
              <ConfirmButton
                label={p.expel(member.name)}
                question={p.expelBeforeStartConfirm(member.name)}
                confirmLabel={p.confirmExpel}
                cancelLabel={p.cancel}
                disabled={pending}
                onConfirm={() => void changeBots(() => expelMemberInSupabase(room.id, member.id))}
              />
            )}
          </article>
        ))}
      </div>
      {isHost && room.members.length < DIGITAL_MAX_PLAYERS && (
        <div className="room-bots">
          <button className="button secondary" type="button" disabled={pending} aria-busy={pending} onClick={() => void changeBots(() => addBotInSupabase(room.id))}>
            <span aria-hidden="true">+</span> {pending ? t.addingBot : t.addBot}
          </button>
          <p className="dc-hint">{t.botHint}</p>
        </div>
      )}
      {isHost ? (
        <>
          {room.members.length < 2 && <p className="dc-hint">{t.needPlayers}</p>}
          <button className="button primary" type="button" onClick={() => void run({ type: 'start-game', variants })} disabled={pending || room.members.length < 2}>
            {t.startGame}
          </button>
        </>
      ) : (
        <p className="room-status" role="status">{t.waitingHost}</p>
      )}
    </>
  )

  if (!view) {
    return (
      <div className="digital-room-panel" ref={tableRef}>
        <p className="eyebrow">{tableLabel ? `Chinchón · ${tableLabel}` : '02 · Chinchón'}</p>
        {room.status === 'waiting' ? lobby : <p role="status">{t.loading}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button secondary dc-leave" type="button" onClick={onLeave}>{localSource ? t.leaveLocal : t.leave}</button>
      </div>
    )
  }

  const me = memberId ?? ''
  const hand = snapshot?.hand ?? []
  const myLayOffs = view.closing?.layOffs.filter((item) => item.playerId === me) ?? []
  const laidIds = new Set(myLayOffs.map((item) => item.card.id))
  const availableHand = hand.filter((card) => !laidIds.has(card.id))
  // La mano solo agrupa lo que ha atado el jugador: nada se junta solo para dejar menos puntos.
  const arrangement = manualArrangement(availableHand, fixedMelds)
  const meldIds = (meld: ChinchonCard[]) => meld.map((card) => card.id).sort().join()
  const fixedKeys = new Set(fixedMelds.map((ids) => [...ids].sort().join()))
  const selectedCard = availableHand.find((card) => card.id === selectedCardId) ?? null
  const isMyTurn = view.phase === 'playing' && view.activePlayerId === me
  const canDraw = isMyTurn && !view.hasDrawn && !pending
  const canPlayCard = isMyTurn && view.hasDrawn && !pending
  const selectedClosing = canPlayCard && selectedCard !== null
    ? preferredClosingArrangement(availableHand.filter((card) => card.id !== selectedCard.id), fixedMelds, jokerPins, view.variants)
    : null
  // En la primera vuelta de la ronda nadie puede cerrar.
  const canCloseSelected = selectedClosing !== null && !view.firstLap
  // Si un comodín puede ir por cualquiera de los dos extremos de una escalera, se cierra con el que eligió en su mano.
  const closingJokerMeld = selectedClosing?.melds.find((meld) => jokerEndOptions(meld).length === 2) ?? null
  const closingJoker = closingJokerMeld?.find(isJoker) ?? null
  const closingEnd: JokerEnd | undefined = closingJoker ? jokerEnds[closingJoker.id] ?? 'low' : undefined
  const closingJokerRank = closingJokerMeld && closingEnd ? jokerRankForEnd(closingJokerMeld, closingEnd) : null
  const closingGroup = selectedClosing?.melds.find((meld) => jokerSuitOptions(meld).length > 1) ?? null
  const closingGroupJoker = closingGroup?.find(isJoker) ?? null
  const closingSuit = closingGroup && closingGroupJoker
    ? jokerSuitOptions(closingGroup).find((suit) => suit === jokerSuits[closingGroupJoker.id]) ?? jokerSuitOptions(closingGroup)[0]
    : undefined
  const closingGroupRank = closingGroup?.find((card) => !isJoker(card))?.rank ?? null
  const closeLabel = closingJokerRank
    ? t.closeJokerAs(rankLabel({ id: '', suit: 'oros', rank: closingJokerRank }))
    : closingSuit && closingGroupRank ? t.closeJokerAs(cardName({ id: '', suit: closingSuit, rank: closingGroupRank }, language)) : t.close
  const iAmCloser = view.closing?.closerId === me
  const iAmReady = view.closing?.ready.includes(me) ?? false
  const layingOff = view.phase === 'laying-off' && !iAmCloser && view.turnOrder.includes(me) && !iAmReady
  const iAmOut = isPlayerEliminated(view.scoreboard, me)
  const lastRound = view.scoreboard.rounds[view.scoreboard.rounds.length - 1]

  const toggleCard = (cardId: string) => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    setSelectedCardId((current) => current === cardId ? null : cardId)
  }

  // Con qué cartas va atada cada carta: como el comodín, se elige desde un menú o arrastrándola encima de otra.
  /** Fija una combinación; las fijadas que compartían alguna carta con ella se sueltan. */
  const tieMeld = (meld: ChinchonCard[]) => {
    const ids = meld.map((card) => card.id)
    setFixedMelds((current) => [...current.filter((fixed) => !fixed.some((id) => ids.includes(id))), ids])
  }
  /** Suelta la carta: deshace la combinación atada en la que estaba. */
  const untieCard = (cardId: string) => setFixedMelds((current) => current.filter((fixed) => !fixed.includes(cardId)))
  /** Mejor combinación que junta dos cartas (también el comodín con una): la que menos puntos sueltos deja. */
  const bestTie = (cardId: string, targetId: string): ChinchonCard[] | null => {
    const options = meldsWithCard(availableHand, cardId).filter((meld) => meld.some((card) => card.id === targetId))
    let best: { meld: ChinchonCard[]; points: number } | null = null
    for (const meld of options) {
      const ids = meld.map((card) => card.id)
      const fixed = [...fixedMelds.filter((other) => !other.some((id) => ids.includes(id))), ids]
      const points = manualArrangement(availableHand, fixed).points
      if (!best || points < best.points) best = { meld, points }
    }
    return best?.meld ?? null
  }
  const discarder = activeNow !== null && lastActive.current !== null && lastActive.current !== activeNow ? lastActive.current : null

  const selectedRegular = selectedCard && !isJoker(selectedCard) ? selectedCard : null
  /** Texto de una combinación tal como se ve: con dos comodines, dos combinaciones distintas pueden verse igual («Comodín»). */
  const tieLabel = (meld: ChinchonCard[]) => selectedRegular ? meld.filter((card) => card.id !== selectedRegular.id).map((card) => cardName(card, language)).join(' · ') : ''
  // Se deduplican las sugerencias que se ven igual (mismo texto), para no repetir "7 de espadas · Comodín" dos veces.
  const tieOptions = selectedRegular ? (() => {
    const seen = new Set<string>()
    return meldsWithCard(availableHand, selectedRegular.id).filter((meld) => {
      const label = tieLabel(meld)
      if (seen.has(label)) return false
      seen.add(label)
      return true
    }).slice(0, 8)
  })() : []
  const selectedTieMeld = selectedRegular ? arrangement.melds.find((meld) => meld.some((card) => card.id === selectedRegular.id)) ?? null : null
  const selectedTieLabel = selectedTieMeld ? tieLabel(selectedTieMeld) : ''
  const selectedIsFixed = selectedRegular ? fixedMelds.some((ids) => ids.includes(selectedRegular.id)) : false

  // Opciones para colocar el comodín seleccionado: una por cada combinación distinta que puede formar.
  const selectedJoker = selectedCard && isJoker(selectedCard) ? selectedCard : null
  const meldKey = (meld: ChinchonCard[] | null) => meld ? meld.map((card) => card.id).sort().join() : ''
  // Combinaciones que puede formar el comodín con las cartas de la mano; el jugador elige una.
  const jokerTargets = selectedJoker ? meldsWithCard(availableHand, selectedJoker.id).slice(0, 8) : []
  const selectedJokerMeld = selectedJoker
    ? arrangement.melds.find((meld) => meld.some((card) => card.id === selectedJoker.id)) ?? null
    : null
  const currentJokerMeld = meldKey(selectedJokerMeld)
  const jokerEndChoices = selectedJoker && selectedJokerMeld && jokerEndOptions(selectedJokerMeld).length === 2
    ? (['low', 'high'] as const).map((end) => ({ end, rank: jokerRankForEnd(selectedJokerMeld, end) }))
    : []
  const currentEnd = selectedJoker ? jokerEnds[selectedJoker.id] ?? 'low' : 'low'
  const setJokerEnd = (jokerId: string, end: JokerEnd) => setJokerEnds((current) => ({ ...current, [jokerId]: end }))
  const groupRank = selectedJokerMeld?.find((card) => !isJoker(card))?.rank ?? 0
  const jokerSuitChoices = selectedJoker && selectedJokerMeld && jokerSuitOptions(selectedJokerMeld).length > 1 ? jokerSuitOptions(selectedJokerMeld) : []
  const currentSuit = selectedJoker
    ? jokerSuitChoices.find((suit) => suit === jokerSuits[selectedJoker.id]) ?? jokerSuitChoices[0]
    : undefined
  const setJokerSuit = (jokerId: string, suit: SpanishSuit) => setJokerSuits((current) => ({ ...current, [jokerId]: suit }))
  /** Ata el comodín a una combinación concreta y recuerda con qué carta va, para cerrar con ella. */
  const placeJoker = (jokerId: string, meld: ChinchonCard[] | null) => {
    if (meld) tieMeld(meld)
    else untieCard(jokerId)
    setJokerPins((current) => {
      const next = { ...current }
      const anchor = meld?.find((card) => !isJoker(card))
      if (anchor) next[jokerId] = anchor.id
      else delete next[jokerId]
      return next
    })
  }

  /**
   * Carta de la mano bajo el puntero, sin contar la que se arrastra, y en qué mitad cae. Se admite un pequeño margen
   * alrededor de cada carta para que soltar entre dos, o en el borde, no se pierda: gana la más cercana.
   */
  const cardAt = (x: number, y: number, draggedId: string): { id: string; end: JokerEnd } | null => {
    const cards = tableRef.current?.querySelectorAll<HTMLElement>('.dc-hand [data-card-id]') ?? []
    let best: { id: string; end: JokerEnd; distance: number } | null = null
    for (const element of cards) {
      if (element.dataset.cardId === draggedId) continue
      const rect = element.getBoundingClientRect()
      if (x < rect.left - DROP_MARGIN || x > rect.right + DROP_MARGIN || y < rect.top - DROP_MARGIN || y > rect.bottom + DROP_MARGIN) continue
      const distance = Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2))
      if (!best || distance < best.distance) {
        best = { id: element.dataset.cardId ?? '', end: x < rect.left + rect.width / 2 ? 'low' : 'high', distance }
      }
    }
    return best && { id: best.id, end: best.end }
  }
  const endDrag = (event: ReactPointerEvent<HTMLButtonElement>, drop: boolean) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    drag.current = null
    setDropTarget(null)
    if (!current.moved) return
    suppressClick.current = true
    const element = event.currentTarget
    rememberPosition(current.cardId, element)
    element.style.transform = ''
    element.classList.remove('is-dragging')
    setDragTick((tick) => tick + 1)
    const target = drop ? cardAt(event.clientX, event.clientY, current.cardId) : null
    if (!target) return
    const dragged = availableHand.find((card) => card.id === current.cardId)
    if (dragged && isJoker(dragged)) {
      const meld = canPinJoker(availableHand, current.cardId, target.id) ? bestTie(current.cardId, target.id) : null
      if (meld) {
        placeJoker(current.cardId, meld)
        setJokerEnd(current.cardId, target.end)
        setError(null)
      } else {
        setError(t.jokerCannot)
      }
      return
    }
    const meld = bestTie(current.cardId, target.id)
    if (meld) {
      tieMeld(meld)
      setError(null)
    } else {
      setError(t.tieCannot)
    }
  }
  /** Se puede soltar una carta encima de otra si con ella forma alguna combinación (el comodín, si puede ir con ella). */
  const canDropOn = (cardId: string, targetId: string) => {
    const dragged = availableHand.find((card) => card.id === cardId)
    if (dragged && isJoker(dragged)) return canPinJoker(availableHand, cardId, targetId)
    return meldsWithCard(availableHand, cardId).some((meld) => meld.some((card) => card.id === targetId))
  }
  const cardDrag = (cardId: string): DOMAttributes<HTMLButtonElement> => ({
    // No depende de `pending`: atar cartas solo cambia cómo se ven en la mano, y desactivarlas a medio gesto lo cortaba.
    onPointerDown: (event) => {
      if (event.button !== 0) return
      drag.current = { cardId, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: (event) => {
      const current = drag.current
      if (!current || current.pointerId !== event.pointerId) return
      const dx = event.clientX - current.x
      const dy = event.clientY - current.y
      if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      current.moved = true
      event.currentTarget.classList.add('is-dragging')
      event.currentTarget.style.transform = `translate(${dx}px, ${dy}px) rotate(-4deg)`
      const over = cardAt(event.clientX, event.clientY, cardId)
      setDropTarget(over ? { id: over.id, valid: canDropOn(cardId, over.id) } : null)
    },
    onPointerUp: (event) => endDrag(event, true),
    onPointerCancel: (event) => endDrag(event, false),
    // Si el navegador deja de seguir el dedo (un aviso, un cambio de pestaña), la carta vuelve a su sitio.
    onLostPointerCapture: (event) => endDrag(event, false),
  })

  const statusText = view.phase === 'playing'
    ? isMyTurn ? (view.hasDrawn ? t.yourTurnDiscard : t.yourTurnDraw) : t.turnOf(nameOf(view.activePlayerId))
    : view.phase === 'laying-off' && view.closing
      ? iAmCloser ? t.closerWaiting : iAmReady ? t.readyDone : t.closedBy(nameOf(view.closing.closerId))
      : null

  const handGroups = [
    ...arrangement.melds.map((meld) => ({ cards: meldDisplay(meld, jokerEnds, jokerSuits), loose: false, fixedKey: fixedKeys.has(meldIds(meld)) ? meldIds(meld) : null })),
    { cards: sortCards(arrangement.loose).map((card): MeldSlot => ({ card, as: null })), loose: true, fixedKey: null },
  ]

  const renderRevealed = (revealed: DigitalRevealedHand) => (
    <article className="dc-revealed" key={revealed.playerId}>
      <header>
        <strong>{nameOf(revealed.playerId)}</strong>
        <span className="dc-points">{t.roundPoints(revealed.points)}</span>
      </header>
      <div className="dc-revealed-cards">
        {revealed.arrangement.melds.map((meld, index) => (
          <div className="dc-meld" key={index}>{meldDisplay(meld).map(({ card, as }) => <CardFace key={card.id} card={card} as={as} language={language} />)}</div>
        ))}
        {revealed.laidOff.length > 0 && (
          <div className="dc-meld is-laid" aria-label={t.laidOff}>
            <span className="dc-group-label">{t.laidOff}</span>
            {revealed.laidOff.map((card) => <CardFace key={card.id} card={card} language={language} />)}
          </div>
        )}
        {revealed.arrangement.loose.length > 0 && (
          <div className="dc-meld is-loose" aria-label={t.loose}>
            <span className="dc-group-label">{t.loose}</span>
            {sortCards(revealed.arrangement.loose).map((card) => <CardFace key={card.id} card={card} language={language} />)}
          </div>
        )}
        {revealed.closingCard && (
          <div className="dc-meld is-closing" aria-label={t.closingCard}>
            <span className="dc-group-label">{t.closingCard}</span>
            <CardFace card={revealed.closingCard} language={language} />
          </div>
        )}
      </div>
    </article>
  )

  const betweenRounds = view.phase === 'round-ended' || view.phase === 'finished'
  const winners = getWinners(view.scoreboard)
  const required = requiredNextRoundReady({ seats: view.seats, hostId: view.hostId })
  const rejoinScore = getRejoinScore(view.scoreboard)

  const roundsTable = (
    <div className="summary-table-wrap">
      <table className="summary-table">
        <thead>
          <tr>
            <th scope="col">{t.roundColumn}</th>
            {view.seats.map((seat) => <th scope="col" key={seat.id}>{seat.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {view.scoreboard.rounds.map((record) => (
            <tr key={record.round}>
              <th scope="row">{record.round}</th>
              {view.seats.map((seat) => {
                const points = record.points[seat.id] ?? null
                const rejoin = record.rejoins.find((item) => item.playerId === seat.id)
                return (
                  <td key={seat.id}>
                    <span className="summary-points">{points === null ? '—' : points > 0 ? `+${points}` : points}</span>
                    <span className="summary-total">{record.totals[seat.id] ?? '—'}</span>
                    {rejoin && <span className="summary-rejoin">↺ {rejoin.score}</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  if (view.phase === 'finished') {
    const highlighted = winners.length > 0 ? winners : getLowestScorePlayers(view.scoreboard)
    const highlightedIds = new Set(highlighted.map((player) => player.id))
    const standings = [...view.seats].sort((first, second) => view.scoreboard.scores[first.id] - view.scoreboard.scores[second.id])
    return (
      <div className="digital-room-panel game-summary-panel dc-summary" ref={tableRef}>
        <p className="eyebrow">Chinchón · {tableLabel ?? t.room(room.code)} · {t.summaryRounds(view.scoreboard.rounds.length)}</p>
        <h1>{t.finished}</h1>
        {winners.length > 0 ? (
          <p className="summary-winner" role="status">
            <span aria-hidden="true">🏆</span> {t.winner(winners.map((player) => player.name))}
          </p>
        ) : (
          <p className="summary-lowest" role="status">{t.lowest(highlighted.map((player) => player.name))}</p>
        )}
        <ol className="summary-standings" aria-label={t.standings}>
          {standings.map((seat) => {
            const top = highlightedIds.has(seat.id)
            const className = top ? (winners.length > 0 ? 'is-winner' : 'is-lowest') : isPlayerEliminated(view.scoreboard, seat.id) ? 'is-eliminated' : undefined
            return (
              <li key={seat.id} className={className}>
                <strong>
                  {seat.name}{seat.id === me ? ` (${t.you})` : ''}
                  {top && winners.length > 0 && <span className="score-badge winner">{t.winnerBadge}</span>}
                  {top && winners.length === 0 && <span className="score-badge lowest">{t.lowestBadge}</span>}
                </strong>
                <span>{t.pointsShort(view.scoreboard.scores[seat.id])}</span>
                <span>{t.rejoinCount(view.scoreboard.rejoins[seat.id] ?? 0)}</span>
              </li>
            )
          })}
        </ol>
        <h2 className="summary-heading">{t.byRound}</h2>
        {roundsTable}
        {view.revealed && (
          <details className="dc-last-round">
            <summary>{t.lastRound}</summary>
            <div className="dc-results">{view.revealed.map(renderRevealed)}</div>
          </details>
        )}
        <div className="summary-actions">
          {onRematch
            ? <button className="button primary" type="button" onClick={onRematch}>{t.rematch}</button>
            : isHost && <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'rematch' })}>{t.rematch}</button>}
          {!onRematch && !isHost && <p className="dc-hint">{t.rematchWait}</p>}
          <ShareResultButton
            language={language}
            title={`Chinchón · ${tableLabel ?? t.room(room.code)}`}
            subtitle={winners.length > 0 ? t.winner(winners.map((player) => player.name)) : t.lowest(highlighted.map((player) => player.name))}
            rows={standings.map((seat) => ({ name: seat.name, value: t.pointsShort(view.scoreboard.scores[seat.id]), winner: winners.length > 0 && highlightedIds.has(seat.id) }))}
          />
          <button className="button secondary" type="button" onClick={onLeave}>{localSource ? t.newGameLocal : t.newRoom}</button>
          <button className="button secondary" type="button" onClick={onGoHome}>{t.backToHome}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="digital-room-panel dc-table" aria-busy={pending} ref={tableRef}>
      {view.startDraw && view.scoreboard.round === 1 && (
        <StartDrawReveal
          showKey={`${room.id}-${view.startDraw.map((item) => item.card.id).join('')}`}
          kind="starter"
          draw={view.startDraw}
          winnerId={startDrawWinner(view.startDraw)}
          nameOf={nameOf}
          renderCard={(card) => <SpanishCardFace card={card} />}
          language={language}
        />
      )}
      <div className="dc-heading">
        <div>
          <p className="eyebrow">Chinchón · {tableLabel ?? t.room(room.code)}</p>
          <h1>{t.round(view.scoreboard.round)}</h1>
          {view.variants && <VariantsSummary game="chinchon" variants={view.variants} language={language} />}
        </div>
        <ConfirmButton label={localSource ? t.leaveLocal : t.leave} question={p.leaveConfirm} confirmLabel={p.confirmLeave} cancelLabel={p.cancel} onConfirm={onLeave} className="button secondary" />
      </div>

      {!localSource && <RoomReactions roomId={room.id} memberId={memberId} language={language} signedIn={signedIn} nameOf={nameOf} />}
      <AbsencePanel
        language={language}
        absent={absent}
        autoPlayed={autoPlayed}
        isHost={isHost}
        pending={pending}
        onAutoPlay={setAutoPlay}
        onExpel={(targetId) => void run({ type: 'expel', playerId: targetId })}
      />

      {view.undo?.playerId === me && (
        <div className="dc-undo">
          <button className="button secondary" type="button" disabled={pending} onClick={() => void run({ type: 'undo' })}>
            <span aria-hidden="true">↶</span> {view.phase === 'round-ended' ? t.undoRoundEnd : t.undo(t.undoActions[view.undo.action] ?? '')}
          </button>
        </div>
      )}

      <ol className="dc-seats" aria-label={t.players}>
        {view.seats.map((seat) => {
          const out = isPlayerEliminated(view.scoreboard, seat.id)
          const active = view.phase === 'playing' && view.activePlayerId === seat.id
          return (
            <li
              key={seat.id}
              className={`dc-seat${active ? ' is-active' : ''}${out ? ' is-out' : ''}`}
              aria-current={active ? 'true' : undefined}
              data-flip-anchor={`seat-${seat.id}`}
              data-reaction-seat={seat.id}
            >
              <strong className="member-name"><PlayerAvatar name={seat.name} avatar={membersById[seat.id]?.avatar} color={membersById[seat.id]?.color} photoUrl={membersById[seat.id]?.avatarUrl} />{seat.name}{seat.id === me ? ` (${t.you})` : ''}</strong>
              <span className="dc-seat-total" key={view.scoreboard.scores[seat.id]}>{view.scoreboard.scores[seat.id]}</span>
              <span className="dc-seat-meta">
                {seat.id === view.hostId && <span className="host-badge">{t.host}</span>}
                {seat.bot && <span className="host-badge is-bot">{t.bot}</span>}
                {out && <span className="score-badge out">{t.out}</span>}
                {!betweenRounds && view.handCounts[seat.id] !== undefined && !out && <span>{t.cards(view.handCounts[seat.id])}</span>}
              </span>
            </li>
          )
        })}
      </ol>

      {lastDraw && lastDraw.playerId !== me && motionEnabled() && <FlyingCard key={`fly-${lastDraw.key}`} draw={lastDraw} />}
      {lastDraw && lastDraw.playerId !== me && (
        <p className={`dc-draw-notice is-${lastDraw.source}`} role="status" key={`notice-${lastDraw.key}`}>
          {lastDraw.card ? t.drewDiscard(nameOf(lastDraw.playerId), cardName(lastDraw.card, language)) : t.drewDeck(nameOf(lastDraw.playerId))}
        </p>
      )}

      {statusText && (
        <p className={`dc-status${isMyTurn || layingOff ? ' is-my-turn' : ''}`} role="status" key={statusText}>
          {(isMyTurn || layingOff) && <span className="dc-status-icon" aria-hidden="true">▶</span>}
          {statusText}
          <TurnCountdown left={turnLeft} language={language} />
        </p>
      )}

      {view.phase === 'playing' && (
        <section className="dc-piles">
          <button
            className={`dc-pile dc-deck${lastDraw?.source === 'deck' ? ' is-drawn-from' : ''}`}
            type="button"
            onClick={() => void run({ type: 'draw-deck' })}
            disabled={!canDraw}
            aria-label={`${t.drawDeck} (${t.deck(view.deckCount)})`}
            data-flip-anchor="deck"
          >
            <CardBack />
            <span className="dc-pile-count" aria-hidden="true">{t.deck(view.deckCount)}</span>
          </button>
          <span className={`dc-discard${lastDraw?.source === 'discard' ? ' is-drawn-from' : ''}`} data-flip-anchor="discard" key={lastDraw?.source === 'discard' ? lastDraw.key : 'discard'}>
          {view.discardTop ? (
            <CardFace
              card={view.discardTop}
              language={language}
              onClick={() => void run({ type: 'draw-discard' })}
              disabled={!canDraw}
              label={`${t.drawDiscard}: ${cardName(view.discardTop, language)}`}
              flipFrom={discarder ? `seat-${discarder}` : undefined}
            />
          ) : <span className="dc-pile is-empty">{t.emptyDiscard}</span>}
          </span>
        </section>
      )}

      {view.phase === 'laying-off' && view.closing && (
        <section className="dc-closer-melds" aria-label={t.closedBy(nameOf(view.closing.closerId))}>
          {view.closing.melds.map((meld, index) => {
            return (
              <div className="dc-meld-row" key={index}>
                <div className="dc-meld">
                  {orderedMeldCards(meld).map(({ card, as, asSuit }) => {
                    const mine = myLayOffs.some((item) => item.card.id === card.id)
                    const owner = view.closing?.layOffs.find((item) => item.card.id === card.id)?.playerId
                    return mine && layingOff
                      ? <CardFace key={card.id} card={card} as={as} asSuit={asSuit} language={language} onClick={() => void run({ type: 'take-back', cardId: card.id })} disabled={pending} label={t.takeBack(cardName(card, language))} selected />
                      : <CardFace key={card.id} card={card} as={as} asSuit={asSuit} language={language} flipFrom={owner ? `seat-${owner}` : undefined} />
                  })}
                </div>
                {layingOff && (() => {
                  // Un comodín en una escalera con los dos extremos libres: se elige dónde va.
                  const ends = selectedCard && isJoker(selectedCard) ? layOffJokerEnds(meld) : []
                  return ends.length === 2 ? ends.map(({ end, rank }) => (
                    <button
                      key={end}
                      className="button secondary"
                      type="button"
                      disabled={pending}
                      onClick={() => selectedCard && void run({ type: 'lay-off', cardId: selectedCard.id, meldIndex: index, jokerEnd: end })}
                    >{t.layOffAs(rankLabel({ id: '', suit: meld.kind === 'run' ? meld.suit : 'oros', rank }))}</button>
                  )) : (
                    <button
                      className="button secondary"
                      type="button"
                      disabled={!selectedCard || pending}
                      onClick={() => selectedCard && void run({ type: 'lay-off', cardId: selectedCard.id, meldIndex: index })}
                    >{t.layOffHere}</button>
                  )
                })()}
              </div>
            )
          })}
          <p className="dc-hint">
            {t.waitingFor(view.turnOrder.filter((id) => id !== view.closing?.closerId && !view.closing?.ready.includes(id)).map(nameOf))}
          </p>
        </section>
      )}

      {!betweenRounds && view.turnOrder.includes(me) && (
        <section className="dc-hand" aria-label={t.yourHand}>
          <div className="dc-hand-heading">
            <h2>{t.yourHand}</h2>
            <span>{t.looseLabel(arrangement.points)}</span>
          </div>
          {arrangement.melds.length === 0 && <p className="dc-hint">{t.groupHint}</p>}
          <div className="dc-hand-cards">
            {handGroups.filter((group) => group.cards.length > 0).map((group, index) => (
              <div className={`dc-meld${group.loose ? ' is-loose' : ''}${group.fixedKey ? ' is-fixed' : ''}`} key={index} title={group.fixedKey ? t.fixedMeld : undefined}>
                {group.cards.map(({ card, as, asSuit }) => {
                  const joker = isJoker(card)
                  const target = dropTarget?.id === card.id ? (dropTarget.valid ? ' is-drop-target' : ' is-drop-invalid') : ''
                  return (
                    <CardFace
                      key={card.id}
                      card={card}
                      as={as}
                      asSuit={asSuit}
                      language={language}
                      selected={card.id === selectedCardId}
                      onClick={() => toggleCard(card.id)}
                      // Cualquier carta se puede atar a otras en cualquier momento, aunque no sea tu turno o se esté
                      // enviando una jugada: no se desactiva para no cortar un arrastre a medias.
                      className={`is-draggable${target}`}
                      // La carta recién robada llega del mazo o del descarte, según de dónde la cogiste.
                      flipFrom={draw?.playerId === me && draw.source === 'discard' ? 'discard' : 'deck'}
                      dragHandlers={cardDrag(card.id)}
                    />
                  )
                })}
              </div>
            ))}
          </div>
          {/* Descartar/Cerrar (o Listo, al ligar) van antes del selector "Juntar con": así nunca quedan fuera de la pantalla al desplegarlo. */}
          {canPlayCard && (
            <div className="dc-actions">
              <button className="button primary" type="button" disabled={!selectedCard} onClick={() => selectedCard && void run({ type: 'discard', cardId: selectedCard.id })}>{t.discard}</button>
              <button
                className="button secondary"
                type="button"
                disabled={!canCloseSelected}
                onClick={() => selectedCard && void run({ type: 'close', cardId: selectedCard.id, jokerEnd: closingEnd, jokerPins, jokerSuit: closingSuit, melds: fixedMelds })}
              >{closeLabel}</button>
              <p className="dc-hint">{view.firstLap ? t.firstLapHint : t.closeHint}</p>
            </div>
          )}
          {layingOff && (
            <div className="dc-actions">
              <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'lay-off-ready' })}>{t.ready}</button>
            </div>
          )}
          {selectedRegular && (tieOptions.length > 0 || selectedIsFixed) && (
            <div className="dc-joker-place dc-tie-place" role="group" aria-label={t.tiePlace}>
              <span className="dc-joker-place-label">{t.tiePlace}</span>
              {tieOptions.map((meld) => {
                const key = meldIds(meld)
                return (
                  <button key={key} className="button secondary" type="button" aria-pressed={selectedIsFixed && tieLabel(meld) === selectedTieLabel} onClick={() => tieMeld(meld)}>
                    {tieLabel(meld)}
                  </button>
                )
              })}
              <button className="button secondary" type="button" aria-pressed={!selectedIsFixed} onClick={() => untieCard(selectedRegular.id)}>
                {t.tieAuto}
              </button>
              <p className="dc-hint">{t.tieHint}</p>
            </div>
          )}
          {selectedJoker && (
            <div className="dc-joker-place" role="group" aria-label={t.jokerPlace}>
              <span className="dc-joker-place-label">{t.jokerPlace}</span>
              {jokerTargets.map((meld) => (
                <button
                  key={meldKey(meld)}
                  className="button secondary"
                  type="button"
                  aria-pressed={meldKey(meld) === currentJokerMeld}
                  onClick={() => placeJoker(selectedJoker.id, meld)}
                >
                  {meld.filter((card) => !isJoker(card)).map((card) => cardName(card, language)).join(' · ')}
                </button>
              ))}
              <button className="button secondary" type="button" aria-pressed={!selectedJokerMeld} onClick={() => placeJoker(selectedJoker.id, null)}>
                {t.jokerAuto}
              </button>
              {jokerEndChoices.length > 0 && (
                <div className="dc-joker-ends" role="group" aria-label={t.jokerEnd}>
                  <span className="dc-joker-place-label">{t.jokerEnd}</span>
                  {jokerEndChoices.map(({ end, rank }) => (
                    <button
                      key={end}
                      className="button secondary"
                      type="button"
                      aria-pressed={currentEnd === end}
                      onClick={() => setJokerEnd(selectedJoker.id, end)}
                    >{rank ? RANK_NAMES[language][rank] ?? String(rank) : end}</button>
                  ))}
                </div>
              )}
              {jokerSuitChoices.length > 0 && (
                <div className="dc-joker-ends" role="group" aria-label={t.jokerEnd}>
                  <span className="dc-joker-place-label">{t.jokerEnd}</span>
                  {jokerSuitChoices.map((suit) => (
                    <button
                      key={suit}
                      className="button secondary"
                      type="button"
                      aria-pressed={currentSuit === suit}
                      onClick={() => setJokerSuit(selectedJoker.id, suit)}
                    >{cardName({ id: '', suit, rank: groupRank }, language)}</button>
                  ))}
                </div>
              )}
              <p className="dc-hint">{t.jokerHint}</p>
            </div>
          )}
        </section>
      )}

      {!betweenRounds && !view.turnOrder.includes(me) && iAmOut && <p className="dc-hint">{t.eliminatedWait}</p>}

      {betweenRounds && (
        <>
          {!seatedInGame && <p className="dc-status" role="status">{t.joining}</p>}
          {seatedInGame && view.phase === 'round-ended' && !view.turnOrder.includes(me) && !iAmOut && (
            <p className="dc-status" role="status">{t.lateJoinNote}</p>
          )}
          {view.revealed && lastRound && (
            <section className="dc-results" aria-label={t.roundResults(lastRound.round)}>
              <h2>{t.roundResults(lastRound.round)}</h2>
              {view.revealed.map(renderRevealed)}
            </section>
          )}
          <section aria-label={t.scoreboard}>
            <h2 className="summary-heading">{t.scoreboard}</h2>
            <div className="summary-table-wrap">
              <table className="summary-table">
                <thead>
                  <tr>
                    <th scope="col">{t.roundColumn}</th>
                    {view.seats.map((seat) => <th scope="col" key={seat.id}>{seat.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {view.scoreboard.rounds.map((record) => (
                    <tr key={record.round}>
                      <th scope="row">{record.round}</th>
                      {view.seats.map((seat) => {
                        const points = record.points[seat.id] ?? null
                        return (
                          <td key={seat.id}>
                            <span className="summary-points">{points === null ? '—' : points > 0 ? `+${points}` : points}</span>
                            <span className="summary-total">{record.totals[seat.id] ?? '—'}</span>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row">{t.rejoins}</th>
                    {view.seats.map((seat) => <td key={seat.id}>{view.scoreboard.rejoins[seat.id] ?? 0}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          {view.phase === 'round-ended' && (
            <div className="dc-actions">
              {canRejoin(view.scoreboard, me) && rejoinScore !== null && (
                <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'rejoin' })}>{t.rejoin(rejoinScore)}</button>
              )}
              {me === view.hostId ? (
                <button className="button primary" type="button" disabled={pending} onClick={() => void run({ type: 'start-next-round' })}>
                  {t.startNextRound(view.scoreboard.round + 1)}
                </button>
              ) : view.nextRoundReady.includes(me) ? (
                <p className="dc-hint">{t.waitingNextRound}</p>
              ) : (
                <button className="button secondary" type="button" disabled={pending} onClick={() => void run({ type: 'ready-next-round' })}>{t.readyNextRound}</button>
              )}
              <p className="dc-hint">{t.nextRoundReady(view.nextRoundReady.length, required)}</p>
            </div>
          )}
        </>
      )}

      {me === view.hostId && (
        <div className="dc-host-tools">
          <ConfirmButton
            className="button secondary"
            label={p.endGame}
            question={p.endGameConfirm}
            confirmLabel={p.confirmEnd}
            cancelLabel={p.cancel}
            disabled={pending}
            onConfirm={() => void run({ type: 'end-game' })}
          />
        </div>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}
