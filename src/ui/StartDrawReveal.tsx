import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { Language } from './language'

const copy = {
  es: {
    starter: 'Sorteo de quién empieza',
    button: 'Sorteo del botón',
    starterWins: (name: string) => `Empieza ${name}`,
    buttonWins: (name: string) => `${name} se queda el botón`,
    hint: 'Cada uno saca una carta: gana la más alta.',
    play: '¡A jugar!',
  },
  en: {
    starter: 'Draw for who starts',
    button: 'Draw for the button',
    starterWins: (name: string) => `${name} starts`,
    buttonWins: (name: string) => `${name} gets the button`,
    hint: 'Everyone draws a card: the highest wins.',
    play: 'Let’s play!',
  },
  it: {
    starter: 'Sorteggio di chi inizia',
    button: 'Sorteggio del bottone',
    starterWins: (name: string) => `Inizia ${name}`,
    buttonWins: (name: string) => `Il bottone va a ${name}`,
    hint: 'Ognuno pesca una carta: vince la più alta.',
    play: 'Si gioca!',
  },
  eu: {
    starter: 'Nork hasten duen zozketa',
    button: 'Botoiaren zozketa',
    starterWins: (name: string) => `${name}(e)k hasten du`,
    buttonWins: (name: string) => `Botoia ${name}(r)entzat`,
    hint: 'Bakoitzak karta bat ateratzen du: altuenak irabazten du.',
    play: 'Jokatu dezagun!',
  },
} as const

/** Pausa entre carta y carta al descubrirlas, y tiempo hasta que se cierra sola. */
const STEP_MS = 450
const AUTO_CLOSE_MS = 7000

function alreadyShown(key: string): boolean {
  try {
    return window.sessionStorage.getItem(`card-games:draw:${key}`) === '1'
  } catch {
    return false
  }
}

function rememberShown(key: string) {
  try {
    window.sessionStorage.setItem(`card-games:draw:${key}`, '1')
  } catch {
    // Sin almacenamiento, como mucho se vuelve a ver al recargar.
  }
}

type Props<C> = {
  /** Identifica el sorteo (sala y partida): se enseña una sola vez. */
  showKey: string
  kind: 'starter' | 'button'
  draw: { playerId: string; card: C }[]
  winnerId: string
  nameOf: (id: string) => string
  renderCard: (card: C) => ReactNode
  language: Language
}

/**
 * Sorteo al empezar la partida: las cartas de cada jugador se descubren una tras otra y se destaca quién gana. Se cierra
 * con el botón o sola al rato.
 */
export function StartDrawReveal<C>({ showKey, kind, draw, winnerId, nameOf, renderCard, language }: Props<C>) {
  const t = copy[language]
  const [open, setOpen] = useState(() => !alreadyShown(showKey))

  useEffect(() => {
    if (!open) return
    rememberShown(showKey)
    const timer = window.setTimeout(() => setOpen(false), AUTO_CLOSE_MS + draw.length * STEP_MS)
    return () => window.clearTimeout(timer)
  }, [open, showKey, draw.length])

  if (!open) return null
  const winner = nameOf(winnerId)
  return (
    <div className="pass-device start-draw" role="dialog" aria-modal="true" aria-labelledby="start-draw-title">
      <div className="pass-device-card">
        <h2 id="start-draw-title">{kind === 'starter' ? t.starter : t.button}</h2>
        <p>{t.hint}</p>
        <ul className="start-draw-cards">
          {draw.map((item, index) => (
            <li
              key={item.playerId}
              className={item.playerId === winnerId ? 'is-winner' : undefined}
              style={{ '--draw-delay': `${index * STEP_MS}ms` } as CSSProperties}
            >
              <span className="start-draw-card">{renderCard(item.card)}</span>
              <span>{nameOf(item.playerId)}</span>
            </li>
          ))}
        </ul>
        <p className="start-draw-result" style={{ '--draw-delay': `${draw.length * STEP_MS}ms` } as CSSProperties} role="status">
          {kind === 'starter' ? t.starterWins(winner) : t.buttonWins(winner)}
        </p>
        <button className="button primary" type="button" autoFocus onClick={() => setOpen(false)}>{t.play}</button>
      </div>
    </div>
  )
}
