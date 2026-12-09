import { useEffect, useState } from 'react'
import { CINQUILLO_MAX_PLAYERS, CINQUILLO_MIN_PLAYERS } from '../domain/cinquillo'
import {
  CINQUILLO_SCORE_MAX_HAND,
  CINQUILLO_SCORE_MAX_NAME,
  cinquilloScoreTotals,
  cinquilloScoreWinner,
  createCinquilloScore,
  recordCinquilloHand,
  undoCinquilloHand,
  type CinquilloScoreError,
  type CinquilloScoreGame,
  type CinquilloScoreResult,
} from '../domain/cinquilloScore'
import { CLASSIC_CINQUILLO, type CinquilloVariants } from '../domain/variants'
import { loadCinquilloScore, saveCinquilloScore } from '../infrastructure/storage/cinquilloScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'
import { VariantsPanel } from './VariantsPanel'

const copy = {
  es: {
    eyebrow: 'Contadores · Cinquillo',
    title: 'Marcador de Cinquillo',
    intro: 'Jugáis con una baraja de verdad: al acabar cada mano, apuntad las cartas que le quedan a cada uno (quien se quedó sin cartas, 0). Cuando alguien llega al objetivo, gana quien menos puntos tiene.',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    start: 'Empezar partida',
    hand: (number: number) => `Mano ${number}`,
    total: (points: number, target: number) => `${points} de ${target} puntos`,
    cardsOf: (name: string) => `Cartas que le quedan a ${name}`,
    record: 'Apuntar mano',
    undo: 'Deshacer la última mano',
    history: 'Manos jugadas',
    winner: (name: string) => `¡${name} gana la partida!`,
    tied: 'Empate en cabeza: se juega otra mano.',
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': `Hacen falta de ${CINQUILLO_MIN_PLAYERS} a ${CINQUILLO_MAX_PLAYERS} jugadores.`,
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-points': `Las cartas van de 0 a ${CINQUILLO_SCORE_MAX_HAND} y alguien tiene que tener 0 (quien acabó).`,
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay ninguna mano que deshacer.',
    } satisfies Record<CinquilloScoreError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Cinquillo',
    title: 'Cinquillo scorekeeper',
    intro: 'You play with a real deck: after each hand, enter the cards each player has left (whoever went out, 0). When someone reaches the target, whoever has the fewest points wins.',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    start: 'Start game',
    hand: (number: number) => `Hand ${number}`,
    total: (points: number, target: number) => `${points} of ${target} points`,
    cardsOf: (name: string) => `Cards ${name} has left`,
    record: 'Record hand',
    undo: 'Undo the last hand',
    history: 'Hands played',
    winner: (name: string) => `${name} wins the match!`,
    tied: 'A tie at the top: play another hand.',
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': `You need ${CINQUILLO_MIN_PLAYERS} to ${CINQUILLO_MAX_PLAYERS} players.`,
      'empty-name': 'Every player needs a name.',
      'invalid-points': `Cards go from 0 to ${CINQUILLO_SCORE_MAX_HAND} and someone must have 0 (whoever went out).`,
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is no hand to undo.',
    } satisfies Record<CinquilloScoreError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Cinquillo',
    title: 'Segnapunti del Cinquillo',
    intro: 'Giocate con un mazzo vero: alla fine di ogni mano segnate le carte rimaste a ognuno (chi ha finito, 0). Quando qualcuno arriva all’obiettivo, vince chi ha meno punti.',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    start: 'Inizia la partita',
    hand: (number: number) => `Mano ${number}`,
    total: (points: number, target: number) => `${points} di ${target} punti`,
    cardsOf: (name: string) => `Carte rimaste a ${name}`,
    record: 'Segna la mano',
    undo: 'Annulla l’ultima mano',
    history: 'Mani giocate',
    winner: (name: string) => `${name} vince la partita!`,
    tied: 'Pareggio in testa: si gioca un’altra mano.',
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': `Servono da ${CINQUILLO_MIN_PLAYERS} a ${CINQUILLO_MAX_PLAYERS} giocatori.`,
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-points': `Le carte vanno da 0 a ${CINQUILLO_SCORE_MAX_HAND} e qualcuno deve averne 0 (chi ha finito).`,
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è nessuna mano da annullare.',
    } satisfies Record<CinquilloScoreError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Cinquillo',
    title: 'Cinquillo-markagailua',
    intro: 'Benetako sortarekin jokatzen duzue: esku bakoitzaren amaieran, idatzi bakoitzari geratzen zaizkion kartak (amaitu duenak, 0). Norbait helburura iristean, puntu gutxien dituenak irabazten du.',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    start: 'Hasi partida',
    hand: (number: number) => `${number}. eskua`,
    total: (points: number, target: number) => `${points}/${target} puntu`,
    cardsOf: (name: string) => `${name}(r)i geratzen zaizkion kartak`,
    record: 'Idatzi eskua',
    undo: 'Desegin azken eskua',
    history: 'Jokatutako eskuak',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    tied: 'Berdinketa buruan: beste esku bat jokatzen da.',
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': `${CINQUILLO_MIN_PLAYERS}tik ${CINQUILLO_MAX_PLAYERS}ra jokalari behar dira.`,
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-points': `Kartak 0tik ${CINQUILLO_SCORE_MAX_HAND}ra doaz eta norbaitek 0 izan behar du (amaitu duenak).`,
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko eskurik.',
    } satisfies Record<CinquilloScoreError, string>,
  },
} as const

/** Marcador del Cinquillo con cartas reales: cartas que le quedan a cada uno en cada mano hasta el objetivo. */
export function CinquilloCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<CinquilloScoreGame | null>(loadCinquilloScore)
  const [names, setNames] = useState<string[]>([defaultName ?? '', '', ''])
  const [variants, setVariants] = useState<CinquilloVariants>(CLASSIC_CINQUILLO)
  const [drafts, setDrafts] = useState<string[]>([])
  const [error, setError] = useState<CinquilloScoreError | null>(null)

  useEffect(() => saveCinquilloScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: CinquilloScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setGame(result.game)
    setDrafts([])
  }
  const start = (playerNames: string[], target = variants.target) => {
    apply(createCinquilloScore(playerNames.map((name, index) => name.trim() || t.defaultName(index + 1)), target))
  }

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="cinquillo" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`cinquillo-score-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`cinquillo-score-${index}`} value={name} maxLength={CINQUILLO_SCORE_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index >= CINQUILLO_MIN_PLAYERS && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {names.length < CINQUILLO_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <VariantsPanel game="cinquillo" language={language} value={variants} onChange={setVariants} fields="scoreboard" presets={null} />
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start(names)}>{t.start}</button>
      </div>
    )
  }

  const totals = cinquilloScoreTotals(game)
  const winner = cinquilloScoreWinner(game)
  const tied = winner === null && Math.max(...totals) >= game.target
  const typed = game.players.map((_, index) => drafts[index] ?? '')
  const record = () => {
    if (typed.some((value) => value.trim() === '')) {
      setError('invalid-points')
      return
    }
    apply(recordCinquilloHand(game, typed.map(Number)))
  }

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{winner !== null ? t.winner(game.players[winner]) : t.hand(game.hands.length + 1)}</h1>
      {tied && <p className="counter-rest" role="status">{t.tied}</p>}
      <div className="counter-grid">
        {game.players.map((player, index) => (
          <article className={`counter-card${winner === index ? ' is-winner' : ''}`} key={index}>
            <h2>{player}</h2>
            <p className="counter-total"><span>{t.total(totals[index], game.target)}</span> <strong>{totals[index]}</strong></p>
            {winner === null && (
              <label className="counter-round" htmlFor={`cinquillo-cards-${index}`}>
                {t.cardsOf(player)}
                <input id={`cinquillo-cards-${index}`} type="number" inputMode="numeric" min={0} max={CINQUILLO_SCORE_MAX_HAND} value={typed[index]}
                  onChange={(event) => setDrafts((current) => { const next = [...current]; next[index] = event.target.value; return next })} />
              </label>
            )}
          </article>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        {winner === null && <button className="button primary" type="button" onClick={record}>{t.record}</button>}
        {winner !== null && <button className="button primary" type="button" onClick={() => start(game.players, game.target)}>{t.rematch}</button>}
        {winner !== null && (
          <ShareResultButton
            language={language}
            title={t.title}
            subtitle={t.winner(game.players[winner])}
            rows={game.players.map((player, index) => ({ name: player, value: String(totals[index]), winner: index === winner }))}
          />
        )}
        {game.hands.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoCinquilloHand(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {game.hands.length > 0 && (
        <details className="counter-history">
          <summary>{t.history}</summary>
          <ol>
            {game.hands.map((hand, index) => <li key={index}>{t.hand(index + 1)}: {hand.join(' – ')}</li>)}
          </ol>
        </details>
      )}
    </div>
  )
}
