import { useEffect, useId, useRef, useState } from 'react'
import { CARD_BACKS, FELTS, HOME_ORDERS, THEMES, type AppSettings, type CardBackStyle, type Felt, type HomeOrder, type Theme } from '../domain/appSettings'
import type { Language } from './language'

const copy = {
  es: {
    open: 'Ajustes',
    title: 'Ajustes',
    animations: 'Animaciones',
    animationsHint: 'Movimiento de cartas y fichas, y avisos de la mesa.',
    theme: 'Tema',
    themes: { system: 'Sistema', dark: 'Oscuro', light: 'Claro' } satisfies Record<Theme, string>,
    felt: 'Tapete',
    felts: { classic: 'El de cada juego', green: 'Verde', blue: 'Azul', red: 'Rojo', purple: 'Morado', charcoal: 'Grafito' } satisfies Record<Felt, string>,
    cardBack: 'Reverso de las cartas',
    cardBacks: { classic: 'Lila', red: 'Rojo', blue: 'Azul', green: 'Verde', black: 'Negro' } satisfies Record<CardBackStyle, string>,
    home: 'Inicio',
    homeOrders: { 'physical-first': 'Físico primero', 'digital-first': 'Digital primero' } satisfies Record<HomeOrder, string>,
    hidePhysical: 'Ocultar el modo físico',
    hidePhysicalHint: 'Marca juegos con ★ en la selección para tenerlos en el inicio.',
    fourColor: 'Baraja a cuatro colores',
    fourColorHint: 'Baraja americana: diamantes en azul y tréboles en verde.',
    synced: 'Se guarda en tu cuenta y en este dispositivo.',
    local: 'Se guarda en este dispositivo. Inicia sesión para llevarlo a otros.',
  },
  en: {
    open: 'Settings',
    title: 'Settings',
    animations: 'Animations',
    animationsHint: 'Card and chip movement, and table cues.',
    theme: 'Theme',
    themes: { system: 'System', dark: 'Dark', light: 'Light' } satisfies Record<Theme, string>,
    felt: 'Table felt',
    felts: { classic: "Each game's own", green: 'Green', blue: 'Blue', red: 'Red', purple: 'Purple', charcoal: 'Charcoal' } satisfies Record<Felt, string>,
    cardBack: 'Card back',
    cardBacks: { classic: 'Lilac', red: 'Red', blue: 'Blue', green: 'Green', black: 'Black' } satisfies Record<CardBackStyle, string>,
    home: 'Home',
    homeOrders: { 'physical-first': 'Physical first', 'digital-first': 'Digital first' } satisfies Record<HomeOrder, string>,
    hidePhysical: 'Hide physical mode',
    hidePhysicalHint: 'Mark games with ★ in the game list to have them on the home screen.',
    fourColor: 'Four-colour deck',
    fourColorHint: 'American deck: diamonds in blue and clubs in green.',
    synced: 'Saved to your account and this device.',
    local: 'Saved on this device. Sign in to take it to others.',
  },
} as const

/** Muestras de color de cada opción (las mismas que definen las variables de `styles.css`). */
const FELT_SWATCHES: Record<Felt, string> = {
  classic: 'linear-gradient(135deg, #30304a 50%, #1f5b45 50%)',
  green: '#2a7a56',
  blue: '#2b5f9a',
  red: '#9a2f3a',
  purple: '#5d3f99',
  charcoal: '#3b3f4a',
}
const BACK_SWATCHES: Record<CardBackStyle, [string, string]> = {
  classic: ['#2b2742', '#f1bd42'],
  red: ['#7c1f2a', '#f7d27a'],
  blue: ['#1b3768', '#e8eefc'],
  green: ['#18503a', '#f1e3a6'],
  black: ['#15161b', '#d9d6cf'],
}

type Props = {
  language: Language
  settings: AppSettings
  /** Con la sesión iniciada los ajustes se guardan también en la cuenta. */
  synced: boolean
  onChange: (patch: Partial<Omit<AppSettings, 'updatedAt'>>) => void
}

/** Botón de ajustes junto al idioma: animaciones, tema, tapete y reverso de las cartas. */
export function SettingsMenu({ language, settings, synced, onChange }: Props) {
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
            <input type="checkbox" role="switch" checked={settings.animations} onChange={(event) => onChange({ animations: event.target.checked })} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>

          <fieldset className="settings-group">
            <legend>{t.theme}</legend>
            <div className="settings-segmented">
              {THEMES.map((theme) => (
                <label key={theme}>
                  <input type="radio" name={`${panelId}-theme`} checked={settings.theme === theme} onChange={() => onChange({ theme })} />
                  <span>{t.themes[theme]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings-group">
            <legend>{t.felt}</legend>
            <div className="settings-swatches">
              {FELTS.map((felt) => (
                <label key={felt} className="settings-swatch" title={t.felts[felt]}>
                  <input type="radio" name={`${panelId}-felt`} checked={settings.felt === felt} onChange={() => onChange({ felt })} aria-label={t.felts[felt]} />
                  <span aria-hidden="true" style={{ background: FELT_SWATCHES[felt] }} />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings-group">
            <legend>{t.cardBack}</legend>
            <div className="settings-swatches">
              {CARD_BACKS.map((back) => (
                <label key={back} className="settings-swatch is-card" title={t.cardBacks[back]}>
                  <input type="radio" name={`${panelId}-back`} checked={settings.cardBack === back} onChange={() => onChange({ cardBack: back })} aria-label={t.cardBacks[back]} />
                  <span aria-hidden="true" style={{ background: BACK_SWATCHES[back][0], borderColor: BACK_SWATCHES[back][1] }} />
                </label>
              ))}
            </div>
          </fieldset>

          <label className="settings-switch settings-group">
            <span>
              <strong>{t.fourColor}</strong>
              <small>{t.fourColorHint}</small>
            </span>
            <input type="checkbox" role="switch" checked={settings.cardFace === 'four-color'} onChange={(event) => onChange({ cardFace: event.target.checked ? 'four-color' : 'classic' })} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>

          <fieldset className="settings-group">
            <legend>{t.home}</legend>
            <div className="settings-segmented is-two">
              {HOME_ORDERS.map((order) => (
                <label key={order}>
                  <input type="radio" name={`${panelId}-order`} checked={settings.homeOrder === order} onChange={() => onChange({ homeOrder: order })} />
                  <span>{t.homeOrders[order]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="settings-switch">
            <span>
              <strong>{t.hidePhysical}</strong>
              <small>{t.hidePhysicalHint}</small>
            </span>
            <input type="checkbox" role="switch" checked={settings.hidePhysical} onChange={(event) => onChange({ hidePhysical: event.target.checked })} />
            <span className="settings-switch-track" aria-hidden="true" />
          </label>

          <p className="settings-note">{synced ? t.synced : t.local}</p>
        </div>
      )}
    </div>
  )
}
