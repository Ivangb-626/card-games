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
      'physical-poker': { icon: '♠', range: '2–9 jugadores', title: 'Póker', text: 'Cartas reales y fichas virtuales: en un solo dispositivo o cada uno desde su móvil.' },
      'physical-counter': { icon: '✚', range: '2–12 jugadores', title: 'Contador de puntos', text: 'Para cualquier juego: rondas, totales, meta opcional y quién gana.' },
      digital: { icon: '◈', range: '2–4 jugadores', title: 'Chinchón', text: 'Partida privada por invitación, de 2 a 4 jugadores.' },
      'digital-poker': { icon: '♠', range: '2–9 jugadores', title: 'Póker', text: "Texas Hold'em en una sala privada: cada uno ve sus cartas y apuesta desde su móvil." },
      'digital-ratscrew': { icon: '✋', range: '2–6 jugadores', title: 'Egyptian Ratscrew', text: 'Juego de reflejos en sala: pon carta por turnos y golpea el montón con dobles o sándwich.' },
      'chinchon-local': { icon: '♧', range: '2–4 jugadores', title: 'Chinchón', text: 'En un solo móvil: os lo pasáis en cada turno o jugáis contra bots.' },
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
      'physical-poker': { icon: '♠', range: '2–9 players', title: 'Poker', text: 'Real cards and virtual chips: on one device or each from their own phone.' },
      'physical-counter': { icon: '✚', range: '2–12 players', title: 'Score counter', text: 'For any game: rounds, totals, an optional goal and who wins.' },
      digital: { icon: '◈', range: '2–4 players', title: 'Chinchón', text: 'Private invite-only game for 2 to 4 players.' },
      'digital-poker': { icon: '♠', range: '2–9 players', title: 'Poker', text: "Texas Hold'em in a private room: everyone sees their cards and bets from their phone." },
      'digital-ratscrew': { icon: '✋', range: '2–6 players', title: 'Egyptian Ratscrew', text: 'Reflex game in a room: take turns playing cards and slap the pile on doubles or sandwiches.' },
      'chinchon-local': { icon: '♧', range: '2–4 players', title: 'Chinchón', text: 'On one phone: pass it around each turn or play against bots.' },
      'poker-local': { icon: '♠', range: '2–9 players', title: 'Poker', text: "Texas Hold'em with automatic dealing on one phone, passing it around or against bots." },
      'ratscrew-local': { icon: '✋', range: '2–6 players', title: 'Egyptian Ratscrew', text: 'One or two people on the same screen, with bots.' },
    },
    select: 'Select',
    addFavorite: (name: string) => `Add ${name} to your home games`,
    removeFavorite: (name: string) => `Remove ${name} from your home games`,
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
