import { useEffect, useState } from 'react'
import { TUTE_MAX_PLAYERS, TUTE_MIN_PLAYERS } from '../domain/tute'
import {
  createTuteScore,
  recordTuteHand,
  recordTuteSong,
  TUTE_SCORE_MAX_HAND,
  TUTE_SCORE_MAX_NAME,
  tuteHandsWon,
  tuteScoreWinner,
  undoTuteHand,
  type TuteScoreError,
  type TuteScoreGame,
  type TuteScoreResult,
} from '../domain/tuteScore'
import { CLASSIC_TUTE, type TuteVariants } from '../domain/variants'
import { loadTuteScore, saveTuteScore } from '../infrastructure/storage/tuteScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'
import { VariantsPanel } from './VariantsPanel'

const copy = {
  es: {
    eyebrow: 'Contadores · Tute',
    title: 'Marcador de Tute',
    intro: 'Jugáis con una baraja de verdad: al acabar cada mano, apuntad los puntos de cada uno (cartas, cantes y 10 de últimas) o quién cantó tute. Con 4 jugadores, por parejas: el 1 con el 3 y el 2 con el 4.',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    start: 'Empezar partida',
    hand: (number: number) => `Mano ${number}`,
    handsWon: (count: number, needed: number) => `${count} de ${needed} manos`,
    pointsOf: (name: string) => `Puntos de ${name}`,
    record: 'Apuntar mano',
    sangTute: (name: string) => `${name} cantó tute`,
    undo: 'Deshacer la última mano',
    history: 'Manos jugadas',
    tie: 'empate',
    tute: 'tute',
    winnerOf: (name: string) => `gana ${name}`,
    winner: (name: string) => `¡${name} gana la partida!`,
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': `Hacen falta de ${TUTE_MIN_PLAYERS} a ${TUTE_MAX_PLAYERS} jugadores.`,
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-points': `Los puntos de una mano van de 0 a ${TUTE_SCORE_MAX_HAND}.`,
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay ninguna mano que deshacer.',
    } satisfies Record<TuteScoreError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Tute',
    title: 'Tute scorekeeper',
    intro: 'You play with a real deck: after each hand, enter everyone’s points (cards, declarations and 10 for the last trick) or who declared tute. With 4 players, in pairs: 1 with 3 and 2 with 4.',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    start: 'Start game',
    hand: (number: number) => `Hand ${number}`,
    handsWon: (count: number, needed: number) => `${count} of ${needed} hands`,
    pointsOf: (name: string) => `${name}'s points`,
    record: 'Record hand',
    sangTute: (name: string) => `${name} declared tute`,
    undo: 'Undo the last hand',
    history: 'Hands played',
    tie: 'draw',
    tute: 'tute',
    winnerOf: (name: string) => `${name} wins`,
    winner: (name: string) => `${name} wins the match!`,
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': `You need ${TUTE_MIN_PLAYERS} to ${TUTE_MAX_PLAYERS} players.`,
      'empty-name': 'Every player needs a name.',
      'invalid-points': `A hand's points go from 0 to ${TUTE_SCORE_MAX_HAND}.`,
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is no hand to undo.',
    } satisfies Record<TuteScoreError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Tute',
    title: 'Segnapunti del Tute',
    intro: 'Giocate con un mazzo vero: alla fine di ogni mano segnate i punti di ognuno (carte, accuse e 10 dell’ultima presa) o chi ha accusato il tute. In 4, a coppie: l’1 con il 3 e il 2 con il 4.',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    start: 'Inizia la partita',
    hand: (number: number) => `Mano ${number}`,
    handsWon: (count: number, needed: number) => `${count} di ${needed} mani`,
    pointsOf: (name: string) => `Punti di ${name}`,
    record: 'Segna la mano',
    sangTute: (name: string) => `${name} ha accusato il tute`,
    undo: 'Annulla l’ultima mano',
    history: 'Mani giocate',
    tie: 'pareggio',
    tute: 'tute',
    winnerOf: (name: string) => `vince ${name}`,
    winner: (name: string) => `${name} vince la partita!`,
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': `Servono da ${TUTE_MIN_PLAYERS} a ${TUTE_MAX_PLAYERS} giocatori.`,
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-points': `I punti di una mano vanno da 0 a ${TUTE_SCORE_MAX_HAND}.`,
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è nessuna mano da annullare.',
    } satisfies Record<TuteScoreError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Tute',
    title: 'Tute-markagailua',
    intro: 'Benetako sortarekin jokatzen duzue: esku bakoitzaren amaieran, idatzi bakoitzaren puntuak (kartak, kantuak eta azken bazaren 10ak) edo nork kantatu duen tutea. 4 jokalarirekin, bikoteka: 1a 3arekin eta 2a 4arekin.',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    start: 'Hasi partida',
    hand: (number: number) => `${number}. eskua`,
    handsWon: (count: number, needed: number) => `${count}/${needed} esku`,
    pointsOf: (name: string) => `${name}(r)en puntuak`,
    record: 'Idatzi eskua',
    sangTute: (name: string) => `${name}(e)k tutea kantatu du`,
    undo: 'Desegin azken eskua',
    history: 'Jokatutako eskuak',
    tie: 'berdinketa',
    tute: 'tutea',
    winnerOf: (name: string) => `${name}(e)k irabazi`,
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': `${TUTE_MIN_PLAYERS}tik ${TUTE_MAX_PLAYERS}ra jokalari behar dira.`,
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-points': `Esku baten puntuak 0tik ${TUTE_SCORE_MAX_HAND}era doaz.`,
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko eskurik.',
    } satisfies Record<TuteScoreError, string>,
  },
} as const

const sideName = (side: string[], language: Language) => side.join({ es: ' y ', en: ' and ', it: ' e ', eu: ' eta ' }[language])

/** Marcador del Tute con cartas reales: puntos de cada mano o quién cantó tute, y manos ganadas hasta la partida. */
export function TuteCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<TuteScoreGame | null>(loadTuteScore)
  const [names, setNames] = useState<string[]>([defaultName ?? '', ''])
  const [variants, setVariants] = useState<TuteVariants>(CLASSIC_TUTE)
  const [drafts, setDrafts] = useState<string[]>([])
  const [error, setError] = useState<TuteScoreError | null>(null)

  useEffect(() => saveTuteScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: TuteScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setError(null)
    setGame(result.game)
    setDrafts([])
    return true
  }
  const start = (playerNames: string[], bestOf = variants.bestOf) => {
    apply(createTuteScore(playerNames.map((name, index) => name.trim() || t.defaultName(index + 1)), bestOf))
  }

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="tute" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`tute-score-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`tute-score-${index}`} value={name} maxLength={TUTE_SCORE_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 1 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {names.length < TUTE_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <VariantsPanel game="tute" language={language} value={variants} onChange={setVariants} fields="scoreboard" presets={null} />
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start(names)}>{t.start}</button>
      </div>
    )
  }

  const won = tuteHandsWon(game)
  const needed = Math.floor(game.bestOf / 2) + 1
  const winner = tuteScoreWinner(game)
  // Orden de los asientos para la revancha: con parejas, alternas (1 y 3 contra 2 y 4).
  const players = game.sides[0].length === 2 ? [game.sides[0][0], game.sides[1][0], game.sides[0][1], game.sides[1][1]] : game.sides.flat()
  const typed = game.sides.map((_, index) => drafts[index] ?? '')
  const record = () => {
    if (typed.some((value) => value.trim() === '')) {
      setError('invalid-points')
      return
    }
    apply(recordTuteHand(game, typed.map(Number)))
  }

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{winner !== null ? t.winner(sideName(game.sides[winner], language)) : t.hand(game.hands.length + 1)}</h1>
      <div className="counter-grid">
        {game.sides.map((side, index) => (
          <article className={`counter-card${winner === index ? ' is-winner' : ''}`} key={index}>
            <h2>{sideName(side, language)}</h2>
            <p className="counter-total"><span>{t.handsWon(won[index], needed)}</span> <strong>{won[index]}</strong></p>
            {winner === null && (
              <>
                <label className="counter-round" htmlFor={`tute-points-${index}`}>
                  {t.pointsOf(sideName(side, language))}
                  <input id={`tute-points-${index}`} type="number" inputMode="numeric" min={0} max={TUTE_SCORE_MAX_HAND} value={typed[index]}
                    onChange={(event) => setDrafts((current) => { const next = [...current]; next[index] = event.target.value; return next })} />
                </label>
                <button className="text-button" type="button" onClick={() => apply(recordTuteSong(game, index))}>{t.sangTute(sideName(side, language))}</button>
              </>
            )}
          </article>
        ))}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        {winner === null && <button className="button primary" type="button" onClick={record}>{t.record}</button>}
        {winner !== null && <button className="button primary" type="button" onClick={() => start(players, game.bestOf)}>{t.rematch}</button>}
        {winner !== null && (
          <ShareResultButton
            language={language}
            title={t.title}
            subtitle={t.winner(sideName(game.sides[winner], language))}
            rows={game.sides.map((side, index) => ({ name: sideName(side, language), value: String(won[index]), winner: index === winner }))}
          />
        )}
        {game.hands.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoTuteHand(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {game.hands.length > 0 && (
        <details className="counter-history">
          <summary>{t.history}</summary>
          <ol>
            {game.hands.map((hand, index) => (
              <li key={index}>
                {t.hand(index + 1)}: {hand.tute !== undefined ? `${t.tute} · ${t.winnerOf(sideName(game.sides[hand.tute], language))}`
                  : `${hand.points.join(' – ')} · ${hand.winner !== null ? t.winnerOf(sideName(game.sides[hand.winner], language)) : t.tie}`}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
