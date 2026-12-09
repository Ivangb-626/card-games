import { useEffect, useState } from 'react'
import { ESCOBA_MAX_PLAYERS, ESCOBA_MIN_PLAYERS } from '../domain/escoba'
import {
  createEscobaScore,
  ESCOBA_SCORE_MAX_HAND,
  ESCOBA_SCORE_MAX_NAME,
  escobaScoreTotals,
  escobaScoreWinner,
  recordEscobaHand,
  undoEscobaHand,
  type EscobaScoreError,
  type EscobaScoreGame,
  type EscobaScoreResult,
} from '../domain/escobaScore'
import { CLASSIC_ESCOBA, type EscobaVariants } from '../domain/variants'
import { loadEscobaScore, saveEscobaScore } from '../infrastructure/storage/escobaScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'
import { VariantsPanel } from './VariantsPanel'

const copy = {
  es: {
    eyebrow: 'Contadores · Escoba',
    title: 'Marcador de Escoba',
    intro: 'Jugáis con una baraja de verdad: al acabar cada mano, apuntad los puntos de cada uno (escobas, cartas, oros, el 7 de oros y los sietes). Con 4 jugadores, por parejas: el 1 con el 3 y el 2 con el 4.',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    start: 'Empezar partida',
    hand: (number: number) => `Mano ${number}`,
    total: (points: number, target: number) => `${points} de ${target} puntos`,
    pointsOf: (name: string) => `Puntos de ${name} en esta mano`,
    record: 'Apuntar mano',
    undo: 'Deshacer la última mano',
    history: 'Manos jugadas',
    winner: (name: string) => `¡${name} gana la partida!`,
    tied: 'Empate por encima del objetivo: se juega otra mano.',
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': `Hacen falta de ${ESCOBA_MIN_PLAYERS} a ${ESCOBA_MAX_PLAYERS} jugadores.`,
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-points': `Los puntos de una mano van de 0 a ${ESCOBA_SCORE_MAX_HAND}.`,
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay ninguna mano que deshacer.',
    } satisfies Record<EscobaScoreError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Escoba',
    title: 'Escoba scorekeeper',
    intro: 'You play with a real deck: after each hand, enter everyone’s points (sweeps, cards, coins, the 7 of coins and sevens). With 4 players, in pairs: 1 with 3 and 2 with 4.',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    start: 'Start game',
    hand: (number: number) => `Hand ${number}`,
    total: (points: number, target: number) => `${points} of ${target} points`,
    pointsOf: (name: string) => `${name}'s points this hand`,
    record: 'Record hand',
    undo: 'Undo the last hand',
    history: 'Hands played',
    winner: (name: string) => `${name} wins the match!`,
    tied: 'A tie above the target: play another hand.',
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': `You need ${ESCOBA_MIN_PLAYERS} to ${ESCOBA_MAX_PLAYERS} players.`,
      'empty-name': 'Every player needs a name.',
      'invalid-points': `A hand's points go from 0 to ${ESCOBA_SCORE_MAX_HAND}.`,
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is no hand to undo.',
    } satisfies Record<EscobaScoreError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Scopa del 15',
    title: 'Segnapunti della Scopa del 15',
    intro: 'Giocate con un mazzo vero: alla fine di ogni mano segnate i punti di ognuno (scope, carte, denari, il 7 di denari e i sette). In 4, a coppie: l’1 con il 3 e il 2 con il 4.',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    start: 'Inizia la partita',
    hand: (number: number) => `Mano ${number}`,
    total: (points: number, target: number) => `${points} di ${target} punti`,
    pointsOf: (name: string) => `Punti di ${name} in questa mano`,
    record: 'Segna la mano',
    undo: 'Annulla l’ultima mano',
    history: 'Mani giocate',
    winner: (name: string) => `${name} vince la partita!`,
    tied: 'Pareggio sopra l’obiettivo: si gioca un’altra mano.',
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': `Servono da ${ESCOBA_MIN_PLAYERS} a ${ESCOBA_MAX_PLAYERS} giocatori.`,
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-points': `I punti di una mano vanno da 0 a ${ESCOBA_SCORE_MAX_HAND}.`,
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è nessuna mano da annullare.',
    } satisfies Record<EscobaScoreError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Escoba',
    title: 'Escoba-markagailua',
    intro: 'Benetako sortarekin jokatzen duzue: esku bakoitzaren amaieran, idatzi bakoitzaren puntuak (escobak, kartak, urreak, urreetako 7a eta zazpikoak). 4 jokalarirekin, bikoteka: 1a 3arekin eta 2a 4arekin.',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    start: 'Hasi partida',
    hand: (number: number) => `${number}. eskua`,
    total: (points: number, target: number) => `${points}/${target} puntu`,
    pointsOf: (name: string) => `${name}(r)en puntuak esku honetan`,
    record: 'Idatzi eskua',
    undo: 'Desegin azken eskua',
    history: 'Jokatutako eskuak',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    tied: 'Berdinketa helburutik gora: beste esku bat jokatzen da.',
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': `${ESCOBA_MIN_PLAYERS}tik ${ESCOBA_MAX_PLAYERS}ra jokalari behar dira.`,
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-points': `Esku baten puntuak 0tik ${ESCOBA_SCORE_MAX_HAND}era doaz.`,
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko eskurik.',
    } satisfies Record<EscobaScoreError, string>,
  },
} as const

const sideName = (side: string[], language: Language) => side.join({ es: ' y ', en: ' and ', it: ' e ', eu: ' eta ' }[language])

/** Marcador de la Escoba con cartas reales: puntos de cada mano hasta el objetivo. */
export function EscobaCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<EscobaScoreGame | null>(loadEscobaScore)
  const [names, setNames] = useState<string[]>([defaultName ?? '', ''])
  const [variants, setVariants] = useState<EscobaVariants>(CLASSIC_ESCOBA)
  const [drafts, setDrafts] = useState<string[]>([])
  const [error, setError] = useState<EscobaScoreError | null>(null)

  useEffect(() => saveEscobaScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: EscobaScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setError(null)
    setGame(result.game)
    return true
  }
  const start = (playerNames: string[], target = variants.target) => {
    if (apply(createEscobaScore(playerNames.map((name, index) => name.trim() || t.defaultName(index + 1)), target))) setDrafts([])
  }

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="escoba" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`escoba-score-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`escoba-score-${index}`} value={name} maxLength={ESCOBA_SCORE_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 1 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {names.length < ESCOBA_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <VariantsPanel game="escoba" language={language} value={variants} onChange={setVariants} fields="scoreboard" presets={null} />
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start(names)}>{t.start}</button>
      </div>
    )
  }

  const totals = escobaScoreTotals(game)
  const winner = escobaScoreWinner(game)
  const tied = winner === null && Math.max(...totals) >= game.target
  // Orden de los asientos para la revancha: con parejas, alternas (1 y 3 contra 2 y 4).
  const players = game.sides[0].length === 2 ? [game.sides[0][0], game.sides[1][0], game.sides[0][1], game.sides[1][1]] : game.sides.flat()
  const typed = game.sides.map((_, index) => drafts[index] ?? '')
  const record = () => {
    // Un campo vacío cuenta como 0: lo normal es que algún bando no puntúe.
    const values = typed.map((value) => value.trim() === '' ? 0 : Number(value))
    if (apply(recordEscobaHand(game, values))) setDrafts([])
  }

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{winner !== null ? t.winner(sideName(game.sides[winner], language)) : t.hand(game.hands.length + 1)}</h1>
      {tied && <p className="counter-rest" role="status">{t.tied}</p>}
      <div className="counter-grid">
        {game.sides.map((side, index) => (
          <article className={`counter-card${winner === index ? ' is-winner' : ''}`} key={index}>
            <h2>{sideName(side, language)}</h2>
            <p className="counter-total"><span>{t.total(totals[index], game.target)}</span> <strong>{totals[index]}</strong></p>
            {winner === null && (
              <label className="counter-round" htmlFor={`escoba-points-${index}`}>
                {t.pointsOf(sideName(side, language))}
                <input id={`escoba-points-${index}`} type="number" inputMode="numeric" min={0} max={ESCOBA_SCORE_MAX_HAND} placeholder="0" value={typed[index]}
                  onChange={(event) => setDrafts((current) => { const next = [...current]; next[index] = event.target.value; return next })} />
              </label>
            )}
          </article>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        {winner === null && <button className="button primary" type="button" onClick={record}>{t.record}</button>}
        {winner !== null && <button className="button primary" type="button" onClick={() => start(players, game.target)}>{t.rematch}</button>}
        {winner !== null && (
          <ShareResultButton
            language={language}
            title={t.title}
            subtitle={t.winner(sideName(game.sides[winner], language))}
            rows={game.sides.map((side, index) => ({ name: sideName(side, language), value: String(totals[index]), winner: index === winner }))}
          />
        )}
        {game.hands.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoEscobaHand(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {game.hands.length > 0 && (
        <details className="counter-history">
          <summary>{t.history}</summary>
          <ol>
            {game.hands.map((hand, index) => (
              <li key={index}>{t.hand(index + 1)}: {hand.join(' – ')}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
