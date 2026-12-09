import type { MouseEvent } from 'react'
import { gamesByDeck, type AppSettings, type DeckGroup, type GameId, type GameMode } from '../domain/appSettings'
import type { Language } from './language'
import type { Route } from './routes'

type GameCopy = { icon: string; range: string; title: string; text: string }

export const gameCopy: Record<Language, { decks: Record<DeckGroup, { icon: string; title: string }>; games: Record<GameId, GameCopy>; select: string; addFavorite: (name: string) => string; removeFavorite: (name: string) => string }> = {
  es: {
    decks: { spanish: { icon: '♧', title: 'Baraja española' }, english: { icon: '♠', title: 'Baraja inglesa' }, any: { icon: '✚', title: 'Cualquier juego' } },
    games: {
      physical: { icon: '♧', range: '2–4 jugadores', title: 'Chinchón', text: 'Marcador físico para partidas de 2 a 4 jugadores (hasta 6 si queréis).' },
      'physical-brisca': { icon: '♧', range: '2–4 jugadores', title: 'Brisca', text: 'Marcador de manos con cartas reales: puntos de cada mano y quién gana la partida.' },
      'physical-escoba': { icon: '♧', range: '2–4 jugadores', title: 'Escoba', text: 'Marcador con cartas reales: puntos de cada mano hasta llegar al objetivo.' },
      'physical-tute': { icon: '♧', range: '2–4 jugadores', title: 'Tute', text: 'Marcador con cartas reales: puntos de cada mano, cantes y quién gana la partida.' },
      'physical-cinquillo': { icon: '♧', range: '3–6 jugadores', title: 'Cinquillo', text: 'Marcador con cartas reales: cartas que le quedan a cada uno hasta el objetivo.' },
      'physical-sieteymedio': { icon: '♧', range: '1–6 jugadores', title: 'Siete y medio', text: 'Marcador con cartas reales: quién gana a la banca en cada mano.' },
      'physical-blackjack': { icon: '♠', range: '1–6 jugadores', title: 'Blackjack', text: 'Marcador con cartas reales: resultados de cada mano contra la banca.' },
      'physical-ocho': { icon: '♠', range: '2–6 jugadores', title: 'Ocho loco', text: 'Marcador con cartas reales: puntos de las cartas que quedan en cada mano, hasta 100.' },
      'physical-hearts': { icon: '♥', range: '4 jugadores', title: 'Corazones', text: 'Marcador con cartas reales: puntos de cada mano hasta 100, con la luna.' },
      'physical-spades': { icon: '♠', range: '4 jugadores por parejas', title: 'Picas', text: 'Marcador con cartas reales: dos equipos, contratos, nil y bolsas hasta 250.' },
      'physical-gin': { icon: '♦', range: '2 jugadores', title: 'Gin Rummy', text: 'Marcador con cartas reales: lo que se anota cada mano hasta 100.' },
      'physical-klondike': { icon: '♣', range: '1 jugador', title: 'Solitario Klondike', text: 'Registro con baraja real: partidas ganadas y perdidas y tus rachas.' },
      'physical-mus': { icon: '♧', range: '2 o 4 jugadores', title: 'Mus', text: 'Contador de piedras y amarracos, con órdagos y vacas, para jugar con cartas reales.' },
      'physical-poker': { icon: '♠', range: '2–9 jugadores', title: 'Póker', text: 'Cartas reales y fichas virtuales: en un solo dispositivo o cada uno desde su móvil.' },
      'physical-counter': { icon: '✚', range: '2–12 jugadores', title: 'Contador de puntos', text: 'Para cualquier juego: rondas, totales, meta opcional y quién gana.' },
      digital: { icon: '◈', range: '2–4 jugadores', title: 'Chinchón', text: 'Partida privada por invitación, de 2 a 4 jugadores.' },
      'digital-brisca': { icon: '◈', range: '2–4 jugadores', title: 'Brisca', text: 'Sala privada: cada uno con sus cartas en su móvil, con bots; con 4, por parejas.' },
      'digital-escoba': { icon: '◈', range: '2–4 jugadores', title: 'Escoba', text: 'Sala privada: cada uno con sus cartas en su móvil, con bots; con 4, por parejas.' },
      'digital-tute': { icon: '◈', range: '2–4 jugadores', title: 'Tute', text: 'Sala privada: cada uno con sus cartas en su móvil, con bots; con 4, por parejas.' },
      'digital-cinquillo': { icon: '◈', range: '3–6 jugadores', title: 'Cinquillo', text: 'Sala privada: cada uno con sus cartas en su móvil, con bots.' },
      'digital-sieteymedio': { icon: '◈', range: '1–6 jugadores', title: 'Siete y medio', text: 'Sala privada contra la banca de la máquina: cada uno con sus cartas en su móvil, con bots.' },
      'digital-mus': { icon: '♧', range: '4 jugadores por parejas', title: 'Mus', text: 'Sala privada de cuatro por parejas: lances, envites y órdagos, con bots que completan la mesa.' },
      'digital-blackjack': { icon: '♠', range: '1–6 jugadores', title: 'Blackjack', text: 'Sala privada contra la banca: cada uno juega desde su móvil, con bots.' },
      'digital-ocho': { icon: '♠', range: '2–6 jugadores', title: 'Ocho loco', text: 'Sala privada: cada uno con sus cartas en su móvil, con bots.' },
      'digital-hearts': { icon: '♥', range: '4 jugadores', title: 'Corazones', text: 'Sala privada de cuatro: pase de cartas, bazas y bots que completan la mesa.' },
      'digital-spades': { icon: '♠', range: '4 jugadores por parejas', title: 'Picas', text: 'Sala privada de cuatro por parejas: pujas, picas de triunfo y bots que completan la mesa.' },
      'digital-gin': { icon: '♦', range: '2 jugadores', title: 'Gin Rummy', text: 'Sala privada de dos: combinaciones, cierre y gin, con un bot si hace falta.' },
      'digital-klondike': { icon: '♣', range: '1 jugador', title: 'Solitario Klondike', text: 'Sala de una persona: la partida se guarda en la sala si cierras o recargas.' },
      'digital-poker': { icon: '♠', range: '2–9 jugadores', title: 'Póker', text: "Texas Hold'em en una sala privada: cada uno ve sus cartas y apuesta desde su móvil." },
      'digital-ratscrew': { icon: '✋', range: '2–6 jugadores', title: 'Egyptian Ratscrew', text: 'Juego de reflejos en sala: pon carta por turnos y golpea el montón con dobles o sándwich.' },
      'chinchon-local': { icon: '♧', range: '2–4 jugadores', title: 'Chinchón', text: 'En un solo móvil: os lo pasáis en cada turno o jugáis contra bots.' },
      'brisca-local': { icon: '♧', range: '2–4 jugadores', title: 'Brisca', text: 'En un solo móvil, pasándolo o contra bots; con 4, por parejas.' },
      'escoba-local': { icon: '♧', range: '2–4 jugadores', title: 'Escoba', text: 'Sumar 15 en un solo móvil, pasándolo o contra bots; con 4, por parejas.' },
      'tute-local': { icon: '♧', range: '2–4 jugadores', title: 'Tute', text: 'Con cantes y arrastre en un solo móvil, pasándolo o contra bots; con 4, por parejas.' },
      'cinquillo-local': { icon: '♧', range: '3–6 jugadores', title: 'Cinquillo', text: 'En un solo móvil, pasándolo o contra bots.' },
      'sieteymedio-local': { icon: '♧', range: '1–6 jugadores', title: 'Siete y medio', text: 'Contra la banca de la máquina en un solo móvil, pasándolo o con bots.' },
      'mus-local': { icon: '♧', range: '4 jugadores por parejas', title: 'Mus', text: 'Cuatro en un solo móvil, por parejas: pasándolo o contra bots.' },
      'blackjack-local': { icon: '♠', range: '1–6 jugadores', title: 'Blackjack', text: 'Contra la banca en un solo móvil, pasándolo o con bots.' },
      'ocho-local': { icon: '♠', range: '2–6 jugadores', title: 'Ocho loco', text: 'En un solo móvil: pasándolo o contra bots.' },
      'hearts-local': { icon: '♥', range: '4 jugadores', title: 'Corazones', text: 'Cuatro en un solo móvil: pasándolo o contra bots.' },
      'spades-local': { icon: '♠', range: '4 jugadores por parejas', title: 'Picas', text: 'Cuatro en un solo móvil, por parejas: pasándolo o contra bots.' },
      'gin-local': { icon: '♦', range: '2 jugadores', title: 'Gin Rummy', text: 'Dos en un solo móvil: pasándolo o contra un bot.' },
      'klondike-local': { icon: '♣', range: '1 jugador', title: 'Solitario Klondike', text: 'Un solo móvil: robo de 1 o 3 cartas, deshacer y pista.' },
      'poker-local': { icon: '♠', range: '2–9 jugadores', title: 'Póker', text: "Texas Hold'em con reparto automático en un solo móvil, pasándolo o contra bots." },
      'ratscrew-local': { icon: '✋', range: '2–6 jugadores', title: 'Egyptian Ratscrew', text: 'Una o dos personas en la misma pantalla, con bots.' },
    },
    select: 'Seleccionar',
    addFavorite: (name: string) => `Añadir ${name} a tus juegos del inicio`,
    removeFavorite: (name: string) => `Quitar ${name} de tus juegos del inicio`,
  },
  en: {
    decks: { spanish: { icon: '♧', title: 'Spanish deck' }, english: { icon: '♠', title: 'English deck' }, any: { icon: '✚', title: 'Any game' } },
    games: {
      physical: { icon: '♧', range: '2–4 players', title: 'Chinchón', text: 'Physical scorekeeper for 2 to 4 players (up to 6 if you like).' },
      'physical-brisca': { icon: '♧', range: '2–4 players', title: 'Brisca', text: 'Hand scorekeeper with real cards: points of each hand and who wins the match.' },
      'physical-escoba': { icon: '♧', range: '2–4 players', title: 'Escoba', text: 'Scorekeeper with real cards: points of each hand until someone reaches the target.' },
      'physical-tute': { icon: '♧', range: '2–4 players', title: 'Tute', text: 'Scorekeeper with real cards: points of each hand, declarations and who wins the match.' },
      'physical-cinquillo': { icon: '♧', range: '3–6 players', title: 'Cinquillo', text: 'Scorekeeper with real cards: cards each player has left until the target.' },
      'physical-sieteymedio': { icon: '♧', range: '1–6 players', title: 'Seven and a half', text: 'Scorekeeper with real cards: who beats the bank each hand.' },
      'physical-blackjack': { icon: '♠', range: '1–6 players', title: 'Blackjack', text: 'Scorekeeper with real cards: each hand against the dealer.' },
      'physical-ocho': { icon: '♠', range: '2–6 players', title: 'Crazy Eights', text: 'Scorekeeper with real cards: points of the cards left each hand, up to 100.' },
      'physical-hearts': { icon: '♥', range: '4 players', title: 'Hearts', text: 'Scorekeeper with real cards: points of each hand up to 100, with shooting the moon.' },
      'physical-spades': { icon: '♠', range: '4 players in pairs', title: 'Spades', text: 'Scorekeeper with real cards: two teams, contracts, nil and bags up to 250.' },
      'physical-gin': { icon: '♦', range: '2 players', title: 'Gin Rummy', text: 'Scorekeeper with real cards: what each hand scores up to 100.' },
      'physical-klondike': { icon: '♣', range: '1 player', title: 'Klondike Solitaire', text: 'Log with a real deck: games won and lost and your streaks.' },
      'physical-mus': { icon: '♧', range: '2 or 4 players', title: 'Mus', text: 'Stone and amarraco counter, with órdagos and games, for playing with real cards.' },
      'physical-poker': { icon: '♠', range: '2–9 players', title: 'Poker', text: 'Real cards and virtual chips: on one device or each from their own phone.' },
      'physical-counter': { icon: '✚', range: '2–12 players', title: 'Score counter', text: 'For any game: rounds, totals, an optional goal and who wins.' },
      digital: { icon: '◈', range: '2–4 players', title: 'Chinchón', text: 'Private invite-only game for 2 to 4 players.' },
      'digital-brisca': { icon: '◈', range: '2–4 players', title: 'Brisca', text: 'Private room: everyone with their cards on their phone, with bots; with 4, in pairs.' },
      'digital-escoba': { icon: '◈', range: '2–4 players', title: 'Escoba', text: 'Private room: everyone with their cards on their phone, with bots; with 4, in pairs.' },
      'digital-tute': { icon: '◈', range: '2–4 players', title: 'Tute', text: 'Private room: everyone with their cards on their phone, with bots; with 4, in pairs.' },
      'digital-cinquillo': { icon: '◈', range: '3–6 players', title: 'Cinquillo', text: 'Private room: everyone with their cards on their phone, with bots.' },
      'digital-sieteymedio': { icon: '◈', range: '1–6 players', title: 'Seven and a half', text: 'Private room against the machine’s bank: everyone with their cards on their phone, with bots.' },
      'digital-mus': { icon: '♧', range: '4 players in pairs', title: 'Mus', text: 'Private room for four in pairs: rounds, bets and órdagos, with bots that fill the table.' },
      'digital-blackjack': { icon: '♠', range: '1–6 players', title: 'Blackjack', text: 'Private room against the dealer: everyone plays from their phone, with bots.' },
      'digital-ocho': { icon: '♠', range: '2–6 players', title: 'Crazy Eights', text: 'Private room: everyone with their cards on their phone, with bots.' },
      'digital-hearts': { icon: '♥', range: '4 players', title: 'Hearts', text: 'Private room for four: card passing, tricks and bots that fill the table.' },
      'digital-spades': { icon: '♠', range: '4 players in pairs', title: 'Spades', text: 'Private room for four in pairs: bids, spades as trump and bots that fill the table.' },
      'digital-gin': { icon: '♦', range: '2 players', title: 'Gin Rummy', text: 'Private room for two: melds, knocking and gin, with a bot if needed.' },
      'digital-klondike': { icon: '♣', range: '1 player', title: 'Klondike Solitaire', text: 'One-person room: the game is kept in the room if you close or reload.' },
      'digital-poker': { icon: '♠', range: '2–9 players', title: 'Poker', text: "Texas Hold'em in a private room: everyone sees their cards and bets from their phone." },
      'digital-ratscrew': { icon: '✋', range: '2–6 players', title: 'Egyptian Ratscrew', text: 'Reflex game in a room: take turns playing cards and slap the pile on doubles or sandwiches.' },
      'chinchon-local': { icon: '♧', range: '2–4 players', title: 'Chinchón', text: 'On one phone: pass it around each turn or play against bots.' },
      'brisca-local': { icon: '♧', range: '2–4 players', title: 'Brisca', text: 'On one phone, passing it around or against bots; with 4, in pairs.' },
      'escoba-local': { icon: '♧', range: '2–4 players', title: 'Escoba', text: 'Make 15 on one phone, passing it around or against bots; with 4, in pairs.' },
      'tute-local': { icon: '♧', range: '2–4 players', title: 'Tute', text: 'Declarations and must-follow on one phone, passing it around or against bots; with 4, in pairs.' },
      'cinquillo-local': { icon: '♧', range: '3–6 players', title: 'Cinquillo', text: 'On one phone, passing it around or against bots.' },
      'sieteymedio-local': { icon: '♧', range: '1–6 players', title: 'Seven and a half', text: 'Against the machine’s bank on one phone, passing it around or with bots.' },
      'mus-local': { icon: '♧', range: '4 players in pairs', title: 'Mus', text: 'Four on one phone, in pairs: passing it around or against bots.' },
      'blackjack-local': { icon: '♠', range: '1–6 players', title: 'Blackjack', text: 'Against the dealer on one phone, passing it around or with bots.' },
      'ocho-local': { icon: '♠', range: '2–6 players', title: 'Crazy Eights', text: 'On one phone: passing it around or against bots.' },
      'hearts-local': { icon: '♥', range: '4 players', title: 'Hearts', text: 'Four on one phone: passing it around or against bots.' },
      'spades-local': { icon: '♠', range: '4 players in pairs', title: 'Spades', text: 'Four on one phone, in pairs: passing it around or against bots.' },
      'gin-local': { icon: '♦', range: '2 players', title: 'Gin Rummy', text: 'Two on one phone: passing it around or against a bot.' },
      'klondike-local': { icon: '♣', range: '1 player', title: 'Klondike Solitaire', text: 'One phone: draw 1 or 3, undo and hint.' },
      'poker-local': { icon: '♠', range: '2–9 players', title: 'Poker', text: "Texas Hold'em with automatic dealing on one phone, passing it around or against bots." },
      'ratscrew-local': { icon: '✋', range: '2–6 players', title: 'Egyptian Ratscrew', text: 'One or two people on the same screen, with bots.' },
    },
    select: 'Select',
    addFavorite: (name: string) => `Add ${name} to your home games`,
    removeFavorite: (name: string) => `Remove ${name} from your home games`,
  },
  it: {
    decks: { spanish: { icon: '♧', title: 'Mazzo spagnolo' }, english: { icon: '♠', title: 'Mazzo francese' }, any: { icon: '✚', title: 'Qualsiasi gioco' } },
    games: {
      physical: { icon: '♧', range: '2–4 giocatori', title: 'Chinchón', text: 'Segnapunti per carte vere da 2 a 4 giocatori (fino a 6 se volete).' },
      'physical-brisca': { icon: '♧', range: '2–4 giocatori', title: 'Briscola', text: 'Segnapunti delle mani con carte vere: punti di ogni mano e chi vince la partita.' },
      'physical-escoba': { icon: '♧', range: '2–4 giocatori', title: 'Scopa del 15', text: 'Segnapunti con carte vere: punti di ogni mano fino all’obiettivo.' },
      'physical-tute': { icon: '♧', range: '2–4 giocatori', title: 'Tute', text: 'Segnapunti con carte vere: punti di ogni mano, accuse e chi vince la partita.' },
      'physical-cinquillo': { icon: '♧', range: '3–6 giocatori', title: 'Cinquillo', text: 'Segnapunti con carte vere: carte rimaste a ognuno fino all’obiettivo.' },
      'physical-sieteymedio': { icon: '♧', range: '1–6 giocatori', title: 'Sette e mezzo', text: 'Segnapunti con carte vere: chi batte il banco a ogni mano.' },
      'physical-blackjack': { icon: '♠', range: '1–6 giocatori', title: 'Blackjack', text: 'Segnapunti con carte vere: ogni mano contro il banco.' },
      'physical-ocho': { icon: '♠', range: '2–6 giocatori', title: 'Otto matto', text: 'Segnapunti con carte vere: punti delle carte rimaste a ogni mano, fino a 100.' },
      'physical-hearts': { icon: '♥', range: '4 giocatori', title: 'Cuori', text: 'Segnapunti con carte vere: punti di ogni mano fino a 100, con la luna.' },
      'physical-spades': { icon: '♠', range: '4 giocatori a coppie', title: 'Picche', text: 'Segnapunti con carte vere: due squadre, contratti, nil e sacchi fino a 250.' },
      'physical-gin': { icon: '♦', range: '2 giocatori', title: 'Ginnala', text: 'Segnapunti con carte vere: quanto fa ogni mano fino a 100.' },
      'physical-klondike': { icon: '♣', range: '1 giocatore', title: 'Solitario Klondike', text: 'Registro con mazzo vero: partite vinte e perse e le tue serie.' },
      'physical-mus': { icon: '♧', range: '2 o 4 giocatori', title: 'Mus', text: 'Contatore di pietre e amarracos, con órdago e giochi, per giocare con carte vere.' },
      'physical-poker': { icon: '♠', range: '2–9 giocatori', title: 'Poker', text: 'Carte vere e fiches virtuali: su un solo dispositivo o ognuno dal proprio telefono.' },
      'physical-counter': { icon: '✚', range: '2–12 giocatori', title: 'Contapunti', text: 'Per qualsiasi gioco: mani, totali, obiettivo facoltativo e chi vince.' },
      digital: { icon: '◈', range: '2–4 giocatori', title: 'Chinchón', text: 'Partita privata su invito, da 2 a 4 giocatori.' },
      'digital-brisca': { icon: '◈', range: '2–4 giocatori', title: 'Briscola', text: 'Stanza privata: ognuno con le sue carte sul telefono, con i bot; in 4, a coppie.' },
      'digital-escoba': { icon: '◈', range: '2–4 giocatori', title: 'Scopa del 15', text: 'Stanza privata: ognuno con le sue carte sul telefono, con i bot; in 4, a coppie.' },
      'digital-tute': { icon: '◈', range: '2–4 giocatori', title: 'Tute', text: 'Stanza privata: ognuno con le sue carte sul telefono, con i bot; in 4, a coppie.' },
      'digital-cinquillo': { icon: '◈', range: '3–6 giocatori', title: 'Cinquillo', text: 'Stanza privata: ognuno con le sue carte sul telefono, con i bot.' },
      'digital-sieteymedio': { icon: '◈', range: '1–6 giocatori', title: 'Sette e mezzo', text: 'Stanza privata contro il banco della macchina: ognuno con le sue carte sul telefono, con i bot.' },
      'digital-mus': { icon: '♧', range: '4 giocatori a coppie', title: 'Mus', text: 'Stanza privata per quattro a coppie: lance, inviti e órdago, con bot che completano il tavolo.' },
      'digital-blackjack': { icon: '♠', range: '1–6 giocatori', title: 'Blackjack', text: 'Stanza privata contro il banco: ognuno gioca dal proprio telefono, con i bot.' },
      'digital-ocho': { icon: '♠', range: '2–6 giocatori', title: 'Otto matto', text: 'Stanza privata: ognuno con le sue carte sul telefono, con i bot.' },
      'digital-hearts': { icon: '♥', range: '4 giocatori', title: 'Cuori', text: 'Stanza privata per quattro: passaggio di carte, prese e bot che completano il tavolo.' },
      'digital-spades': { icon: '♠', range: '4 giocatori a coppie', title: 'Picche', text: 'Stanza privata per quattro a coppie: dichiarazioni, picche di briscola e bot che completano il tavolo.' },
      'digital-gin': { icon: '♦', range: '2 giocatori', title: 'Ginnala', text: 'Stanza privata per due: combinazioni, chiusura e gin, con un bot se serve.' },
      'digital-klondike': { icon: '♣', range: '1 giocatore', title: 'Solitario Klondike', text: 'Stanza di una persona: la partita resta nella stanza se chiudi o ricarichi.' },
      'digital-poker': { icon: '♠', range: '2–9 giocatori', title: 'Poker', text: "Texas Hold'em in una stanza privata: ognuno vede le sue carte e punta dal proprio telefono." },
      'digital-ratscrew': { icon: '✋', range: '2–6 giocatori', title: 'Egyptian Ratscrew', text: 'Gioco di riflessi in stanza: a turno si mette una carta e si schiaffeggia il mazzo con doppie o sandwich.' },
      'chinchon-local': { icon: '♧', range: '2–4 giocatori', title: 'Chinchón', text: 'Su un solo telefono: ve lo passate a ogni turno o giocate contro i bot.' },
      'brisca-local': { icon: '♧', range: '2–4 giocatori', title: 'Briscola', text: 'Su un solo telefono, passandolo o contro i bot; in 4, a coppie.' },
      'escoba-local': { icon: '♧', range: '2–4 giocatori', title: 'Scopa del 15', text: 'Fare 15 su un solo telefono, passandolo o contro i bot; in 4, a coppie.' },
      'tute-local': { icon: '♧', range: '2–4 giocatori', title: 'Tute', text: 'Accuse e obbligo su un solo telefono, passandolo o contro i bot; in 4, a coppie.' },
      'cinquillo-local': { icon: '♧', range: '3–6 giocatori', title: 'Cinquillo', text: 'Su un solo telefono, passandolo o contro i bot.' },
      'sieteymedio-local': { icon: '♧', range: '1–6 giocatori', title: 'Sette e mezzo', text: 'Contro il banco della macchina su un solo telefono, passandolo o con i bot.' },
      'mus-local': { icon: '♧', range: '4 giocatori a coppie', title: 'Mus', text: 'In quattro su un solo telefono, a coppie: passandolo o contro i bot.' },
      'blackjack-local': { icon: '♠', range: '1–6 giocatori', title: 'Blackjack', text: 'Contro il banco su un solo telefono, passandolo o con i bot.' },
      'ocho-local': { icon: '♠', range: '2–6 giocatori', title: 'Otto matto', text: 'Su un solo telefono: passandolo o contro i bot.' },
      'hearts-local': { icon: '♥', range: '4 giocatori', title: 'Cuori', text: 'In quattro su un solo telefono: passandolo o contro i bot.' },
      'spades-local': { icon: '♠', range: '4 giocatori a coppie', title: 'Picche', text: 'In quattro su un solo telefono, a coppie: passandolo o contro i bot.' },
      'gin-local': { icon: '♦', range: '2 giocatori', title: 'Ginnala', text: 'In due su un solo telefono: passandolo o contro un bot.' },
      'klondike-local': { icon: '♣', range: '1 giocatore', title: 'Solitario Klondike', text: 'Un solo telefono: pesca da 1 o da 3, annulla e suggerimento.' },
      'poker-local': { icon: '♠', range: '2–9 giocatori', title: 'Poker', text: "Texas Hold'em con distribuzione automatica su un solo telefono, passandolo o contro i bot." },
      'ratscrew-local': { icon: '✋', range: '2–6 giocatori', title: 'Egyptian Ratscrew', text: 'Una o due persone sullo stesso schermo, con i bot.' },
    },
    select: 'Scegli',
    addFavorite: (name: string) => `Aggiungi ${name} ai giochi dell’inizio`,
    removeFavorite: (name: string) => `Togli ${name} dai giochi dell’inizio`,
  },
  eu: {
    decks: { spanish: { icon: '♧', title: 'Karta espainiarrak' }, english: { icon: '♠', title: 'Karta frantsesak' }, any: { icon: '✚', title: 'Edozein joko' } },
    games: {
      physical: { icon: '♧', range: '2–4 jokalari', title: 'Chinchón', text: 'Benetako kartekin jokatzeko markagailua, 2tik 4ra jokalari (6 arte nahi baduzue).' },
      'physical-brisca': { icon: '♧', range: '2–4 jokalari', title: 'Brisca', text: 'Esku-markagailua benetako kartekin: esku bakoitzeko puntuak eta nork irabazten duen partida.' },
      'physical-escoba': { icon: '♧', range: '2–4 jokalari', title: 'Escoba', text: 'Markagailua benetako kartekin: esku bakoitzeko puntuak helburura iritsi arte.' },
      'physical-tute': { icon: '♧', range: '2–4 jokalari', title: 'Tute', text: 'Markagailua benetako kartekin: esku bakoitzeko puntuak, kantuak eta nork irabazten duen partida.' },
      'physical-cinquillo': { icon: '♧', range: '3–6 jokalari', title: 'Cinquillo', text: 'Markagailua benetako kartekin: bakoitzari geratzen zaizkion kartak helburura arte.' },
      'physical-sieteymedio': { icon: '♧', range: '1–6 jokalari', title: 'Zazpi eta erdi', text: 'Markagailua benetako kartekin: nork irabazten dion bankari esku bakoitzean.' },
      'physical-blackjack': { icon: '♠', range: '1–6 jokalari', title: 'Blackjack', text: 'Markagailua benetako kartekin: esku bakoitza bankaren aurka.' },
      'physical-ocho': { icon: '♠', range: '2–6 jokalari', title: 'Zortzi eroa', text: 'Markagailua benetako kartekin: esku bakoitzean geratzen diren kartetako puntuak, 100era arte.' },
      'physical-hearts': { icon: '♥', range: '4 jokalari', title: 'Bihotzak', text: 'Markagailua benetako kartekin: esku bakoitzeko puntuak 100era arte, ilargiarekin.' },
      'physical-spades': { icon: '♠', range: '4 jokalari bikoteka', title: 'Pikak', text: 'Markagailua benetako kartekin: bi talde, kontratuak, nil eta zakuak 250era arte.' },
      'physical-gin': { icon: '♦', range: '2 jokalari', title: 'Gin Rummy', text: 'Markagailua benetako kartekin: esku bakoitzak zenbat ematen duen 100era arte.' },
      'physical-klondike': { icon: '♣', range: '1 jokalari', title: 'Klondike solitarioa', text: 'Erregistroa benetako sortarekin: irabazitako eta galdutako partidak eta zure erreskadak.' },
      'physical-mus': { icon: '♧', range: '2 edo 4 jokalari', title: 'Musa', text: 'Harri eta hamarreko kontagailua, hordago eta jokoekin, benetako kartekin jokatzeko.' },
      'physical-poker': { icon: '♠', range: '2–9 jokalari', title: 'Pokerra', text: 'Benetako kartak eta fitxa birtualak: gailu bakarrean edo bakoitza bere mugikorretik.' },
      'physical-counter': { icon: '✚', range: '2–12 jokalari', title: 'Puntu-kontagailua', text: 'Edozein jokotarako: txandak, guztizkoak, aukerako helburua eta nork irabazten duen.' },
      digital: { icon: '◈', range: '2–4 jokalari', title: 'Chinchón', text: 'Gonbidapen bidezko partida pribatua, 2tik 4ra jokalari.' },
      'digital-brisca': { icon: '◈', range: '2–4 jokalari', title: 'Brisca', text: 'Gela pribatua: bakoitza bere kartekin bere mugikorrean, botekin; 4rekin, bikoteka.' },
      'digital-escoba': { icon: '◈', range: '2–4 jokalari', title: 'Escoba', text: 'Gela pribatua: bakoitza bere kartekin bere mugikorrean, botekin; 4rekin, bikoteka.' },
      'digital-tute': { icon: '◈', range: '2–4 jokalari', title: 'Tute', text: 'Gela pribatua: bakoitza bere kartekin bere mugikorrean, botekin; 4rekin, bikoteka.' },
      'digital-cinquillo': { icon: '◈', range: '3–6 jokalari', title: 'Cinquillo', text: 'Gela pribatua: bakoitza bere kartekin bere mugikorrean, botekin.' },
      'digital-sieteymedio': { icon: '◈', range: '1–6 jokalari', title: 'Zazpi eta erdi', text: 'Gela pribatua makinaren bankaren aurka: bakoitza bere kartekin bere mugikorrean, botekin.' },
      'digital-mus': { icon: '♧', range: '4 jokalari bikoteka', title: 'Musa', text: 'Lauko gela pribatua bikoteka: lanceak, envidoak eta hordagoak, mahaia betetzen duten botekin.' },
      'digital-blackjack': { icon: '♠', range: '1–6 jokalari', title: 'Blackjack', text: 'Gela pribatua bankaren aurka: bakoitzak bere mugikorretik jokatzen du, botekin.' },
      'digital-ocho': { icon: '♠', range: '2–6 jokalari', title: 'Zortzi eroa', text: 'Gela pribatua: bakoitza bere kartekin bere mugikorrean, botekin.' },
      'digital-hearts': { icon: '♥', range: '4 jokalari', title: 'Bihotzak', text: 'Lauko gela pribatua: karta-pasea, bazak eta mahaia betetzen duten botak.' },
      'digital-spades': { icon: '♠', range: '4 jokalari bikoteka', title: 'Pikak', text: 'Lauko gela pribatua bikoteka: apustuak, pikak triunfo eta mahaia betetzen duten botak.' },
      'digital-gin': { icon: '♦', range: '2 jokalari', title: 'Gin Rummy', text: 'Biko gela pribatua: konbinazioak, ixtea eta gin-a, bot batekin behar bada.' },
      'digital-klondike': { icon: '♣', range: '1 jokalari', title: 'Klondike solitarioa', text: 'Pertsona bakarreko gela: partida gelan gordetzen da itxi edo birkargatzen baduzu.' },
      'digital-poker': { icon: '♠', range: '2–9 jokalari', title: 'Pokerra', text: "Texas Hold'em gela pribatu batean: bakoitzak bere kartak ikusi eta bere mugikorretik apustu egiten du." },
      'digital-ratscrew': { icon: '✋', range: '2–6 jokalari', title: 'Egyptian Ratscrew', text: 'Erreflexu-jokoa gelan: txandaka karta bat jarri eta pilari kolpea eman bikoitzekin edo ogitartekoekin.' },
      'chinchon-local': { icon: '♧', range: '2–4 jokalari', title: 'Chinchón', text: 'Mugikor bakarrean: txanda bakoitzean pasatzen duzue edo boten aurka jokatzen duzue.' },
      'brisca-local': { icon: '♧', range: '2–4 jokalari', title: 'Brisca', text: 'Mugikor bakarrean, pasatuz edo boten aurka; 4rekin, bikoteka.' },
      'escoba-local': { icon: '♧', range: '2–4 jokalari', title: 'Escoba', text: '15 batu mugikor bakarrean, pasatuz edo boten aurka; 4rekin, bikoteka.' },
      'tute-local': { icon: '♧', range: '2–4 jokalari', title: 'Tute', text: 'Kantuak eta arrastrea mugikor bakarrean, pasatuz edo boten aurka; 4rekin, bikoteka.' },
      'cinquillo-local': { icon: '♧', range: '3–6 jokalari', title: 'Cinquillo', text: 'Mugikor bakarrean, pasatuz edo boten aurka.' },
      'sieteymedio-local': { icon: '♧', range: '1–6 jokalari', title: 'Zazpi eta erdi', text: 'Makinaren bankaren aurka mugikor bakarrean, pasatuz edo botekin.' },
      'mus-local': { icon: '♧', range: '4 jokalari bikoteka', title: 'Musa', text: 'Lau mugikor bakarrean, bikoteka: pasatuz edo boten aurka.' },
      'blackjack-local': { icon: '♠', range: '1–6 jokalari', title: 'Blackjack', text: 'Bankaren aurka mugikor bakarrean, pasatuz edo botekin.' },
      'ocho-local': { icon: '♠', range: '2–6 jokalari', title: 'Zortzi eroa', text: 'Mugikor bakarrean: pasatuz edo boten aurka.' },
      'hearts-local': { icon: '♥', range: '4 jokalari', title: 'Bihotzak', text: 'Lau mugikor bakarrean: pasatuz edo boten aurka.' },
      'spades-local': { icon: '♠', range: '4 jokalari bikoteka', title: 'Pikak', text: 'Lau mugikor bakarrean, bikoteka: pasatuz edo boten aurka.' },
      'gin-local': { icon: '♦', range: '2 jokalari', title: 'Gin Rummy', text: 'Bi mugikor bakarrean: pasatuz edo bot baten aurka.' },
      'klondike-local': { icon: '♣', range: '1 jokalari', title: 'Klondike solitarioa', text: 'Mugikor bakarra: 1 edo 3 karta hartzea, desegin eta pista.' },
      'poker-local': { icon: '♠', range: '2–9 jokalari', title: 'Pokerra', text: "Texas Hold'em banaketa automatikoarekin mugikor bakarrean, pasatuz edo boten aurka." },
      'ratscrew-local': { icon: '✋', range: '2–6 jokalari', title: 'Egyptian Ratscrew', text: 'Pertsona bat edo bi pantaila berean, botekin.' },
    },
    select: 'Aukeratu',
    addFavorite: (name: string) => `Gehitu ${name} hasierako jokoetara`,
    removeFavorite: (name: string) => `Kendu ${name} hasierako jokoetatik`,
  },
}

/** Nombre de un juego con su modo, para favoritos y ajustes. */
export function gameLabel(game: GameId, language: Language, modeName: (mode: GameMode) => string): string {
  const mode: GameMode = game.endsWith('-local') ? 'local' : game.startsWith('physical') ? 'physical' : 'digital'
  return `${gameCopy[language].games[game].title} · ${modeName(mode)}`
}

type Props = {
  mode: GameMode
  language: Language
  settings: Pick<AppSettings, 'deckOrder' | 'gameOrder' | 'favorites'>
  /** Solo con la sesión iniciada se pueden marcar favoritos. */
  canFavorite: boolean
  linkProps: (route: Route) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }
  onToggleFavorite: (game: GameId) => void
}

/** Juegos de un modo agrupados por baraja, en el orden que haya elegido el jugador. */
export function GameSelection({ mode, language, settings, canFavorite, linkProps, onToggleFavorite }: Props) {
  const t = gameCopy[language]
  return (
    <div className="game-deck-groups">
      {gamesByDeck(settings, mode).map(({ deck, games }) => (
        <section className="game-deck-group" aria-labelledby={`deck-group-${deck}`} key={deck}>
          <h2 id={`deck-group-${deck}`}><span aria-hidden="true">{t.decks[deck].icon}</span> {t.decks[deck].title}</h2>
          <div className="game-selection-grid">
            {games.map((game) => {
              const info = t.games[game]
              const marked = settings.favorites.includes(game)
              return (
                <div className="game-card-slot" key={game}>
                  <a className={`game-selection-card${mode === 'digital' ? ' digital-game-card' : mode === 'local' ? ' local-game-card' : ''}`} {...linkProps({ name: game })}>
                    <span className="game-selection-icon" aria-hidden="true">{info.icon}</span>
                    <span className="game-selection-copy">
                      <span className="eyebrow">{info.range}</span>
                      <strong>{info.title}</strong>
                      <span>{info.text}</span>
                    </span>
                    <span className="arrow" aria-hidden="true">↗</span>
                    <span className="game-selection-action" aria-hidden="true">{t.select}</span>
                  </a>
                  {canFavorite && (
                    <button
                      className="favorite-toggle"
                      type="button"
                      aria-pressed={marked}
                      aria-label={marked ? t.removeFavorite(info.title) : t.addFavorite(info.title)}
                      title={marked ? t.removeFavorite(info.title) : t.addFavorite(info.title)}
                      onClick={() => onToggleFavorite(game)}
                    ><span aria-hidden="true">{marked ? '★' : '☆'}</span></button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
