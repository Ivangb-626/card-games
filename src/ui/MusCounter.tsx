import { useEffect, useId, useState } from 'react'
import {
  addMusStones,
  AMARRACO,
  createMusScore,
  MUS_BEST_OF,
  MUS_MAX_NAME,
  MUS_TARGETS,
  musTally,
  splitStones,
  undoMusEntry,
  winMusOrdago,
  type MusBestOf,
  type MusScoreError,
  type MusScoreGame,
  type MusScoreResult,
  type MusTarget,
} from '../domain/musScore'
import { loadMusScore, saveMusScore } from '../infrastructure/storage/musScoreStorage'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'

const copy = {
  es: {
    eyebrow: 'Contadores · Mus',
    title: 'Contador de Mus',
    intro: 'Para jugar con cartas reales: apuntad las piedras de cada pareja (o de cada jugador, a dos) según se van ganando. El juego es para quien llega antes a los tantos o gana un órdago, y la partida para quien gana más juegos.',
    name: (number: number) => `Nombre del jugador ${number}`,
    defaultName: (number: number) => `Jugador ${number}`,
    pairsHint: 'Con 4 jugadores, por parejas: el 1 con el 3 y el 2 con el 4.',
    addPair: 'Jugar por parejas (4)',
    removePair: 'Jugar a dos',
    target: 'Tantos por juego',
    targetOption: (points: number) => `A ${points}`,
    bestOf: 'Juegos (vacas)',
    bestOfOption: (games: number) => games === 1 ? 'Un juego' : `Al mejor de ${games}`,
    start: 'Empezar partida',
    game: (number: number) => `Juego ${number}`,
    stones: (stones: number, target: number) => `${stones} de ${target}`,
    split: (amarracos: number, loose: number) => `${amarracos} ${amarracos === 1 ? 'amarraco' : 'amarracos'} y ${loose} ${loose === 1 ? 'piedra' : 'piedras'}`,
    gamesWon: (count: number) => count === 1 ? '1 juego ganado' : `${count} juegos ganados`,
    addOne: (name: string) => `+1 piedra para ${name}`,
    addFive: (name: string) => `+1 amarraco (5) para ${name}`,
    ordago: (name: string) => `Órdago ganado por ${name}`,
    ordagoShort: 'Órdago',
    gameWonBy: (number: number, name: string) => `Juego ${number} para ${name}`,
    undo: 'Deshacer la última anotación',
    winner: (name: string) => `¡${name} gana la partida!`,
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    errors: {
      'player-count': 'Se juega a dos o por parejas (4 jugadores).',
      'empty-name': 'Cada jugador necesita un nombre.',
      'invalid-entry': 'Esa anotación no es válida.',
      'game-finished': 'La partida ya ha terminado.',
      'nothing-to-undo': 'No hay nada que deshacer.',
    } satisfies Record<MusScoreError, string>,
    and: ' y ',
  },
  en: {
    eyebrow: 'Scorekeepers · Mus',
    title: 'Mus counter',
    intro: 'For playing with real cards: record each pair’s stones (or each player’s, one against one) as they are won. A game goes to whoever reaches the target first or wins an órdago, and the match to whoever wins most games.',
    name: (number: number) => `Name of player ${number}`,
    defaultName: (number: number) => `Player ${number}`,
    pairsHint: 'With 4 players, in pairs: 1 with 3 and 2 with 4.',
    addPair: 'Play in pairs (4)',
    removePair: 'Play one against one',
    target: 'Points per game',
    targetOption: (points: number) => `To ${points}`,
    bestOf: 'Games',
    bestOfOption: (games: number) => games === 1 ? 'One game' : `Best of ${games}`,
    start: 'Start game',
    game: (number: number) => `Game ${number}`,
    stones: (stones: number, target: number) => `${stones} of ${target}`,
    split: (amarracos: number, loose: number) => `${amarracos} ${amarracos === 1 ? 'amarraco' : 'amarracos'} and ${loose} ${loose === 1 ? 'stone' : 'stones'}`,
    gamesWon: (count: number) => count === 1 ? '1 game won' : `${count} games won`,
    addOne: (name: string) => `+1 stone for ${name}`,
    addFive: (name: string) => `+1 amarraco (5) for ${name}`,
    ordago: (name: string) => `Órdago won by ${name}`,
    ordagoShort: 'Órdago',
    gameWonBy: (number: number, name: string) => `Game ${number} to ${name}`,
    undo: 'Undo the last entry',
    winner: (name: string) => `${name} wins the match!`,
    rematch: 'Rematch',
    newGame: 'New game',
    errors: {
      'player-count': 'Play one against one or in pairs (4 players).',
      'empty-name': 'Every player needs a name.',
      'invalid-entry': 'That entry is not valid.',
      'game-finished': 'The match is already over.',
      'nothing-to-undo': 'There is nothing to undo.',
    } satisfies Record<MusScoreError, string>,
    and: ' and ',
  },
  it: {
    eyebrow: 'Segnapunti · Mus',
    title: 'Segnapunti del Mus',
    intro: 'Per giocare con carte vere: segnate le pietre di ogni coppia (o di ogni giocatore, uno contro uno) man mano che si vincono. Il gioco va a chi arriva prima ai punti o vince un órdago, e la partita a chi vince più giochi.',
    name: (number: number) => `Nome del giocatore ${number}`,
    defaultName: (number: number) => `Giocatore ${number}`,
    pairsHint: 'In 4, a coppie: l’1 con il 3 e il 2 con il 4.',
    addPair: 'Gioca a coppie (4)',
    removePair: 'Gioca uno contro uno',
    target: 'Punti per gioco',
    targetOption: (points: number) => `A ${points}`,
    bestOf: 'Giochi',
    bestOfOption: (games: number) => games === 1 ? 'Un gioco' : `Al meglio di ${games}`,
    start: 'Inizia la partita',
    game: (number: number) => `Gioco ${number}`,
    stones: (stones: number, target: number) => `${stones} di ${target}`,
    split: (amarracos: number, loose: number) => `${amarracos} ${amarracos === 1 ? 'amarraco' : 'amarracos'} e ${loose} ${loose === 1 ? 'pietra' : 'pietre'}`,
    gamesWon: (count: number) => count === 1 ? '1 gioco vinto' : `${count} giochi vinti`,
    addOne: (name: string) => `+1 pietra per ${name}`,
    addFive: (name: string) => `+1 amarraco (5) per ${name}`,
    ordago: (name: string) => `Órdago vinto da ${name}`,
    ordagoShort: 'Órdago',
    gameWonBy: (number: number, name: string) => `Gioco ${number} a ${name}`,
    undo: 'Annulla l’ultima annotazione',
    winner: (name: string) => `${name} vince la partita!`,
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    errors: {
      'player-count': 'Si gioca uno contro uno o a coppie (4 giocatori).',
      'empty-name': 'Ogni giocatore ha bisogno di un nome.',
      'invalid-entry': 'Questa annotazione non è valida.',
      'game-finished': 'La partita è già finita.',
      'nothing-to-undo': 'Non c’è niente da annullare.',
    } satisfies Record<MusScoreError, string>,
    and: ' e ',
  },
  eu: {
    eyebrow: 'Kontagailuak · Mus',
    title: 'Mus-kontagailua',
    intro: 'Benetako kartekin jokatzeko: idatzi bikote bakoitzaren harriak (edo jokalari bakoitzarenak, bi bakarrik bazarete) irabazi ahala. Jokoa lehenik tantoetara iristen denarena edo hordago bat irabazten duenarena da, eta partida joko gehien irabazten duenarena.',
    name: (number: number) => `${number}. jokalariaren izena`,
    defaultName: (number: number) => `${number}. jokalaria`,
    pairsHint: '4 jokalarirekin, bikoteka: 1a 3arekin eta 2a 4arekin.',
    addPair: 'Bikoteka jokatu (4)',
    removePair: 'Bi bakarrik jokatu',
    target: 'Tantoak jokoko',
    targetOption: (points: number) => `${points}era`,
    bestOf: 'Jokoak',
    bestOfOption: (games: number) => games === 1 ? 'Joko bat' : `${games}etik onena`,
    start: 'Hasi partida',
    game: (number: number) => `${number}. jokoa`,
    stones: (stones: number, target: number) => `${stones}/${target}`,
    split: (amarracos: number, loose: number) => `${amarracos} hamarreko eta ${loose} harri`,
    gamesWon: (count: number) => `${count} joko irabazita`,
    addOne: (name: string) => `+1 harri ${name}(r)entzat`,
    addFive: (name: string) => `+1 hamarreko (5) ${name}(r)entzat`,
    ordago: (name: string) => `${name}(e)k irabazitako hordagoa`,
    ordagoShort: 'Hordagoa',
    gameWonBy: (number: number, name: string) => `${number}. jokoa ${name}(r)entzat`,
    undo: 'Desegin azken idazpena',
    winner: (name: string) => `${name}(e)k irabazi du partida!`,
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    errors: {
      'player-count': 'Bi bakarrik edo bikoteka (4 jokalari) jokatzen da.',
      'empty-name': 'Jokalari bakoitzak izen bat behar du.',
      'invalid-entry': 'Idazpen hori ez da baliozkoa.',
      'game-finished': 'Partida amaitu da jada.',
      'nothing-to-undo': 'Ez dago desegiteko ezer.',
    } satisfies Record<MusScoreError, string>,
    and: ' eta ',
  },
} as const

/** Contador de piedras del Mus para jugar con cartas reales. */
export function MusCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const id = useId()
  const [game, setGame] = useState<MusScoreGame | null>(loadMusScore)
  const [names, setNames] = useState<string[]>([defaultName ?? '', '', '', ''])
  const [target, setTarget] = useState<MusTarget>(40)
  const [bestOf, setBestOf] = useState<MusBestOf>(3)
  const [error, setError] = useState<MusScoreError | null>(null)

  useEffect(() => saveMusScore(game), [game])
  useEffect(() => {
    if (defaultName) setNames((current) => current[0] === '' ? [defaultName, ...current.slice(1)] : current)
  }, [defaultName])

  const apply = (result: MusScoreResult) => {
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setGame(result.game)
  }
  const sideName = (side: string[]) => side.join(t.and)

  if (!game) {
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <HowToPlay game="mus" language={language} />
        <fieldset className="local-people">
          {names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`${id}-mus-${index}`}>{t.name(index + 1)}</label>
              <div>
                <input id={`${id}-mus-${index}`} value={name} maxLength={MUS_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setNames((current) => current.map((item, position) => position === index ? event.target.value : item))} />
              </div>
            </div>
          ))}
          {names.length === 4 && <small>{t.pairsHint}</small>}
          <button className="add-player-button" type="button" onClick={() => setNames((current) => current.length === 4 ? current.slice(0, 2) : [...current, '', ''])}>
            {names.length === 4 ? t.removePair : t.addPair}
          </button>
        </fieldset>
        <div className="variants-options">
          <fieldset className="variants-choice">
            <legend>{t.target}</legend>
            {MUS_TARGETS.map((points) => (
              <label key={points} className="variants-chip">
                <input type="radio" name={`${id}-target`} checked={target === points} onChange={() => setTarget(points)} />
                <span>{t.targetOption(points)}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="variants-choice">
            <legend>{t.bestOf}</legend>
            {MUS_BEST_OF.map((games) => (
              <label key={games} className="variants-chip">
                <input type="radio" name={`${id}-best-of`} checked={bestOf === games} onChange={() => setBestOf(games)} />
                <span>{t.bestOfOption(games)}</span>
              </label>
            ))}
          </fieldset>
        </div>
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => apply(createMusScore(names.map((name, index) => name.trim() || t.defaultName(index + 1)), target, bestOf))}>{t.start}</button>
      </div>
    )
  }

  const tally = musTally(game)
  const finished = tally.winner !== null
  // Orden de los asientos para la revancha: con parejas, alternos (1 y 3 contra 2 y 4).
  const players = game.sides[0].length === 2 ? [game.sides[0][0], game.sides[1][0], game.sides[0][1], game.sides[1][1]] : game.sides.flat()

  return (
    <div className="digital-room-panel counter-panel">
      <p className="eyebrow">{t.eyebrow} · {t.bestOfOption(game.bestOf)} · {t.targetOption(game.target)}</p>
      <h1>{finished ? t.winner(sideName(game.sides[tally.winner!])) : t.game(tally.gameWinners.length + 1)}</h1>
      <div className="counter-grid">
        {game.sides.map((side, index) => {
          const { amarracos, loose } = splitStones(tally.stones[index])
          const name = sideName(side)
          return (
            <article className={`counter-card${tally.winner === index ? ' is-winner' : ''}`} key={index}>
              <h2>{name}</h2>
              <p className="counter-total"><span>{t.gamesWon(tally.gamesWon[index])}</span> <strong>{tally.gamesWon[index]}</strong></p>
              {!finished && (
                <>
                  <p className="mus-stones" aria-live="polite"><strong>{t.stones(tally.stones[index], game.target)}</strong> <small>{t.split(amarracos, loose)}</small></p>
                  <div className="mus-buttons">
                    <button className="button secondary" type="button" aria-label={t.addOne(name)} onClick={() => apply(addMusStones(game, index, 1))}>+1</button>
                    <button className="button secondary" type="button" aria-label={t.addFive(name)} onClick={() => apply(addMusStones(game, index, AMARRACO))}>+{AMARRACO}</button>
                    <button className="button secondary" type="button" aria-label={t.ordago(name)} onClick={() => apply(winMusOrdago(game, index))}>{t.ordagoShort}</button>
                  </div>
                </>
              )}
            </article>
          )
        })}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        {finished && <button className="button primary" type="button" onClick={() => apply(createMusScore(players, game.target, game.bestOf))}>{t.rematch}</button>}
        {finished && (
          <ShareResultButton
            language={language}
            title={t.title}
            subtitle={t.winner(sideName(game.sides[tally.winner!]))}
            rows={game.sides.map((side, index) => ({ name: sideName(side), value: String(tally.gamesWon[index]), winner: index === tally.winner }))}
          />
        )}
        {game.entries.length > 0 && <button className="button secondary" type="button" onClick={() => apply(undoMusEntry(game))}>{t.undo}</button>}
        <button className="button secondary" type="button" onClick={() => { setGame(null); setError(null) }}>{t.newGame}</button>
      </div>
      {tally.gameWinners.length > 0 && (
        <details className="counter-history">
          <summary>{t.bestOf}</summary>
          <ol>
            {tally.gameWinners.map((winner, index) => <li key={index}>{t.gameWonBy(index + 1, sideName(game.sides[winner]))}</li>)}
          </ol>
        </details>
      )}
    </div>
  )
}
