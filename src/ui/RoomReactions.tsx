import { useEffect, useRef, useState } from 'react'
import { addReaction, availableReactions, REACTION_COOLDOWN_MS, visibleReactions, type Reaction } from '../domain/reactions'
import { joinReactionsInSupabase, type ReactionsChannel } from '../infrastructure/supabase/reactionsRepository'
import type { Language } from './language'

const copy = {
  es: {
    open: 'Reaccionar',
    close: 'Cerrar reacciones',
    label: 'Reacciones rápidas',
    send: (emoji: string) => `Reaccionar con ${emoji}`,
    more: 'Inicia sesión para tener más reacciones.',
    reacted: (name: string, emoji: string) => `${name} reacciona ${emoji}`,
  },
  en: {
    open: 'React',
    close: 'Close reactions',
    label: 'Quick reactions',
    send: (emoji: string) => `React with ${emoji}`,
    more: 'Sign in to get more reactions.',
    reacted: (name: string, emoji: string) => `${name} reacts ${emoji}`,
  },
  it: {
    open: 'Reagisci',
    close: 'Chiudi le reazioni',
    label: 'Reazioni rapide',
    send: (emoji: string) => `Reagisci con ${emoji}`,
    more: 'Accedi per avere più reazioni.',
    reacted: (name: string, emoji: string) => `${name} reagisce ${emoji}`,
  },
  eu: {
    open: 'Erreakzionatu',
    close: 'Itxi erreakzioak',
    label: 'Erreakzio azkarrak',
    send: (emoji: string) => `Erreakzionatu ${emoji} honekin`,
    more: 'Hasi saioa erreakzio gehiago izateko.',
    reacted: (name: string, emoji: string) => `${name}: ${emoji}`,
  },
} as const

/** Cada cuánto se recolocan las burbujas mientras hay alguna (por si la página se desplaza) y caducan. */
const TICK_MS = 250

type Props = {
  roomId: string
  memberId: string | null
  language: Language
  /** Con la sesión iniciada hay más reacciones. */
  signedIn: boolean
  nameOf: (id: string) => string
}

/**
 * Reacciones rápidas de una sala: una barra para enviar emojis predefinidos y una burbuja de unos segundos sobre el
 * asiento de quien reacciona. Los asientos de cada mesa se marcan con `data-reaction-seat`. Nada se guarda.
 */
export function RoomReactions({ roomId, memberId, language, signedIn, nameOf }: Props) {
  const t = copy[language]
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [open, setOpen] = useState(false)
  const [, setTick] = useState(0)
  const channel = useRef<ReactionsChannel | null>(null)
  const lastSent = useRef(0)

  useEffect(() => {
    // Se cuenta desde que llega a este dispositivo: así no influyen los relojes de los demás.
    const joined = joinReactionsInSupabase(roomId, (reaction) =>
      setReactions((current) => addReaction(visibleReactions(current, Date.now()), { ...reaction, at: Date.now() })))
    channel.current = joined
    return () => {
      joined?.leave()
      channel.current = null
    }
  }, [roomId])

  const showing = reactions.length > 0
  useEffect(() => {
    if (!showing) return
    const timer = window.setInterval(() => {
      setReactions((current) => visibleReactions(current, Date.now()))
      setTick((tick) => tick + 1)
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [showing])

  const send = (emoji: string) => {
    const at = Date.now()
    if (!memberId || at - lastSent.current < REACTION_COOLDOWN_MS) return
    lastSent.current = at
    channel.current?.send({ memberId, emoji, at })
  }

  return (
    <>
      {memberId && (
        <div className={`room-reactions${open ? ' is-open' : ''}`}>
          {open && (
            <div className="room-reactions-bar" role="group" aria-label={t.label}>
              {availableReactions(signedIn).map((emoji) => (
                <button key={emoji} className="room-reaction-button" type="button" aria-label={t.send(emoji)} onClick={() => send(emoji)}>{emoji}</button>
              ))}
              {!signedIn && <small className="room-reactions-more">{t.more}</small>}
            </div>
          )}
          <button className="room-reactions-toggle" type="button" aria-expanded={open} aria-label={open ? t.close : t.open} onClick={() => setOpen(!open)}>
            {open ? '×' : '☺'}
          </button>
        </div>
      )}
      {reactions.map((reaction) => {
        const seat = document.querySelector(`[data-reaction-seat="${reaction.memberId}"]`)
        if (!seat) return null
        const rect = seat.getBoundingClientRect()
        return (
          <span
            key={`${reaction.memberId}-${reaction.at}`}
            className="reaction-bubble"
            role="status"
            aria-label={t.reacted(nameOf(reaction.memberId), reaction.emoji)}
            style={{ left: rect.left + rect.width / 2, top: rect.top }}
          >
            {reaction.emoji}
          </span>
        )
      })}
    </>
  )
}
