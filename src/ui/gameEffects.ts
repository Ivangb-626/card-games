import { useEffect, useRef } from 'react'
import { playSettings } from './playSettings'
import type { Language } from './language'

// Efectos de juego (Fase 10): sonidos sintetizados, avisos de turno y pantalla encendida. Todo respeta los ajustes
// de «Durante la partida» y falla en silencio si el navegador no lo admite.

export type GameSound = 'deal' | 'draw' | 'discard' | 'chips' | 'slap' | 'turn' | 'win'

/** Notas de cada sonido: frecuencia (Hz), inicio y duración (s), forma de onda y volumen. */
type Note = { frequency: number; start: number; duration: number; type: OscillatorType; volume: number }

const SOUNDS: Record<GameSound, Note[]> = {
  deal: [{ frequency: 420, start: 0, duration: 0.05, type: 'triangle', volume: 0.12 }, { frequency: 520, start: 0.06, duration: 0.05, type: 'triangle', volume: 0.1 }],
  draw: [{ frequency: 360, start: 0, duration: 0.07, type: 'triangle', volume: 0.12 }],
  discard: [{ frequency: 240, start: 0, duration: 0.08, type: 'triangle', volume: 0.14 }],
  chips: [
    { frequency: 1800, start: 0, duration: 0.03, type: 'square', volume: 0.04 },
    { frequency: 2200, start: 0.04, duration: 0.03, type: 'square', volume: 0.035 },
    { frequency: 2000, start: 0.08, duration: 0.03, type: 'square', volume: 0.03 },
  ],
  slap: [{ frequency: 120, start: 0, duration: 0.12, type: 'sawtooth', volume: 0.18 }, { frequency: 80, start: 0.02, duration: 0.14, type: 'sine', volume: 0.2 }],
  turn: [{ frequency: 660, start: 0, duration: 0.1, type: 'sine', volume: 0.12 }, { frequency: 880, start: 0.11, duration: 0.14, type: 'sine', volume: 0.12 }],
  win: [
    { frequency: 523, start: 0, duration: 0.14, type: 'sine', volume: 0.14 },
    { frequency: 659, start: 0.14, duration: 0.14, type: 'sine', volume: 0.14 },
    { frequency: 784, start: 0.28, duration: 0.14, type: 'sine', volume: 0.14 },
    { frequency: 1047, start: 0.42, duration: 0.3, type: 'sine', volume: 0.14 },
  ],
}

let audio: AudioContext | null = null

/** Suena un efecto si los sonidos están activados. El contexto de audio se crea con la primera interacción. */
export function playSound(sound: GameSound): void {
  if (!playSettings().sounds || typeof window.AudioContext !== 'function') return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const now = audio.currentTime
    for (const note of SOUNDS[sound]) {
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      oscillator.type = note.type
      oscillator.frequency.value = note.frequency
      gain.gain.setValueAtTime(note.volume, now + note.start)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration)
      oscillator.connect(gain).connect(audio.destination)
      oscillator.start(now + note.start)
      oscillator.stop(now + note.start + note.duration + 0.02)
    }
  } catch {
    // Sin audio no pasa nada.
  }
}

/** Texto de la notificación de turno. */
export function turnNotice(language: Language, place: string): string {
  return { es: `Te toca en ${place}`, en: `Your turn in ${place}`, it: `Tocca a te in ${place}`, eu: `Zure txanda: ${place}` }[language]
}

/** Título de la pestaña mientras toca jugar. */
const TURN_TITLE: Record<Language, string> = { es: '▶ Te toca · ', en: '▶ Your turn · ', it: '▶ Tocca a te · ', eu: '▶ Zure txanda · ' }

/**
 * Avisa cuando empieza tu turno: sonido, vibración y, si no estás mirando la app, título de la pestaña y notificación.
 * `turnKey` identifica el turno (cambia en cada turno nuevo tuyo); `null` cuando no te toca.
 */
export function useTurnAlert(turnKey: string | null, language: Language, notification: string): void {
  const notified = useRef<string | null>(null)

  useEffect(() => {
    if (!turnKey || notified.current === turnKey) return
    notified.current = turnKey
    const settings = playSettings()
    playSound('turn')
    if (settings.vibrate && typeof navigator.vibrate === 'function') navigator.vibrate(180)
    if (settings.notify && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification('Card Games', { body: notification, tag: 'card-games-turn' })
      } catch {
        // En algunos móviles solo se puede notificar desde el service worker: se queda en el título.
      }
    }
  }, [turnKey, notification])

  // Mientras te toca y no miras la app, la pestaña lo dice; al volver, recupera su título.
  useEffect(() => {
    if (!turnKey || !playSettings().tabTitle) return
    const prefix = TURN_TITLE[language]
    const mark = () => {
      if (document.hidden && !document.title.startsWith(prefix)) document.title = `${prefix}${document.title}`
      if (!document.hidden && document.title.startsWith(prefix)) document.title = document.title.slice(prefix.length)
    }
    mark()
    document.addEventListener('visibilitychange', mark)
    return () => {
      document.removeEventListener('visibilitychange', mark)
      if (document.title.startsWith(prefix)) document.title = document.title.slice(prefix.length)
    }
  }, [turnKey, language])
}

/**
 * Mantiene la pantalla encendida mientras `active` (una partida abierta) y el ajuste lo permita. El navegador suelta el
 * bloqueo al ocultar la pestaña, así que se vuelve a pedir al volver.
 */
export function useKeepAwake(active: boolean): void {
  useEffect(() => {
    if (!active || !playSettings().keepAwake || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let released = false
    const request = async () => {
      try {
        if (!document.hidden && !released) lock = await navigator.wakeLock.request('screen')
      } catch {
        // Sin permiso (por ejemplo, con poca batería): la pantalla se apaga como siempre.
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      released = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release().catch(() => undefined)
    }
  }, [active])
}

/** Suena cuando cambia `key` (no al montar la pantalla); `sound` puede depender del cambio, o ser `null` para callar. */
export function useSoundOnChange(key: string | number | null, sound: GameSound | null): void {
  const previous = useRef(key)
  useEffect(() => {
    if (previous.current === key) return
    previous.current = key
    if (key !== null && sound) playSound(sound)
  }, [key, sound])
}
