import { useEffect, useState } from 'react'
import { BRISCA_MAX_PLAYERS, BRISCA_MIN_PLAYERS, BRISCA_TOTAL_POINTS } from '../domain/brisca'
import {
  BRISCA_SCORE_MAX_NAME,
  briscaHandsWon,
  briscaScoreWinner,
  createBriscaScore,
  recordBriscaHand,
  undoBriscaHand,
  type BriscaScoreError,
  type BriscaScoreGame,
  type BriscaScoreResult,
} from '../domain/briscaScore'
import { CLASSIC_BRISCA, type BriscaVariants } from '../domain/variants'
import { loadBriscaScore, saveBriscaScore } from '../infrastructure/storage/briscaScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'
import { VariantsPanel } from './VariantsPanel'

const copy = {
  es: {
    eyebrow: 'Contadores · Brisca',
    title: 'Marcador de Brisca',
    intro: 'Jugáis con una baraja de verdad: al acabar cada mano, apuntad los puntos de cada uno (suman 120). Con 4 jugadores, por parejas: el 1 con el 3 y el 2 con el 4.',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    start: 'Empezar partida',
    hand: (number: number) => `Mano ${number}`,
    handsWon: (count: number, needed: number) => `${count} de ${needed} manos`,
    pointsOf: (name: string) => `Puntos de ${name}`,
    rest: (name: string, points: number) => `${name}: ${points} (lo que falta hasta 120)`,
    record: 'Apuntar mano',
    undo: 'Deshacer la última mano',
    history: 'Manos jugadas',
    tie: 'empate',
    winnerOf: (name: string) => `gana ${name}`,
    winner: (name: string) => `¡${name} gana la partida!`,
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': `Hacen falta de ${BRISCA_MIN_PLAYERS} a ${BRISCA_MAX_PLAYERS} jugadores.`,
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-points': 'Los puntos van de 0 a 120.',
      'wrong-total': 'Los puntos de la mano tienen que sumar 120.',
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay ninguna mano que deshacer.',
    } satisfies Record<BriscaScoreError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Brisca',
    title: 'Brisca scorekeeper',
    intro: 'You play with a real deck: after each hand, enter everyone’s points (they add up to 120). With 4 players, in pairs: 1 with 3 and 2 with 4.',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    start: 'Start game',
    hand: (number: number) => `Hand ${number}`,
    handsWon: (count: number, needed: number) => `${count} of ${needed} hands`,
    pointsOf: (name: string) => `${name}'s points`,
    rest: (name: string, points: number) => `${name}: ${points} (what is left up to 120)`,
    record: 'Record hand',
    undo: 'Undo the last hand',
    history: 'Hands played',
    tie: 'draw',
    winnerOf: (name: string) => `${name} wins`,
    winner: (name: string) => `${name} wins the match!`,
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': `You need ${BRISCA_MIN_PLAYERS} to ${BRISCA_MAX_PLAYERS} players.`,
      'empty-name': 'Every player needs a name.',
      'invalid-points': 'Points go from 0 to 120.',
      'wrong-total': 'The hand’s points must add up to 120.',
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is no hand to undo.',
    } satisfies Record<BriscaScoreError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Briscola',
    title: 'Segnapunti della Briscola',
    intro: 'Giocate con un mazzo vero: alla fine di ogni mano segnate i punti di ognuno (fanno 120). In 4, a coppie: l’1 con il 3 e il 2 con il 4.',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    start: 'Inizia la partita',
    hand: (number: number) => `Mano ${number}`,
    handsWon: (count: number, needed: number) => `${count} di ${needed} mani`,
    pointsOf: (name: string) => `Punti di ${name}`,
    rest: (name: string, points: number) => `${name}: ${points} (quel che manca a 120)`,
    record: 'Segna la mano',
    undo: 'Annulla l’ultima mano',
    history: 'Mani giocate',
    tie: 'pareggio',
    winnerOf: (name: string) => `vince ${name}`,
    winner: (name: string) => `${name} vince la partita!`,
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': `Servono da ${BRISCA_MIN_PLAYERS} a ${BRISCA_MAX_PLAYERS} giocatori.`,
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-points': 'I punti vanno da 0 a 120.',
      'wrong-total': 'I punti della mano devono fare 120.',
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è nessuna mano da annullare.',
    } satisfies Record<BriscaScoreError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Brisca',
    title: 'Brisca-markagailua',
    intro: 'Benetako sortarekin jokatzen duzue: esku bakoitzaren amaieran, idatzi bakoitzaren puntuak (120 egiten dute). 4 jokalarirekin, bikoteka: 1a 3arekin eta 2a 4arekin.',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    start: 'Hasi partida',
    hand: (number: number) => `${number}. eskua`,
    handsWon: (count: number, needed: number) => `${count}/${needed} esku`,
    pointsOf: (name: string) => `${name}(r)en puntuak`,
    rest: (name: string, points: number) => `${name}: ${points} (120ra arte falta dena)`,
    record: 'Idatzi eskua',
    undo: 'Desegin azken eskua',
    history: 'Jokatutako eskuak',
    tie: 'berdinketa',
    winnerOf: (name: string) => `${name}(e)k irabazi`,
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': `${BRISCA_MIN_PLAYERS}tik ${BRISCA_MAX_PLAYERS}ra jokalari behar dira.`,
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-points': 'Puntuak 0tik 120ra doaz.',
      'wrong-total': 'Eskuko puntuek 120 egin behar dute.',
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko eskurik.',
    } satisfies Record<BriscaScoreError, string>,
  },
} as const

const sideName = (side: string[], language: Language) => side.join({ es: ' y ', en: ' and ', it: ' e ', eu: ' eta ' }[language])

/** Marcador de la Brisca con cartas reales: puntos de cada mano y manos ganadas hasta la partida. */
export function BriscaCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<BriscaScoreGame | null>(loadBriscaScore)
  const [names, setNames] = useState<string[]>([defaultName ?? '', ''])
  const [variants, setVariants] = useState<BriscaVariants>(CLASSIC_BRISCA)
  const [drafts, setDrafts] = useState<string[]>([])
  const [error, setError] = useState<BriscaScoreError | null>(null)

  useEffect(() => saveBriscaScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: BriscaScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return false
    }
    setError(null)
    setGame(result.game)
    return true
  }
  const start = (playerNames: string[], bestOf = variants.bestOf) => {
    if (apply(createBriscaScore(playerNames.map((name, index) => name.trim() || t.defaultName(index + 1)), bestOf))) setDrafts([])
  }

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="brisca" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`brisca-score-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`brisca-score-${index}`} value={name} maxLength={BRISCA_SCORE_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
                {index > 1 && <button className="remove-player" type="button" onClick={() => setNames((current) => current.filter((_, position) => position !== index))}>{t.remove}</button>}
              </div>
            </div>
          ))}
          {names.length < BRISCA_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setNames((current) => [...current, ''])}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <VariantsPanel game="brisca" language={language} value={variants} onChange={setVariants} fields="scoreboard" presets={null} />
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start(names)}>{t.start}</button>
      </div>
    )
  }

  const won = briscaHandsWon(game)
  const needed = Math.floor(game.bestOf / 2) + 1
  const winner = briscaScoreWinner(game)
  // Orden de los asientos para la revancha: con parejas, alternas (1 y 3 contra 2 y 4).
  const players = game.sides[0].length === 2 ? [game.sides[0][0], game.sides[1][0], game.sides[0][1], game.sides[1][1]] : game.sides.flat()
  // Se escriben los puntos de todos menos el último bando, que se lleva lo que falta hasta 120.
  const typed = game.sides.slice(0, -1).map((_, index) => drafts[index] ?? '')
  const typedValues = typed.map((value) => Number(value))
  const rest = BRISCA_TOTAL_POINTS - typedValues.reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0)
  const record = () => {
    if (typed.some((value) => value.trim() === '' || !Number.isInteger(Number(value)))) {
      setError('invalid-points')
      return
    }
    if (apply(recordBriscaHand(game, [...typedValues, rest]))) setDrafts([])
  }
  const lastSide = game.sides.length - 1

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow}</p>
      <h1>{winner !== null ? t.winner(sideName(game.sides[winner], language)) : t.hand(game.hands.length + 1)}</h1>
      <div className="counter-grid">
        {game.sides.map((side, index) => (
          <article className={`counter-card${winner === index ? ' is-winner' : ''}`} key={index}>
            <h2>{sideName(side, language)}</h2>
            <p className="counter-total"><span>{t.handsWon(won[index], needed)}</span> <strong>{won[index]}</strong></p>
            {winner === null && index < lastSide && (
              <label className="counter-round" htmlFor={`brisca-points-${index}`}>
                {t.pointsOf(sideName(side, language))}
                <input id={`brisca-points-${index}`} type="number" inputMode="numeric" min={0} max={BRISCA_TOTAL_POINTS} value={typed[index]}
                  onChange={(event) => setDrafts((current) => { const next = [...current]; next[index] = event.target.value; return next })} />
              </label>
            )}
            {winner === null && index === lastSide && <p className="counter-rest" aria-live="polite">{t.rest(sideName(side, language), rest)}</p>}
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
        {game.hands.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoBriscaHand(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {game.hands.length > 0 && (
        <details className="counter-history">
          <summary>{t.history}</summary>
          <ol>
            {game.hands.map((hand, index) => (
              <li key={index}>
                {t.hand(index + 1)}: {hand.points.join(' – ')} · {hand.winner !== null ? t.winnerOf(sideName(game.sides[hand.winner], language)) : t.tie}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}
