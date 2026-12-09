import { useEffect, useState } from 'react'
import type { ChinchonCard } from '../domain/chinchon'
import type { DigitalChinchonState } from '../domain/digitalChinchon'
import type { DigitalPokerState } from '../domain/digitalPoker'
import type { BriscaState } from '../domain/brisca'
import type { EscobaState } from '../domain/escoba'
import type { TuteState } from '../domain/tute'
import type { CinquilloState } from '../domain/cinquillo'
import { formatHalves, type SieteState } from '../domain/sieteYMedio'
import { sieteCopy } from './SieteTable'
import { briscaHint, chinchonHint, escobaHint, pokerHint, ratscrewHint, tuteHint, cinquilloHint, sieteHint } from '../domain/hints'
import { briscaSuitName } from './BriscaTable'
import type { RatscrewState } from '../domain/ratscrew'
import { cardName } from './DigitalChinchonRoom'
import type { Language } from './language'
import { learnCopy } from './learnCopy'

/**
 * Nombre de carta en mitad de una frase: «la sota de copas», no «Sota de copas». En castellano lleva su artículo (la
 * sota es la única femenina); en euskera el palo ya va delante.
 */
function inSentence(card: ChinchonCard, language: Language): string {
  const name = cardName(card, language)
  if (language === 'eu') return name
  const lower = name.charAt(0).toLocaleLowerCase(language) + name.slice(1)
  return language === 'es' ? `${card.rank === 10 ? 'la' : 'el'} ${lower}` : lower
}

/** Pista del Chinchón en palabras. */
export function chinchonHintText(state: DigitalChinchonState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = chinchonHint(state, playerId)
  switch (hint.type) {
    case 'draw-deck': return t.drawDeck(hint.top ? inSentence(hint.top, language) : null)
    case 'draw-discard': return t.drawDiscard(inSentence(hint.top, language))
    case 'discard': return t.discard(inSentence(hint.card, language), hint.loose, hint.firstLap)
    case 'close': return t.close(inSentence(hint.card, language))
    case 'lay-off': return t.layOff(inSentence(hint.card, language))
    case 'lay-off-ready': return t.layOffReady
    case 'wait': return t.wait
  }
}

/** Pista del póker en palabras: qué hacer y con qué probabilidad de ganar. */
export function pokerHintText(state: DigitalPokerState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = pokerHint(state, playerId)
  return hint.type === 'wait' ? t.wait : t.poker(hint.type, Math.round(hint.equity * 100), hint.toCall, hint.pot)
}

/** Pista del Egyptian Ratscrew en palabras. */
export function ratscrewHintText(state: RatscrewState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = ratscrewHint(state, playerId)
  return hint.type === 'slap' ? t.slap(hint.reason) : hint.type === 'play' ? t.play(hint.challenge) : t.ratscrewWait
}

/** Pista de la Brisca en palabras. */
export function briscaHintText(state: BriscaState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = briscaHint(state, playerId)
  if (hint.type === 'wait') return t.wait
  return t.brisca(hint.type, inSentence(hint.card, language), hint.type === 'swap-seven' ? 0 : hint.trickPoints)
}

/** Pista del Siete y medio en palabras. */
export function sieteHintText(state: SieteState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = sieteHint(state, playerId)
  return hint.type === 'wait' ? t.wait : t.siete(hint.type, formatHalves(hint.total, sieteCopy[language].half), hint.percent)
}

/** Pista del Cinquillo en palabras. */
export function cinquilloHintText(state: CinquilloState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = cinquilloHint(state, playerId)
  return hint.type === 'wait' ? t.wait : hint.type === 'pass' ? t.cinquilloPass : t.cinquillo(hint.type, inSentence(hint.card, language))
}

/** Pista del Tute en palabras: los cantes y, para jugar cartas, las mismas frases que en la Brisca. */
export function tuteHintText(state: TuteState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = tuteHint(state, playerId)
  switch (hint.type) {
    case 'wait': return t.wait
    case 'tute': return t.tuteTute
    case 'sing': return t.tuteSing(briscaSuitName(hint.suit as 'oros', language), hint.points)
    case 'swap-seven': return t.brisca('swap-seven', inSentence(hint.card, language), 0)
    default: return t.brisca(hint.type, inSentence(hint.card, language), hint.trickPoints)
  }
}

/** Pista de la Escoba en palabras. */
export function escobaHintText(state: EscobaState, playerId: string, language: Language): string {
  const t = learnCopy[language].hints
  const hint = escobaHint(state, playerId)
  if (hint.type === 'wait') return t.wait
  return t.escoba(hint.type, inSentence(hint.card, language), hint.captured.map((card) => inSentence(card, language)).join(', '))
}

type Props = {
  language: Language
  /** Cambia con cada jugada: la pista anterior deja de valer y se borra. */
  resetKey: number | string
  compute: () => string
}

/** Botón «Pista» de la partida de prueba del modo «Aprender»: sugiere la jugada solo cuando se pide. */
export function PracticeHint({ language, resetKey, compute }: Props) {
  const t = learnCopy[language].hints
  const [hint, setHint] = useState<string | null>(null)
  useEffect(() => setHint(null), [resetKey])
  return (
    <section className="practice-hint" aria-label={t.label}>
      <p className="practice-hint-intro">{t.intro}</p>
      <button className="button secondary practice-hint-button" type="button" onClick={() => setHint(compute())}>
        <span aria-hidden="true">✦</span> {t.button}
      </button>
      <p className={hint ? 'practice-hint-text is-shown' : 'practice-hint-text'} role="status">{hint}</p>
    </section>
  )
}
