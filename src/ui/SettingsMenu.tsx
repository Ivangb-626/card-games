import { useState, type MouseEvent } from 'react'
import {
  gamesByDeck,
  MODES,
  moveGame,
  moveInOrder,
  toggleFavorite,
  type AppSettings,
  type DeckGroup,
  type GameId,
  type GameMode,
  type AccessSettings,
  type PlaySettings,
} from '../domain/appSettings'
import { gameCopy } from './GameSelection'
import type { Language } from './language'
import { LanguageToggle } from './LanguageToggle'
import type { Route } from './routes'

const copy = {
  es: {
    open: 'Ajustes',
    title: 'Ajustes',
    general: 'General',
    language: 'Idioma',
    animations: 'Animaciones',
    animationsHint: 'Movimiento de cartas y fichas, y avisos de la mesa.',
    play: 'Durante la partida',
    playSettings: {
      vibrate: ['Vibrar cuando te toca', 'En móviles que lo permiten (en iPhone el navegador no vibra).'],
      tabTitle: ['Avisar en la pestaña', 'La pestaña dice «▶ Te toca» mientras no juegas.'],
      notify: ['Notificación si la app no está a la vista', 'El navegador pedirá permiso la primera vez.'],
      sounds: ['Sonidos', 'Repartir, robar, fichas, golpes, tu turno y victoria.'],
      keepAwake: ['Pantalla siempre encendida', 'Mientras haya una partida abierta, el móvil no se apaga.'],
    },
    notifyDenied: 'El navegador tiene bloqueadas las notificaciones de esta web: actívalas en sus ajustes.',
    access: 'Accesibilidad',
    accessSettings: {
      largeCards: ['Cartas grandes', 'Las cartas de las mesas se ven más grandes.'],
      highContrast: ['Alto contraste', 'Textos y bordes más marcados, y fondos más oscuros.'],
      colorBlind: ['Modo para daltonismo', 'Palo escrito en cada carta, baraja americana a 4 colores y avisos en azul y naranja en lugar de verde y rojo.'],
    },
    home: 'Inicio',
    homeIntro: 'Ordena los modos con las flechas y elige cuáles se ven.',
    show: (name: string) => `Mostrar ${name} en el inicio`,
    games: 'Orden de los juegos',
    gamesIntro: 'Cada modo agrupa sus juegos por baraja. Ordena las barajas y, dentro de cada una, los juegos.',
    decks: 'Barajas',
    favorites: 'Tus juegos del inicio',
    favoritesEmpty: 'Marca juegos con ★ en la selección de juegos para tenerlos a mano en el inicio.',
    removeFavorite: (name: string) => `Quitar ${name}`,
    up: (name: string) => `Subir ${name}`,
    down: (name: string) => `Bajar ${name}`,
    locked: 'Inicia sesión para ordenar el inicio, los juegos y las barajas, marcar favoritos y elegir tema, tapete y cartas.',
    signIn: 'Iniciar sesión o crear cuenta',
    appearanceNote: 'El tema, el tapete y las cartas están en tu cuenta.',
    goToAccount: 'Ir a la cuenta',
    modes: { physical: 'Contadores', digital: 'Salas con código', local: 'Todo en uno', learn: 'Aprender' } satisfies Record<GameMode, string>,
  },
  en: {
    open: 'Settings',
    title: 'Settings',
    general: 'General',
    language: 'Language',
    animations: 'Animations',
    animationsHint: 'Card and chip movement, and table cues.',
    play: 'During the game',
    playSettings: {
      vibrate: ['Vibrate on your turn', 'On phones that allow it (browsers on iPhone do not vibrate).'],
      tabTitle: ['Tab alert', 'The tab says “▶ Your turn” while you are not playing.'],
      notify: ['Notification when the app is not visible', 'The browser will ask for permission the first time.'],
      sounds: ['Sounds', 'Dealing, drawing, chips, slaps, your turn and winning.'],
      keepAwake: ['Keep the screen on', 'While a game is open, the phone does not go to sleep.'],
    },
    notifyDenied: 'The browser blocks notifications from this site: allow them in its settings.',
    access: 'Accessibility',
    accessSettings: {
      largeCards: ['Large cards', 'Cards on the tables look bigger.'],
      highContrast: ['High contrast', 'Stronger text and borders, and darker backgrounds.'],
      colorBlind: ['Colour-blind mode', 'Suit written on every card, four-colour American deck, and blue and orange cues instead of green and red.'],
    },
    home: 'Home',
    homeIntro: 'Order the modes with the arrows and choose which ones show.',
    show: (name: string) => `Show ${name} on the home screen`,
    games: 'Game order',
    gamesIntro: 'Each mode groups its games by deck. Order the decks and, within each one, the games.',
    decks: 'Decks',
    favorites: 'Your home games',
    favoritesEmpty: 'Mark games with ★ in the game list to keep them handy on the home screen.',
    removeFavorite: (name: string) => `Remove ${name}`,
    up: (name: string) => `Move ${name} up`,
    down: (name: string) => `Move ${name} down`,
    locked: 'Sign in to order the home screen, games and decks, mark favourites and choose theme, felt and cards.',
    signIn: 'Sign in or create an account',
    appearanceNote: 'Theme, felt and cards are in your account.',
    goToAccount: 'Go to account',
    modes: { physical: 'Scorekeepers', digital: 'Code rooms', local: 'All in one', learn: 'Learn' } satisfies Record<GameMode, string>,
  },
  it: {
    open: 'Impostazioni',
    title: 'Impostazioni',
    general: 'Generali',
    language: 'Lingua',
    animations: 'Animazioni',
    animationsHint: 'Movimento di carte e fiches, e avvisi del tavolo.',
    play: 'Durante la partita',
    playSettings: {
      vibrate: ['Vibra quando tocca a te', 'Sui telefoni che lo permettono (su iPhone il browser non vibra).'],
      tabTitle: ['Avviso nella scheda', 'La scheda dice «▶ Tocca a te» mentre non stai giocando.'],
      notify: ['Notifica se l’app non è visibile', 'Il browser chiederà il permesso la prima volta.'],
      sounds: ['Suoni', 'Distribuire, pescare, fiches, schiaffi, il tuo turno e la vittoria.'],
      keepAwake: ['Schermo sempre acceso', 'Con una partita aperta, il telefono non si spegne.'],
    },
    notifyDenied: 'Il browser blocca le notifiche di questo sito: attivale nelle sue impostazioni.',
    access: 'Accessibilità',
    accessSettings: {
      largeCards: ['Carte grandi', 'Le carte dei tavoli si vedono più grandi.'],
      highContrast: ['Alto contrasto', 'Testi e bordi più marcati, e sfondi più scuri.'],
      colorBlind: ['Modalità daltonici', 'Seme scritto su ogni carta, mazzo americano a quattro colori e avvisi in blu e arancione invece di verde e rosso.'],
    },
    home: 'Inizio',
    homeIntro: 'Ordina le modalità con le frecce e scegli quali si vedono.',
    show: (name: string) => `Mostra ${name} nell’inizio`,
    games: 'Ordine dei giochi',
    gamesIntro: 'Ogni modalità raggruppa i suoi giochi per mazzo. Ordina i mazzi e, in ognuno, i giochi.',
    decks: 'Mazzi',
    favorites: 'I tuoi giochi dell’inizio',
    favoritesEmpty: 'Segna i giochi con ★ nell’elenco dei giochi per averli a portata di mano nell’inizio.',
    removeFavorite: (name: string) => `Togli ${name}`,
    up: (name: string) => `Sposta su ${name}`,
    down: (name: string) => `Sposta giù ${name}`,
    locked: 'Accedi per ordinare l’inizio, i giochi e i mazzi, segnare i preferiti e scegliere tema, panno e carte.',
    signIn: 'Accedi o crea un account',
    appearanceNote: 'Tema, panno e carte sono nel tuo account.',
    goToAccount: 'Vai all’account',
    modes: { physical: 'Segnapunti', digital: 'Stanze con codice', local: 'Tutto in uno', learn: 'Impara' } satisfies Record<GameMode, string>,
  },
  eu: {
    open: 'Ezarpenak',
    title: 'Ezarpenak',
    general: 'Orokorrak',
    language: 'Hizkuntza',
    animations: 'Animazioak',
    animationsHint: 'Karten eta fitxen mugimendua, eta mahaiko abisuak.',
    play: 'Partidan zehar',
    playSettings: {
      vibrate: ['Dardaratu zure txandan', 'Baimentzen duten mugikorretan (iPhonen nabigatzaileak ez du dardaratzen).'],
      tabTitle: ['Abisua fitxan', 'Fitxak «▶ Zure txanda» dio jokatzen ari ez zaren bitartean.'],
      notify: ['Jakinarazpena aplikazioa ikusgai ez badago', 'Nabigatzaileak baimena eskatuko du lehen aldian.'],
      sounds: ['Soinuak', 'Banatzea, hartzea, fitxak, kolpeak, zure txanda eta garaipena.'],
      keepAwake: ['Pantaila beti piztuta', 'Partida bat irekita dagoen bitartean, mugikorra ez da itzaltzen.'],
    },
    notifyDenied: 'Nabigatzaileak gune honen jakinarazpenak blokeatzen ditu: aktibatu bere ezarpenetan.',
    access: 'Irisgarritasuna',
    accessSettings: {
      largeCards: ['Karta handiak', 'Mahaietako kartak handiagoak ikusten dira.'],
      highContrast: ['Kontraste handia', 'Testu eta ertz nabarmenagoak, eta atzealde ilunagoak.'],
      colorBlind: ['Daltonismorako modua', 'Paloa karta bakoitzean idatzita, sorta amerikarra lau kolorez eta abisuak urdinez eta laranjaz berdearen eta gorriaren ordez.'],
    },
    home: 'Hasiera',
    homeIntro: 'Ordenatu moduak geziekin eta aukeratu zein ikusten diren.',
    show: (name: string) => `Erakutsi ${name} hasieran`,
    games: 'Jokoen ordena',
    gamesIntro: 'Modu bakoitzak bere jokoak sortaka biltzen ditu. Ordenatu sortak eta, bakoitzean, jokoak.',
    decks: 'Sortak',
    favorites: 'Zure hasierako jokoak',
    favoritesEmpty: 'Markatu jokoak ★ ikurrarekin jokoen zerrendan, hasieran eskura izateko.',
    removeFavorite: (name: string) => `Kendu ${name}`,
    up: (name: string) => `Igo ${name}`,
    down: (name: string) => `Jaitsi ${name}`,
    locked: 'Hasi saioa hasiera, jokoak eta sortak ordenatzeko, gogokoak markatzeko eta gaia, oihala eta kartak aukeratzeko.',
    signIn: 'Hasi saioa edo sortu kontua',
    appearanceNote: 'Gaia, oihala eta kartak zure kontuan daude.',
    goToAccount: 'Joan kontura',
    modes: { physical: 'Kontagailuak', digital: 'Kode bidezko gelak', local: 'Dena batean', learn: 'Ikasi' } satisfies Record<GameMode, string>,
  },
} as const

export const modeNames = (language: Language) => copy[language].modes

/** Modo al que pertenece un juego. */
export function gameMode(game: GameId): GameMode {
  return game.endsWith('-local') ? 'local' : game.startsWith('physical') ? 'physical' : 'digital'
}

type LinkProps = (route: Route) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }

/** Botón de ajustes junto al idioma: abre la pantalla de ajustes. */
export function SettingsButton({ language, link }: { language: Language; link: ReturnType<LinkProps> }) {
  const t = copy[language]
  return (
    <a className="settings-button" aria-label={t.open} title={t.open} {...link}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z" />
        <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" />
      </svg>
    </a>
  )
}

/** Flechas para subir o bajar un elemento de una lista ordenable. */
function MoveButtons({ name, first, last, onMove, t }: { name: string; first: boolean; last: boolean; onMove: (step: -1 | 1) => void; t: typeof copy[Language] }) {
  return (
    <span className="order-buttons">
      <button type="button" disabled={first} aria-label={t.up(name)} title={t.up(name)} onClick={() => onMove(-1)}>↑</button>
      <button type="button" disabled={last} aria-label={t.down(name)} title={t.down(name)} onClick={() => onMove(1)}>↓</button>
    </span>
  )
}

type Props = {
  language: Language
  settings: AppSettings
  signedIn: boolean
  linkProps: LinkProps
  onLanguageChange: (language: Language) => void
  onChange: (patch: Partial<Omit<AppSettings, 'updatedAt'>>) => void
}

/**
 * Pantalla de ajustes. El idioma y las animaciones son para todos; ordenar el inicio, los juegos y las barajas y
 * los favoritos, solo con la sesión iniciada. La apariencia está en la cuenta.
 */
export function SettingsPage({ language, settings, signedIn, linkProps, onLanguageChange, onChange }: Props) {
  const t = copy[language]
  const [notifyDenied, setNotifyDenied] = useState(false)

  /** Las notificaciones piden permiso al navegador al activarlas; si lo deniega, se quedan desactivadas. */
  const changePlay = async (key: keyof PlaySettings, on: boolean) => {
    if (key === 'notify' && on) {
      const permission = typeof Notification === 'undefined' ? 'denied' : await Notification.requestPermission()
      setNotifyDenied(permission !== 'granted')
      if (permission !== 'granted') return
    }
    onChange({ play: { ...settings.play, [key]: on } })
  }
  const games = gameCopy[language]
  const gameName = (game: GameId) => games.games[game].title
  const deckName = (deck: DeckGroup) => games.decks[deck].title

  return (
    <div className="digital-room-panel settings-page">
      <p className="eyebrow">{t.title}</p>
      <h1>{t.title}</h1>

      <section className="settings-section" aria-labelledby="settings-general">
        <h2 id="settings-general">{t.general}</h2>
        <div className="settings-row">
          <span>{t.language}</span>
          <LanguageToggle language={language} label={t.language} onChange={onLanguageChange} />
        </div>
        <label className="settings-switch">
          <span>
            <strong>{t.animations}</strong>
            <small>{t.animationsHint}</small>
          </span>
          <input type="checkbox" role="switch" checked={settings.animations} onChange={(event) => onChange({ animations: event.target.checked })} />
          <span className="settings-switch-track" aria-hidden="true" />
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-play">
        <h2 id="settings-play">{t.play}</h2>
        {(Object.keys(t.playSettings) as (keyof PlaySettings)[]).map((key) => (
          <label className="settings-switch" key={key}>
            <span>
              <strong>{t.playSettings[key][0]}</strong>
              <small>{t.playSettings[key][1]}</small>
            </span>
            <input type="checkbox" role="switch" checked={settings.play[key]} onChange={(event) => void changePlay(key, event.target.checked)} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>
        ))}
        {notifyDenied && <p className="form-error" role="alert">{t.notifyDenied}</p>}
      </section>

      <section className="settings-section" aria-labelledby="settings-access">
        <h2 id="settings-access">{t.access}</h2>
        {(Object.keys(t.accessSettings) as (keyof AccessSettings)[]).map((key) => (
          <label className="settings-switch" key={key}>
            <span>
              <strong>{t.accessSettings[key][0]}</strong>
              <small>{t.accessSettings[key][1]}</small>
            </span>
            <input type="checkbox" role="switch" checked={settings.access[key]} onChange={(event) => onChange({ access: { ...settings.access, [key]: event.target.checked } })} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>
        ))}
      </section>

      {!signedIn ? (
        <section className="settings-section settings-locked">
          <p><span aria-hidden="true">🔒</span> {t.locked}</p>
          <a className="button primary" {...linkProps({ name: 'account' })}>{t.signIn}</a>
        </section>
      ) : (
        <>
          <section className="settings-section" aria-labelledby="settings-home">
            <h2 id="settings-home">{t.home}</h2>
            <p className="account-note">{t.homeIntro}</p>
            <ol className="order-list">
              {settings.modeOrder.map((mode, index) => (
                <li key={mode}>
                  <label className="order-check">
                    <input
                      type="checkbox"
                      checked={!settings.hiddenModes.includes(mode)}
                      // Siempre queda al menos un modo visible.
                      disabled={!settings.hiddenModes.includes(mode) && settings.hiddenModes.length >= MODES.length - 1}
                      aria-label={t.show(t.modes[mode])}
                      onChange={(event) => onChange({
                        hiddenModes: event.target.checked ? settings.hiddenModes.filter((item) => item !== mode) : [...settings.hiddenModes, mode],
                      })}
                    />
                    <span>{t.modes[mode]}</span>
                  </label>
                  <MoveButtons name={t.modes[mode]} first={index === 0} last={index === settings.modeOrder.length - 1} t={t}
                    onMove={(step) => onChange({ modeOrder: moveInOrder(settings.modeOrder, mode, step) })} />
                </li>
              ))}
            </ol>

            <h3>{t.favorites}</h3>
            {settings.favorites.length === 0 ? <p className="account-note">{t.favoritesEmpty}</p> : (
              <ol className="order-list">
                {settings.favorites.map((game, index) => (
                  <li key={game}>
                    <span>{gameName(game)} <small>· {t.modes[gameMode(game)]}</small></span>
                    <span className="order-buttons">
                      <MoveButtons name={gameName(game)} first={index === 0} last={index === settings.favorites.length - 1} t={t}
                        onMove={(step) => onChange({ favorites: moveInOrder(settings.favorites, game, step) })} />
                      <button type="button" aria-label={t.removeFavorite(gameName(game))} title={t.removeFavorite(gameName(game))}
                        onClick={() => onChange({ favorites: toggleFavorite(settings.favorites, game) })}>✕</button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="settings-section" aria-labelledby="settings-games">
            <h2 id="settings-games">{t.games}</h2>
            <p className="account-note">{t.gamesIntro}</p>
            <h3>{t.decks}</h3>
            <ol className="order-list">
              {settings.deckOrder.map((deck, index) => (
                <li key={deck}>
                  <span>{games.decks[deck].icon} {deckName(deck)}</span>
                  <MoveButtons name={deckName(deck)} first={index === 0} last={index === settings.deckOrder.length - 1} t={t}
                    onMove={(step) => onChange({ deckOrder: moveInOrder(settings.deckOrder, deck, step) })} />
                </li>
              ))}
            </ol>
            {settings.modeOrder.map((mode) => (
              <div key={mode}>
                <h3>{t.modes[mode]}</h3>
                {gamesByDeck(settings, mode).map(({ deck, games: list }) => (
                  <ol className="order-list" key={deck} aria-label={`${t.modes[mode]} · ${deckName(deck)}`}>
                    {list.map((game, index) => (
                      <li key={game}>
                        <span>{gameName(game)} <small>· {deckName(deck)}</small></span>
                        <MoveButtons name={gameName(game)} first={index === 0} last={index === list.length - 1} t={t}
                          onMove={(step) => onChange({ gameOrder: moveGame(settings.gameOrder, game, step) })} />
                      </li>
                    ))}
                  </ol>
                ))}
              </div>
            ))}
          </section>

          <section className="settings-section settings-locked">
            <p>{t.appearanceNote}</p>
            <a className="button secondary" {...linkProps({ name: 'account' })}>{t.goToAccount}</a>
          </section>
        </>
      )}
    </div>
  )
}
