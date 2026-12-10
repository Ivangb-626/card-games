import { CARD_BACKS, FELTS, THEMES, type AppSettings, type CardBackStyle, type Felt, type Theme } from '../domain/appSettings'
import { pokerCard } from '../domain/pokerCards'
import { AmericanCardFace } from './AmericanCard'
import type { Language } from './language'
import { CardBack } from './SpanishCard'

const copy = {
  es: {
    title: 'Apariencia',
    intro: 'Se guarda en tu cuenta: la verás igual en todos tus dispositivos.',
    theme: 'Tema',
    themes: { system: 'Sistema', dark: 'Oscuro', light: 'Claro' } satisfies Record<Theme, string>,
    felt: 'Tapete de las mesas',
    felts: { classic: 'El de cada juego', green: 'Verde', blue: 'Azul', red: 'Rojo', purple: 'Morado', charcoal: 'Grafito' } satisfies Record<Felt, string>,
    cardBack: 'Reverso de las cartas',
    cardBacks: { classic: 'Lila', red: 'Rojo', blue: 'Azul', green: 'Verde', black: 'Negro' } satisfies Record<CardBackStyle, string>,
    fourColor: 'Baraja a cuatro colores',
    fourColorHint: 'Baraja americana: diamantes en azul y tréboles en verde, para distinguirlos mejor.',
    preview: 'Vista previa',
  },
  en: {
    title: 'Appearance',
    intro: 'Saved to your account: you will see it the same on all your devices.',
    theme: 'Theme',
    themes: { system: 'System', dark: 'Dark', light: 'Light' } satisfies Record<Theme, string>,
    felt: 'Table felt',
    felts: { classic: "Each game's own", green: 'Green', blue: 'Blue', red: 'Red', purple: 'Purple', charcoal: 'Charcoal' } satisfies Record<Felt, string>,
    cardBack: 'Card back',
    cardBacks: { classic: 'Lilac', red: 'Red', blue: 'Blue', green: 'Green', black: 'Black' } satisfies Record<CardBackStyle, string>,
    fourColor: 'Four-colour deck',
    fourColorHint: 'American deck: diamonds in blue and clubs in green, so they are easier to tell apart.',
    preview: 'Preview',
  },
  it: {
    title: 'Aspetto',
    intro: 'Salvato nel tuo account: lo vedrai uguale su tutti i tuoi dispositivi.',
    theme: 'Tema',
    themes: { system: 'Sistema', dark: 'Scuro', light: 'Chiaro' } satisfies Record<Theme, string>,
    felt: 'Panno del tavolo',
    felts: { classic: 'Quello di ogni gioco', green: 'Verde', blue: 'Blu', red: 'Rosso', purple: 'Viola', charcoal: 'Antracite' } satisfies Record<Felt, string>,
    cardBack: 'Dorso delle carte',
    cardBacks: { classic: 'Lilla', red: 'Rosso', blue: 'Blu', green: 'Verde', black: 'Nero' } satisfies Record<CardBackStyle, string>,
    fourColor: 'Mazzo a quattro colori',
    fourColorHint: 'Mazzo americano: quadri in blu e fiori in verde, per distinguerli meglio.',
    preview: 'Anteprima',
  },
  eu: {
    title: 'Itxura',
    intro: 'Zure kontuan gordeta: berdin ikusiko duzu zure gailu guztietan.',
    theme: 'Gaia',
    themes: { system: 'Sistemarena', dark: 'Iluna', light: 'Argia' } satisfies Record<Theme, string>,
    felt: 'Mahai-oihala',
    felts: { classic: 'Joko bakoitzarena', green: 'Berdea', blue: 'Urdina', red: 'Gorria', purple: 'Morea', charcoal: 'Ikatz-kolorea' } satisfies Record<Felt, string>,
    cardBack: 'Karten atzealdea',
    cardBacks: { classic: 'Lila', red: 'Gorria', blue: 'Urdina', green: 'Berdea', black: 'Beltza' } satisfies Record<CardBackStyle, string>,
    fourColor: 'Lau koloreko sorta',
    fourColorHint: 'Sorta amerikarra: diamanteak urdinez eta hirustak berdez, hobeto bereizteko.',
    preview: 'Aurrebista',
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

const PREVIEW_CARDS = [pokerCard(14, 'spades'), pokerCard(12, 'hearts'), pokerCard(10, 'diamonds'), pokerCard(7, 'clubs')]

type Props = {
  language: Language
  settings: AppSettings
  onChange: (patch: Partial<Omit<AppSettings, 'updatedAt'>>) => void
}

/** Tema, tapete y cartas, con una mesa de muestra que cambia al momento. Solo para cuentas. */
export function AppearanceSettings({ language, settings, onChange }: Props) {
  const t = copy[language]
  return (
    <section className="appearance" aria-labelledby="appearance-title">
      <h2 id="appearance-title">{t.title}</h2>
      <p className="account-note">{t.intro}</p>

      <div className="appearance-preview" aria-label={t.preview} role="img">
        <span className="dc-card pk-card" aria-hidden="true"><CardBack /></span>
        {PREVIEW_CARDS.map((card) => <span className="dc-card pk-card" key={card.id} aria-hidden="true"><AmericanCardFace card={card} /></span>)}
      </div>

      <fieldset className="settings-group">
        <legend>{t.theme}</legend>
        <div className="settings-segmented">
          {THEMES.map((theme) => (
            <label key={theme}>
              <input type="radio" name="appearance-theme" checked={settings.theme === theme} onChange={() => onChange({ theme })} />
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
              <input type="radio" name="appearance-felt" checked={settings.felt === felt} onChange={() => onChange({ felt })} aria-label={t.felts[felt]} />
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
              <input type="radio" name="appearance-back" checked={settings.cardBack === back} onChange={() => onChange({ cardBack: back })} aria-label={t.cardBacks[back]} />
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
    </section>
  )
}
