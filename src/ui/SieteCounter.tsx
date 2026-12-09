import { useEffect, useState } from 'react'
import { SIETE_MAX_PLAYERS, SIETE_MIN_PLAYERS, type SieteOutcome } from '../domain/sieteYMedio'
import {
  createSieteScore,
  recordSieteHand,
  SIETE_OUTCOMES,
  SIETE_SCORE_MAX_NAME,
  sieteScoreTotals,
  sieteScoreWinners,
  undoSieteHand,
  type SieteScoreError,
  type SieteScoreGame,
  type SieteScoreResult,
} from '../domain/sieteScore'
import { CLASSIC_SIETE_Y_MEDIO, type SieteYMedioVariants } from '../domain/variants'
import { loadSieteScore, saveSieteScore } from '../infrastructure/storage/sieteScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'
import { sieteCopy } from './SieteTable'
import { VariantsPanel } from './VariantsPanel'

const copy = {
  es: {
    eyebrow: 'Contadores · Siete y medio',
    title: 'Marcador de Siete y medio',
    intro: 'Jugáis con una baraja de verdad y alguien de la mesa hace de banca (no puntúa). Al acabar cada mano, marcad cómo le fue a cada jugador: pierde, gana (+1) o siete y medio (+2).',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    start: 'Empezar partida',
    hand: (number: number, total: number) => `Mano ${number} de ${total}`,
    resultOf: (name: string) => `Resultado de ${name}`,
    record: 'Apuntar mano',
    undo: 'Deshacer la última mano',
    history: 'Manos jugadas',
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': `Hacen falta de ${SIETE_MIN_PLAYERS} a ${SIETE_MAX_PLAYERS} jugadores, sin contar la banca.`,
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-result': 'Falta el resultado de algún jugador.',
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay ninguna mano que deshacer.',
    } satisfies Record<SieteScoreError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Seven and a half',
    title: 'Seven and a half scorekeeper',
    intro: 'You play with a real deck and someone at the table is the bank (they do not score). After each hand, mark how each player did: loses, wins (+1) or seven and a half (+2).',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    start: 'Start game',
    hand: (number: number, total: number) => `Hand ${number} of ${total}`,
    resultOf: (name: string) => `${name}'s result`,
    record: 'Record hand',
    undo: 'Undo the last hand',
    history: 'Hands played',
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': `You need ${SIETE_MIN_PLAYERS} to ${SIETE_MAX_PLAYERS} players, not counting the bank.`,
      'empty-name': 'Every player needs a name.',
      'invalid-result': 'Some player’s result is missing.',
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is no hand to undo.',
    } satisfies Record<SieteScoreError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Sette e mezzo',
    title: 'Segnapunti del Sette e mezzo',
    intro: 'Giocate con un mazzo vero e qualcuno del tavolo fa da banco (non segna punti). Alla fine di ogni mano segnate com’è andata a ogni giocatore: perde, vince (+1) o sette e mezzo (+2).',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    start: 'Inizia la partita',
    hand: (number: number, total: number) => `Mano ${number} di ${total}`,
    resultOf: (name: string) => `Risultato di ${name}`,
    record: 'Segna la mano',
    undo: 'Annulla l’ultima mano',
    history: 'Mani giocate',
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': `Servono da ${SIETE_MIN_PLAYERS} a ${SIETE_MAX_PLAYERS} giocatori, senza contare il banco.`,
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-result': 'Manca il risultato di qualche giocatore.',
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è nessuna mano da annullare.',
    } satisfies Record<SieteScoreError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Zazpi eta erdi',
    title: 'Zazpi eta erdi markagailua',
    intro: 'Benetako sortarekin jokatzen duzue eta mahaiko norbait banka da (ez du puntuatzen). Esku bakoitzaren amaieran, markatu jokalari bakoitzari nola joan zaion: galdu (0), irabazi (+1) edo zazpi eta erdi (+2).',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    start: 'Hasi partida',
    hand: (number: number, total: number) => `${number}. eskua (${total}etik)`,
    resultOf: (name: string) => `${name}(r)en emaitza`,
    record: 'Idatzi eskua',
    undo: 'Desegin azken eskua',
    history: 'Jokatutako eskuak',
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': `${SIETE_MIN_PLAYERS}etik ${SIETE_MAX_PLAYERS}ra jokalari behar dira, banka kontatu gabe.`,
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-result': 'Jokalariren baten emaitza falta da.',
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko eskurik.',
    } satisfies Record<SieteScoreError, string>,
  },
} as const

/** Marcador del Siete y medio con cartas reales: cómo le fue a cada jugador contra la banca en cada mano. */
export function SieteCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const s = sieteCopy[language]
  const [game, setGame] = useState<SieteScoreGame | null>(loadSieteScore)
  const [names, setNames] = useState<string[]>([defaultName ?? ''])
  const [variants, setVariants] = useState<SieteYMedioVariants>(CLASSIC_SIETE_Y_MEDIO)
  const [drafts, setDrafts] = useState<(SieteOutcome | null)[]>([])
  const [error, setError] = useState<SieteScoreError | null>(null)

  useEffect(() => saveSieteScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: SieteScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setGame(result.game)
    setDrafts([])
  }
  const start = (playerNames: string[], hands = variants.hands) => {
    apply(createSieteScore(playerNames.map((name, index) => name.trim() || t.defaultName(index + 1)), hands))
  }

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="sieteymedio" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`siete-score-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`siete-score-${index}`} value={name} maxLength={SIETE_SCORE_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 0 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {names.length < SIETE_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <VariantsPanel game="sieteymedio" language={language} value={variants} onChange={setVariants} fields="scoreboard" presets={null} />
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start(names)}>{t.start}</button>
      </div>
    )
  }

  const totals = sieteScoreTotals(game)
  const winners = sieteScoreWinners(game)
  const finished = winners.length > 0
  const winnerNames = winners.map((index) => game.players[index]).join(s.and)
  const title = winners.length === 1 ? s.winner(winnerNames) : s.winners(winnerNames)
  const record = () => {
    if (game.players.some((_, index) => !drafts[index])) {
      setError('invalid-result')
      return
    }
    apply(recordSieteHand(game, drafts as SieteOutcome[]))
  }

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{finished ? title : t.hand(game.results.length + 1, game.hands)}</h1>
      <div className="counter-grid">
        {game.players.map((player, index) => (
          <article className={`counter-card${winners.includes(index) ? ' is-winner' : ''}`} key={index}>
            <h2>{player}</h2>
            <p className="counter-total"><span>{s.points(totals[index])}</span> <strong>{totals[index]}</strong></p>
            {!finished && (
              <fieldset className="variants-choice">
                <legend>{t.resultOf(player)}</legend>
                {SIETE_OUTCOMES.map((outcome) => (
                  <label key={outcome} className="variants-chip">
                    <input type="radio" name={`siete-result-${index}`} checked={drafts[index] === outcome}
                      onChange={() => setDrafts((current) => { const next = [...current]; next[index] = outcome; return next })} />
                    <span>{s.outcomes[outcome]}</span>
                  </label>
                ))}
              </fieldset>
            )}
          </article>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        {!finished && <button className="button primary" type="button" onClick={record}>{t.record}</button>}
        {finished && <button className="button primary" type="button" onClick={() => start(game.players, game.hands)}>{t.rematch}</button>}
        {finished && (
          <ShareResultButton
            language={language}
            title={t.title}
            subtitle={title}
            rows={game.players.map((player, index) => ({ name: player, value: String(totals[index]), winner: winners.includes(index) }))}
          />
        )}
        {game.results.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoSieteHand(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {game.results.length > 0 && (
        <details className="counter-history">
          <summary>{t.history}</summary>
          <ol>
            {game.results.map((hand, index) => (
              <li key={index}>{hand.map((outcome, player) => `${game.players[player]}: ${s.outcomes[outcome]}`).join(' · ')}</li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
