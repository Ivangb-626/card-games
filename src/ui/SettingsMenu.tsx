import { useEffect, useId, useRef, useState } from 'react'
import type { Language } from './language'

const copy = {
  es: { open: 'Ajustes', title: 'Ajustes', animations: 'Animaciones', animationsHint: 'Movimiento de cartas y fichas, y avisos de la mesa.' },
  en: { open: 'Settings', title: 'Settings', animations: 'Animations', animationsHint: 'Card and chip movement, and table cues.' },
} as const

type Props = {
  language: Language
  animations: boolean
  onAnimationsChange: (enabled: boolean) => void
}

/** Botón de ajustes junto al idioma. Por ahora solo activa o desactiva las animaciones. */
export function SettingsMenu({ language, animations, onAnimationsChange }: Props) {
  const t = copy[language]
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  // Se cierra con Escape o al pulsar fuera, y el foco vuelve al botón.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div className="settings-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        className="settings-button"
        type="button"
        aria-label={t.open}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z" />
          <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6Z" />
        </svg>
      </button>
      {open && (
        <div className="settings-panel" id={panelId} role="group" aria-label={t.title}>
          <p className="settings-title">{t.title}</p>
          <label className="settings-switch">
            <span>
              <strong>{t.animations}</strong>
              <small>{t.animationsHint}</small>
            </span>
            <input type="checkbox" role="switch" checked={animations} onChange={(event) => onAnimationsChange(event.target.checked)} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>
        </div>
      )}
    </div>
  )
}
