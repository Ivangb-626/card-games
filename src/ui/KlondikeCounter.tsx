import { useEffect, useState } from 'react'
import { emptyKlondikeScore, klondikeScoreTotals, readKlondikeScore, recordKlondike, undoKlondike, type KlondikeScoreGame } from '../domain/klondikeScore'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { klondikeTitle } from './LocalKlondike'
import { ShareResultButton } from './ShareResultButton'

const KEY = 'card-games-klondike-score'
const load = (): KlondikeScoreGame => { try { const raw = localStorage.getItem(KEY); return (raw ? readKlondikeScore(JSON.parse(raw)) : null) ?? emptyKlondikeScore() } catch { return emptyKlondikeScore() } }
const save = (game: KlondikeScoreGame) => { try { localStorage.setItem(KEY, JSON.stringify(game)) } catch { /* storage unavailable */ } }

const copy = {
  es: { intro: 'Juegas con una baraja real. Apunta cada partida como ganada o perdida y mira tus rachas.', won: 'Ganada', lost: 'Perdida', undo: 'Deshacer la última', reset: 'Borrar el registro', played: 'Partidas', wins: 'Ganadas', losses: 'Perdidas', streak: 'Racha actual', best: 'Mejor racha', percent: 'Victorias', history: 'Últimas partidas', share: 'Mi registro', confirm: '¿Borrar todo el registro?' },
  en: { intro: 'You play with a real deck. Record each game as won or lost and follow your streaks.', won: 'Won', lost: 'Lost', undo: 'Undo the last one', reset: 'Clear the record', played: 'Games', wins: 'Won', losses: 'Lost', streak: 'Current streak', best: 'Best streak', percent: 'Win rate', history: 'Latest games', share: 'My record', confirm: 'Clear the whole record?' },
  it: { intro: 'Giochi con un mazzo vero. Segna ogni partita come vinta o persa e segui le tue serie.', won: 'Vinta', lost: 'Persa', undo: 'Annulla l’ultima', reset: 'Cancella il registro', played: 'Partite', wins: 'Vinte', losses: 'Perse', streak: 'Serie attuale', best: 'Serie migliore', percent: 'Vittorie', history: 'Ultime partite', share: 'Il mio registro', confirm: 'Cancellare tutto il registro?' },
  eu: { intro: 'Benetako sortarekin jokatzen duzu. Markatu partida bakoitza irabazi edo galdu gisa eta jarraitu zure erreskadak.', won: 'Irabazia', lost: 'Galdua', undo: 'Desegin azkena', reset: 'Garbitu erregistroa', played: 'Partidak', wins: 'Irabaziak', losses: 'Galduak', streak: 'Uneko erreskada', best: 'Erreskada onena', percent: 'Garaipenak', history: 'Azken partidak', share: 'Nire erregistroa', confirm: 'Erregistro osoa garbitu?' },
} as const

export function KlondikeCounter({ language }: { language: Language; defaultName?: string }) {
  const t = copy[language]
  const [game, setGame] = useState<KlondikeScoreGame>(load)
  useEffect(() => save(game), [game])
  const totals = klondikeScoreTotals(game)
  return <div className="digital-room-panel counter-panel"><p className="eyebrow">Contadores · {klondikeTitle[language]}</p><h1>{klondikeTitle[language]}</h1><p>{t.intro}</p><HowToPlay game="klondike" language={language} />
    <div className="counter-grid"><article className="counter-card"><h2>{t.played}</h2><p className="counter-total"><strong>{totals.played}</strong></p></article><article className="counter-card"><h2>{t.wins}</h2><p className="counter-total"><strong>{totals.won}</strong> · {totals.percent}%</p></article><article className="counter-card"><h2>{t.losses}</h2><p className="counter-total"><strong>{totals.lost}</strong></p></article><article className="counter-card"><h2>{t.streak}</h2><p className="counter-total"><strong>{totals.streak}</strong> · {t.best}: {totals.best}</p></article></div>
    {game.results.length > 0 && <p className="brisca-note">{t.history}: {game.results.slice(-20).map((result) => result === 'won' ? '✓' : '✗').join(' ')}</p>}
    <div className="summary-actions"><button className="button primary" type="button" onClick={() => setGame(recordKlondike(game, 'won'))}>{t.won}</button><button className="button secondary" type="button" onClick={() => setGame(recordKlondike(game, 'lost'))}>{t.lost}</button>{game.results.length > 0 && <button className="button secondary" type="button" onClick={() => setGame(undoKlondike(game))}>{t.undo}</button>}{game.results.length > 0 && <ShareResultButton language={language} title={klondikeTitle[language]} subtitle={t.share} rows={[{ name: t.wins, value: `${totals.won}/${totals.played}`, winner: true }, { name: t.best, value: String(totals.best), winner: false }]} />}{game.results.length > 0 && <button className="button secondary" type="button" onClick={() => { if (window.confirm(t.confirm)) setGame(emptyKlondikeScore()) }}>{t.reset}</button>}</div></div>
}
