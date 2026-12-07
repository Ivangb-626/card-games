import { useEffect, useState } from 'react'
import {
  adjustCounterPoints,
  closeCounterRound,
  COUNTER_MAX_NAME,
  COUNTER_MAX_PLAYERS,
  COUNTER_MAX_TITLE,
  COUNTER_MIN_PLAYERS,
  counterStandings,
  counterWinners,
  createCounter,
  endCounter,
  isCounterFinished,
  reopenLastCounterRound,
  setCounterPoints,
  type CounterError,
  type CounterGame,
  type CounterResult,
  type CounterSetup,
} from '../domain/genericCounter'
import { loadCounter, saveCounter } from '../infrastructure/storage/genericCounterStorage'
import { useKeepAwake } from './gameEffects'
import type { Language } from './language'
import { ShareResultButton } from './ShareResultButton'

const copy = {
  es: {
    eyebrow: 'Contadores · Contador de puntos',
    title: 'Contador de puntos',
    intro: 'Para cualquier juego con cartas reales (o sin ellas): apunta los puntos de cada ronda y la app lleva los totales.',
    gameName: 'A qué jugáis (opcional)',
    gamePlaceholder: 'Por ejemplo, Uno',
    players: 'Jugadores',
    playerName: (index: number) => `Nombre del jugador ${index}`,
    defaultName: (index: number) => `Jugador ${index}`,
    addPlayer: 'Añadir jugador',
    remove: 'Quitar',
    winner: 'Gana quien tenga',
    highest: 'Más puntos',
    lowest: 'Menos puntos',
    target: 'Meta (opcional)',
    targetHint: 'Cuando alguien llega a esta puntuación, la partida acaba. Vacío: sin meta, la acabáis cuando queráis.',
    negative: 'Admitir puntos negativos',
    start: 'Empezar',
    round: (round: number) => `Ronda ${round}`,
    total: 'Total',
    thisRound: 'Esta ronda',
    points: (name: string) => `Puntos de ${name} en esta ronda`,
    closeRound: 'Cerrar ronda',
    undoRound: 'Deshacer la última ronda',
    endGame: 'Acabar partida',
    history: 'Rondas',
    finished: 'Partida terminada',
    winners: (names: string[]) => names.length > 1 ? `Empatan ${names.join(' y ')}` : `Gana ${names[0]}`,
    rematch: 'Revancha',
    newGame: 'Nueva partida',
    goal: (target: number, highest: boolean) => `Meta: ${target} · gana quien tenga ${highest ? 'más' : 'menos'}`,
    noGoal: (highest: boolean) => `Sin meta · gana quien tenga ${highest ? 'más' : 'menos'}`,
    errors: {
      'player-count': `Hacen falta de ${COUNTER_MIN_PLAYERS} a ${COUNTER_MAX_PLAYERS} jugadores.`,
      'empty-name': 'Todos los jugadores necesitan nombre.',
      'duplicate-name': 'Hay dos jugadores con el mismo nombre.',
      'invalid-target': 'La meta tiene que ser un número distinto de 0.',
      'invalid-points': 'Esos puntos no valen (¿negativos sin admitirlos?).',
      'game-finished': 'La partida ya ha terminado.',
      'unknown-player': 'Ese jugador no está en la partida.',
      'no-points': 'Apunta los puntos de alguien antes de cerrar la ronda.',
    } satisfies Record<CounterError, string>,
  },
  en: {
    eyebrow: 'Scorekeepers · Score counter',
    title: 'Score counter',
    intro: 'For any game, with real cards or none: write down each round’s points and the app keeps the totals.',
    gameName: 'What are you playing (optional)',
    gamePlaceholder: 'For example, Uno',
    players: 'Players',
    playerName: (index: number) => `Name of player ${index}`,
    defaultName: (index: number) => `Player ${index}`,
    addPlayer: 'Add player',
    remove: 'Remove',
    winner: 'The winner has',
    highest: 'Most points',
    lowest: 'Fewest points',
    target: 'Goal (optional)',
    targetHint: 'When someone reaches this score, the game ends. Empty: no goal, you end it whenever you like.',
    negative: 'Allow negative points',
    start: 'Start',
    round: (round: number) => `Round ${round}`,
    total: 'Total',
    thisRound: 'This round',
    points: (name: string) => `${name}’s points this round`,
    closeRound: 'Close round',
    undoRound: 'Undo the last round',
    endGame: 'End game',
    history: 'Rounds',
    finished: 'Game over',
    winners: (names: string[]) => names.length > 1 ? `${names.join(' and ')} tie` : `${names[0]} wins`,
    rematch: 'Rematch',
    newGame: 'New game',
    goal: (target: number, highest: boolean) => `Goal: ${target} · ${highest ? 'most' : 'fewest'} points wins`,
    noGoal: (highest: boolean) => `No goal · ${highest ? 'most' : 'fewest'} points wins`,
    errors: {
      'player-count': `You need ${COUNTER_MIN_PLAYERS} to ${COUNTER_MAX_PLAYERS} players.`,
      'empty-name': 'Every player needs a name.',
      'duplicate-name': 'Two players have the same name.',
      'invalid-target': 'The goal must be a number other than 0.',
      'invalid-points': 'Those points are not valid (negative ones not allowed?).',
      'game-finished': 'The game is already over.',
      'unknown-player': 'That player is not in the game.',
      'no-points': 'Write down someone’s points before closing the round.',
    } satisfies Record<CounterError, string>,
  },
  it: {
    eyebrow: 'Segnapunti · Contapunti',
    title: 'Contapunti',
    intro: 'Per qualsiasi gioco, con carte vere o senza: annota i punti di ogni mano e l’app tiene i totali.',
    gameName: 'A cosa giocate (facoltativo)',
    gamePlaceholder: 'Per esempio, Uno',
    players: 'Giocatori',
    playerName: (index: number) => `Nome del giocatore ${index}`,
    defaultName: (index: number) => `Giocatore ${index}`,
    addPlayer: 'Aggiungi giocatore',
    remove: 'Togli',
    winner: 'Vince chi ha',
    highest: 'Più punti',
    lowest: 'Meno punti',
    target: 'Obiettivo (facoltativo)',
    targetHint: 'Quando qualcuno arriva a questo punteggio, la partita finisce. Vuoto: senza obiettivo, la finite quando volete.',
    negative: 'Ammetti punti negativi',
    start: 'Inizia',
    round: (round: number) => `Mano ${round}`,
    total: 'Totale',
    thisRound: 'Questa mano',
    points: (name: string) => `Punti di ${name} in questa mano`,
    closeRound: 'Chiudi la mano',
    undoRound: 'Annulla l’ultima mano',
    endGame: 'Termina la partita',
    history: 'Mani',
    finished: 'Partita finita',
    winners: (names: string[]) => names.length > 1 ? `Pareggiano ${names.join(' e ')}` : `Vince ${names[0]}`,
    rematch: 'Rivincita',
    newGame: 'Nuova partita',
    goal: (target: number, highest: boolean) => `Obiettivo: ${target} · vince chi ha ${highest ? 'più' : 'meno'} punti`,
    noGoal: (highest: boolean) => `Senza obiettivo · vince chi ha ${highest ? 'più' : 'meno'} punti`,
    errors: {
      'player-count': `Servono da ${COUNTER_MIN_PLAYERS} a ${COUNTER_MAX_PLAYERS} giocatori.`,
      'empty-name': 'Tutti i giocatori hanno bisogno di un nome.',
      'duplicate-name': 'Ci sono due giocatori con lo stesso nome.',
      'invalid-target': 'L’obiettivo deve essere un numero diverso da 0.',
      'invalid-points': 'Questi punti non valgono (negativi senza ammetterli?).',
      'game-finished': 'La partita è già finita.',
      'unknown-player': 'Questo giocatore non è nella partita.',
      'no-points': 'Annota i punti di qualcuno prima di chiudere la mano.',
    } satisfies Record<CounterError, string>,
  },
  eu: {
    eyebrow: 'Kontagailuak · Puntu-kontagailua',
    title: 'Puntu-kontagailua',
    intro: 'Edozein jokotarako, benetako kartekin edo gabe: idatzi txanda bakoitzeko puntuak eta aplikazioak guztizkoak eramango ditu.',
    gameName: 'Zertara jokatzen duzue (aukerakoa)',
    gamePlaceholder: 'Adibidez, Uno',
    players: 'Jokalariak',
    playerName: (index: number) => `${index}. jokalariaren izena`,
    defaultName: (index: number) => `${index}. jokalaria`,
    addPlayer: 'Gehitu jokalaria',
    remove: 'Kendu',
    winner: 'Irabazten du',
    highest: 'Puntu gehien dituenak',
    lowest: 'Puntu gutxien dituenak',
    target: 'Helburua (aukerakoa)',
    targetHint: 'Norbait puntuazio honetara iristean, partida amaitzen da. Hutsik: helbururik gabe, nahi duzuenean amaitzen duzue.',
    negative: 'Onartu puntu negatiboak',
    start: 'Hasi',
    round: (round: number) => `${round}. txanda`,
    total: 'Guztira',
    thisRound: 'Txanda honetan',
    points: (name: string) => `${name}(r)en puntuak txanda honetan`,
    closeRound: 'Itxi txanda',
    undoRound: 'Desegin azken txanda',
    endGame: 'Amaitu partida',
    history: 'Txandak',
    finished: 'Partida amaituta',
    winners: (names: string[]) => names.length > 1 ? `Berdinketa: ${names.join(' eta ')}` : `${names[0]}(e)k irabazi du`,
    rematch: 'Mendekua',
    newGame: 'Partida berria',
    goal: (target: number, highest: boolean) => `Helburua: ${target} · puntu ${highest ? 'gehien' : 'gutxien'} dituenak irabazten du`,
    noGoal: (highest: boolean) => `Helbururik gabe · puntu ${highest ? 'gehien' : 'gutxien'} dituenak irabazten du`,
    errors: {
      'player-count': `${COUNTER_MIN_PLAYERS}tik ${COUNTER_MAX_PLAYERS}ra jokalari behar dira.`,
      'empty-name': 'Jokalari guztiek izena behar dute.',
      'duplicate-name': 'Bi jokalarik izen bera dute.',
      'invalid-target': 'Helburuak 0 ez den zenbaki bat izan behar du.',
      'invalid-points': 'Puntu horiek ez dute balio (negatiboak onartu gabe?).',
      'game-finished': 'Partida amaituta dago jada.',
      'unknown-player': 'Jokalari hori ez dago partidan.',
      'no-points': 'Idatzi norbaiten puntuak txanda itxi aurretik.',
    } satisfies Record<CounterError, string>,
  },
} as const

const QUICK_STEPS = [-5, -1, 1, 5]

/** Contador de puntos para cualquier juego (Contadores). Se guarda en el dispositivo. */
export function GenericCounter({ language, defaultName }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<CounterGame | null>(() => loadCounter())
  const [setup, setSetup] = useState<CounterSetup>({ title: '', names: [defaultName ?? '', ''], winner: 'highest', target: null, allowNegative: false })
  const [targetDraft, setTargetDraft] = useState('')
  const [error, setError] = useState<CounterError | null>(null)
  useEffect(() => saveCounter(game), [game])
  useKeepAwake(game !== null && !isCounterFinished(game))

  const apply = (result: CounterResult) => {
    if (!result.ok) return setError(result.error)
    setError(null)
    setGame(result.game)
  }

  const start = (from: CounterSetup) => apply(createCounter({
    ...from,
    names: from.names.map((name, index) => name.trim() || t.defaultName(index + 1)),
  }))

  if (!game) {
    const targetValue = targetDraft.trim() === '' ? null : Number(targetDraft)
    return (
      <div className="digital-room-panel counter-panel">
        <p className="eyebrow">{t.eyebrow}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <div className="player-field">
          <label htmlFor="counter-title">{t.gameName}</label>
          <div><input id="counter-title" value={setup.title} maxLength={COUNTER_MAX_TITLE} placeholder={t.gamePlaceholder} onChange={(event) => setSetup({ ...setup, title: event.target.value })} /></div>
        </div>
        <fieldset className="local-people">
          <legend>{t.players}</legend>
          {setup.names.map((name, index) => (
            <div className="player-field" key={index}>
              <label htmlFor={`counter-player-${index}`}>{t.playerName(index + 1)}</label>
              <div>
                <input id={`counter-player-${index}`} value={name} maxLength={COUNTER_MAX_NAME} placeholder={t.defaultName(index + 1)}
                  onChange={(event) => setSetup({ ...setup, names: setup.names.map((item, position) => position === index ? event.target.value : item) })} />
                {setup.names.length > COUNTER_MIN_PLAYERS && (
                  <button className="remove-player" type="button" onClick={() => setSetup({ ...setup, names: setup.names.filter((_, position) => position !== index) })}>{t.remove}</button>
                )}
              </div>
            </div>
          ))}
          {setup.names.length < COUNTER_MAX_PLAYERS && (
            <button className="add-player-button" type="button" onClick={() => setSetup({ ...setup, names: [...setup.names, ''] })}><span aria-hidden="true">+</span> {t.addPlayer}</button>
          )}
        </fieldset>
        <fieldset className="variants-choice">
          <legend>{t.winner}</legend>
          {(['highest', 'lowest'] as const).map((rule) => (
            <label key={rule} className="variants-chip">
              <input type="radio" name="counter-winner" checked={setup.winner === rule} onChange={() => setSetup({ ...setup, winner: rule })} />
              <span>{rule === 'highest' ? t.highest : t.lowest}</span>
            </label>
          ))}
        </fieldset>
        <div className="player-field">
          <label htmlFor="counter-target">{t.target}</label>
          <div><input id="counter-target" type="number" inputMode="numeric" step={1} value={targetDraft} onChange={(event) => setTargetDraft(event.target.value)} /></div>
          <small className="variants-note">{t.targetHint}</small>
        </div>
        <label className="variants-toggle">
          <input type="checkbox" checked={setup.allowNegative} onChange={(event) => setSetup({ ...setup, allowNegative: event.target.checked })} />
          <span>{t.negative}</span>
        </label>
        {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
        <button className="button primary rs-start" type="button" onClick={() => start({ ...setup, target: targetValue !== null && Number.isFinite(targetValue) ? Math.trunc(targetValue) : null })}>{t.start}</button>
      </div>
    )
  }

  const finished = isCounterFinished(game)
  const highest = game.winner === 'highest'
  const header = (
    <>
      <p className="eyebrow">{game.title ? `${t.eyebrow} · ${game.title}` : t.eyebrow}</p>
      <p className="variants-summary">{game.target !== null ? t.goal(game.target, highest) : t.noGoal(highest)}</p>
    </>
  )

  if (finished) {
    const winners = counterWinners(game)
    const winnerIds = new Set(winners.map((player) => player.id))
    const standings = counterStandings(game)
    return (
      <div className="digital-room-panel game-summary-panel counter-panel">
        {header}
        <h1>{t.finished}</h1>
        <p className="summary-winner" role="status"><span aria-hidden="true">🏆</span> {t.winners(winners.map((player) => player.name))}</p>
        <ol className="summary-standings">
          {standings.map((player) => (
            <li key={player.id} className={winnerIds.has(player.id) ? 'is-winner' : undefined}>
              <strong>{player.name}</strong>
              <span>{game.scores[player.id]}</span>
            </li>
          ))}
        </ol>
        <CounterHistory game={game} language={language} />
        <div className="summary-actions">
          <button className="button primary" type="button" onClick={() => start({ title: game.title, names: game.players.map((player) => player.name), winner: game.winner, target: game.target, allowNegative: game.allowNegative })}>{t.rematch}</button>
          <ShareResultButton
            language={language}
            title={game.title ? `${t.title} · ${game.title}` : t.title}
            subtitle={t.winners(winners.map((player) => player.name))}
            rows={standings.map((player) => ({ name: player.name, value: String(game.scores[player.id]), winner: winnerIds.has(player.id) }))}
          />
          <button className="button secondary" type="button" onClick={() => setGame(null)}>{t.newGame}</button>
          {game.rounds.length > 0 && <button className="text-button" type="button" onClick={() => apply(reopenLastCounterRound(game))}>{t.undoRound}</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="digital-room-panel counter-panel">
      {header}
      <h1>{t.round(game.round)}</h1>
      <div className="counter-grid">
        {game.players.map((player) => {
          const points = game.roundScores[player.id]
          return (
            <article className="counter-card" key={player.id}>
              <h2>{player.name}</h2>
              <p className="counter-total"><span>{t.total}</span> <strong>{game.scores[player.id]}</strong></p>
              <label className="counter-round" htmlFor={`counter-points-${player.id}`}>
                <span>{t.thisRound}</span>
                <input
                  id={`counter-points-${player.id}`}
                  type="number"
                  inputMode="numeric"
                  step={1}
                  aria-label={t.points(player.name)}
                  value={points ?? ''}
                  onChange={(event) => apply(setCounterPoints(game, player.id, event.target.value === '' || event.target.value === '-' ? null : Math.trunc(Number(event.target.value))))}
                />
              </label>
              <div className="counter-steps">
                {QUICK_STEPS.map((step) => (
                  <button key={step} className="score-step" type="button" disabled={step < 0 && !game.allowNegative && (points ?? 0) <= 0}
                    onClick={() => apply(adjustCounterPoints(game, player.id, step))}>{step > 0 ? `+${step}` : step}</button>
                ))}
              </div>
            </article>
          )
        })}
      </div>
      {error && <p className="form-error" role="alert">{t.errors[error]}</p>}
      <div className="summary-actions">
        <button className="button primary" type="button" onClick={() => apply(closeCounterRound(game))}>{t.closeRound}</button>
        {game.rounds.length > 0 && <button className="button secondary" type="button" onClick={() => apply(reopenLastCounterRound(game))}>{t.undoRound}</button>}
        <button className="button secondary" type="button" onClick={() => setGame(endCounter(game))}>{t.endGame}</button>
      </div>
      <CounterHistory game={game} language={language} />
    </div>
  )
}

/** Puntos de cada ronda cerrada, en una tabla con desplazamiento horizontal si no cabe. */
function CounterHistory({ game, language }: { game: CounterGame; language: Language }) {
  const t = copy[language]
  if (game.rounds.length === 0) return null
  return (
    <details className="counter-history">
      <summary>{t.history} ({game.rounds.length})</summary>
      <div className="counter-history-scroll">
        <table>
          <thead>
            <tr><th scope="col">#</th>{game.players.map((player) => <th scope="col" key={player.id}>{player.name}</th>)}</tr>
          </thead>
          <tbody>
            {game.rounds.map((round) => (
              <tr key={round.round}>
                <th scope="row">{round.round}</th>
                {game.players.map((player) => <td key={player.id}>{round.points[player.id]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
