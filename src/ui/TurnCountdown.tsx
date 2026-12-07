import { useEffect, useState } from 'react'
import type { Language } from './language'

const copy = {
  es: { left: (seconds: number) => `${seconds} s`, label: (seconds: number) => `Quedan ${seconds} segundos de turno` },
  en: { left: (seconds: number) => `${seconds} s`, label: (seconds: number) => `${seconds} seconds left in the turn` },
  it: { left: (seconds: number) => `${seconds} s`, label: (seconds: number) => `Restano ${seconds} secondi del turno` },
  eu: { left: (seconds: number) => `${seconds} s`, label: (seconds: number) => `Txandako ${seconds} segundo geratzen dira` },
} as const

/** Cada cuánto se insiste al servidor cuando el tiempo se ha agotado y todavía no ha jugado la máquina. */
const EXPIRED_RETRY_MS = 2000

/**
 * Segundos que quedan del turno (con temporizador), o `null` sin temporizador o sin turno. Con el tiempo agotado,
 * llama a `onExpired` y vuelve a hacerlo cada poco mientras el turno siga igual (por si el reloj del servidor va detrás).
 */
export function useTurnCountdown(startedAt: number | null, seconds: number, onExpired: () => void): number | null {
  const [now, setNow] = useState(() => Date.now())
  const active = startedAt !== null && seconds > 0
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [active, startedAt])
  const left = active ? Math.max(0, Math.ceil((startedAt + seconds * 1000 - now) / 1000)) : null
  const expired = left === 0
  useEffect(() => {
    if (!expired) return
    onExpired()
    const timer = window.setInterval(onExpired, EXPIRED_RETRY_MS)
    return () => window.clearInterval(timer)
  }, [expired, startedAt])
  return left
}

/** Cuenta atrás visible del turno; se pone en rojo en los últimos 10 segundos. */
export function TurnCountdown({ left, language }: { left: number | null; language: Language }) {
  if (left === null) return null
  const t = copy[language]
  return <span className={`turn-countdown${left <= 10 ? ' is-urgent' : ''}`} role="timer" aria-label={t.label(left)}>{t.left(left)}</span>
}
