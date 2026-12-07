import { useId, useState } from 'react'
import {
  CLASSIC_VARIANTS,
  ELIMINATION_SCORES,
  isClassic,
  MAX_FAVORITE_VARIANTS,
  MAX_VARIANT_NAME_LENGTH,
  sameVariants,
  withDefaultVariants,
  withFavoriteVariants,
  withoutFavoriteVariants,
  type ChinchonVariants,
  type GameVariants,
  type RatscrewVariants,
  type VariantGame,
  type VariantPresets,
} from '../domain/variants'
import type { Language } from './language'

const copy = {
  es: {
    rules: 'Reglas',
    classic: 'clásicas',
    change: 'Cambiar reglas',
    hide: 'Cerrar reglas',
    reset: 'Volver a las clásicas',
    favorites: 'Tus combinaciones',
    saveFavorite: 'Guardar como favorita',
    favoriteName: 'Nombre de la combinación',
    favoritePlaceholder: 'Por ejemplo, La de casa',
    save: 'Guardar',
    remove: (name: string) => `Borrar ${name}`,
    makeDefault: 'Usar siempre estas',
    isDefault: 'Son tus reglas predeterminadas',
    signInToSave: 'Inicia sesión para guardar combinaciones y elegir tus reglas predeterminadas.',
    full: `Como mucho ${MAX_FAVORITE_VARIANTS} favoritas: borra alguna para guardar otra.`,
    hostChooses: 'Las elige el anfitrión y aquí verás cada cambio.',
    chinchon: {
      jokerChinchon: 'Chinchón con comodín vale −50',
      jokerChinchonHint: 'En las clásicas, un chinchón con comodín cuenta como cerrar a −10.',
      noJokers: 'Sin comodines',
      noJokersHint: 'Baraja de 40 cartas.',
      closeOnlyAtZero: 'Cerrar solo con 0',
      closeOnlyAtZeroHint: 'No se puede cerrar con una carta suelta de 5 o menos.',
      elimination: 'Quedas fuera a',
      eliminationShort: (points: number) => `Fuera a ${points}`,
      points: (points: number) => `${points} puntos`,
    },
    ratscrew: {
      marriage: 'Matrimonio',
      marriageHint: 'Se golpea con una reina y un rey juntos arriba, en cualquier orden.',
      topBottom: 'Arriba y abajo',
      topBottomHint: 'Se golpea cuando la carta de arriba es igual que la de abajo del montón (con 3 cartas o más).',
      sumTen: 'Suma 10',
      sumTenHint: 'Se golpea cuando las dos de arriba suman 10: solo números, el as vale 1.',
      doublePenalty: 'Penalización de 2 cartas',
      doublePenaltyHint: 'Golpear sin motivo cuesta 2 cartas en lugar de 1.',
    },
  },
  en: {
    rules: 'Rules',
    classic: 'classic',
    change: 'Change rules',
    hide: 'Close rules',
    reset: 'Back to classic',
    favorites: 'Your combinations',
    saveFavorite: 'Save as favourite',
    favoriteName: 'Combination name',
    favoritePlaceholder: 'For example, House rules',
    save: 'Save',
    remove: (name: string) => `Delete ${name}`,
    makeDefault: 'Always use these',
    isDefault: 'These are your default rules',
    signInToSave: 'Sign in to save combinations and choose your default rules.',
    full: `Up to ${MAX_FAVORITE_VARIANTS} favourites: delete one to save another.`,
    hostChooses: 'The host picks them and you will see every change here.',
    chinchon: {
      jokerChinchon: 'Chinchón with a joker is worth −50',
      jokerChinchonHint: 'In the classic rules, a chinchón with a joker counts as closing at −10.',
      noJokers: 'No jokers',
      noJokersHint: '40-card deck.',
      closeOnlyAtZero: 'Close only at 0',
      closeOnlyAtZeroHint: 'You cannot close with a loose card worth 5 or less.',
      elimination: 'You are out at',
      eliminationShort: (points: number) => `Out at ${points}`,
      points: (points: number) => `${points} points`,
    },
    ratscrew: {
      marriage: 'Marriage',
      marriageHint: 'Slap a queen and a king together on top, in any order.',
      topBottom: 'Top and bottom',
      topBottomHint: 'Slap when the top card matches the bottom card of the pile (3 cards or more).',
      sumTen: 'Adds up to 10',
      sumTenHint: 'Slap when the top two add up to 10: numbers only, the ace counts as 1.',
      doublePenalty: '2-card penalty',
      doublePenaltyHint: 'A wrong slap costs 2 cards instead of 1.',
    },
  },
} as const

/** Variantes que se pueden elegir en cada sitio: en Contadores, solo las que afectan al marcador. */
export type ChinchonVariantFields = 'all' | 'scoreboard'

/** Resumen de las variantes de una partida: «clásicas» o la lista de las que cambian. */
export function describeVariants<G extends VariantGame>(game: G, variants: GameVariants[G], language: Language): string {
  const t = copy[language]
  if (isClassic(game, variants)) return t.classic
  if (game === 'ratscrew') {
    const r = t.ratscrew
    const v = variants as RatscrewVariants
    return [v.marriage && r.marriage, v.topBottom && r.topBottom, v.sumTen && r.sumTen, v.doublePenalty && r.doublePenalty].filter(Boolean).join(' · ')
  }
  const c = t.chinchon
  const v = variants as ChinchonVariants
  return [
    v.jokerChinchon && c.jokerChinchon,
    v.noJokers && c.noJokers,
    v.closeOnlyAtZero && c.closeOnlyAtZero,
    v.eliminationScore !== CLASSIC_VARIANTS.chinchon.eliminationScore && c.eliminationShort(v.eliminationScore),
  ].filter(Boolean).join(' · ')
}

/** Línea «Reglas: …» para la sala y la mesa. */
export function VariantsSummary<G extends VariantGame>({ game, variants, language }: { game: G; variants: GameVariants[G]; language: Language }) {
  const t = copy[language]
  return <p className="variants-summary"><strong>{t.rules}:</strong> {describeVariants(game, variants, language)}</p>
}

type Props<G extends VariantGame> = {
  game: G
  language: Language
  value: GameVariants[G]
  onChange: (variants: GameVariants[G]) => void
  fields?: ChinchonVariantFields
  /** Combinaciones guardadas; `null` sin la sesión iniciada (no se pueden guardar). */
  presets: VariantPresets | null
  onPresetsChange?: (presets: VariantPresets) => void
}

/**
 * Panel plegable para elegir las variantes de una partida: resumen «Reglas: clásicas», interruptores por variante,
 * combinaciones favoritas y la predeterminada. Las variantes se combinan libremente.
 */
export function VariantsPanel<G extends VariantGame>({ game, language, value, onChange, fields = 'all', presets, onPresetsChange }: Props<G>) {
  const t = copy[language]
  const id = useId()
  const [open, setOpen] = useState(false)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const preset = presets?.[game]
  const favorites = (preset?.favorites ?? []) as { name: string; variants: GameVariants[G] }[]
  const isDefault = presets !== null && sameVariants(value, (preset?.default as GameVariants[G] | null) ?? CLASSIC_VARIANTS[game])
  const scoreboardOnly = fields === 'scoreboard'
  // En Contadores solo cuentan los puntos de eliminación: el resumen y las favoritas se leen igual.
  const shown = scoreboardOnly ? { ...CLASSIC_VARIANTS[game], eliminationScore: (value as ChinchonVariants).eliminationScore } as GameVariants[G] : value

  const chinchon = value as ChinchonVariants
  const setChinchon = (change: Partial<ChinchonVariants>) => {
    const next = { ...chinchon, ...change }
    if (next.noJokers) next.jokerChinchon = false
    onChange(next as GameVariants[G])
  }

  const saveFavorite = () => {
    if (!presets || !onPresetsChange) return
    // Sin nombre, la combinación se llama como su resumen de reglas.
    onPresetsChange(withFavoriteVariants(presets, game, name.trim() || describeVariants(game, value, language), value))
    setName('')
    setNaming(false)
  }

  const c = t.chinchon
  return (
    <section className={`variants-panel${open ? ' is-open' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="variants-head">
        <p id={`${id}-title`}><strong>{t.rules}:</strong> {describeVariants(game, shown, language)}</p>
        <button className="text-button" type="button" aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen(!open)}>
          {open ? t.hide : t.change}
        </button>
      </div>
      {open && (
        <div className="variants-body" id={`${id}-body`}>
          {favorites.length > 0 && (
            <div className="variants-favorites" role="group" aria-label={t.favorites}>
              <span className="variants-label">{t.favorites}</span>
              {favorites.map((favorite) => (
                <span className="variants-favorite" key={favorite.name}>
                  <button className="button secondary" type="button" aria-pressed={sameVariants(value, favorite.variants)} onClick={() => onChange(favorite.variants)}>
                    {favorite.name}
                  </button>
                  {presets && onPresetsChange && (
                    <button className="variants-remove" type="button" aria-label={t.remove(favorite.name)} onClick={() => onPresetsChange(withoutFavoriteVariants(presets, game, favorite.name))}>×</button>
                  )}
                </span>
              ))}
            </div>
          )}

          {game === 'chinchon' && (
            <div className="variants-options">
              {!scoreboardOnly && (
                <>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.noJokers} onChange={(event) => setChinchon({ noJokers: event.target.checked })} />
                    <span>{c.noJokers}<small>{c.noJokersHint}</small></span>
                  </label>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.jokerChinchon} disabled={chinchon.noJokers} onChange={(event) => setChinchon({ jokerChinchon: event.target.checked })} />
                    <span>{c.jokerChinchon}<small>{c.jokerChinchonHint}</small></span>
                  </label>
                  <label className="variants-toggle">
                    <input type="checkbox" checked={chinchon.closeOnlyAtZero} onChange={(event) => setChinchon({ closeOnlyAtZero: event.target.checked })} />
                    <span>{c.closeOnlyAtZero}<small>{c.closeOnlyAtZeroHint}</small></span>
                  </label>
                </>
              )}
              <fieldset className="variants-choice">
                <legend>{c.elimination}</legend>
                {ELIMINATION_SCORES.map((score) => (
                  <label key={score} className="variants-chip">
                    <input type="radio" name={`${id}-elimination`} checked={chinchon.eliminationScore === score} onChange={() => setChinchon({ eliminationScore: score })} />
                    <span>{c.points(score)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
          )}

          {game === 'ratscrew' && (
            <div className="variants-options">
              {(['marriage', 'topBottom', 'sumTen', 'doublePenalty'] as const).map((key) => (
                <label className="variants-toggle" key={key}>
                  <input
                    type="checkbox"
                    checked={(value as RatscrewVariants)[key]}
                    onChange={(event) => onChange({ ...(value as RatscrewVariants), [key]: event.target.checked } as GameVariants[G])}
                  />
                  <span>{t.ratscrew[key]}<small>{t.ratscrew[`${key}Hint`]}</small></span>
                </label>
              ))}
            </div>
          )}

          <div className="variants-actions">
            {!isClassic(game, shown) && (
              <button className="text-button" type="button" onClick={() => onChange(CLASSIC_VARIANTS[game])}>{t.reset}</button>
            )}
            {presets && onPresetsChange ? (
              <>
                {isDefault
                  ? <span className="variants-note">{t.isDefault}</span>
                  : <button className="text-button" type="button" onClick={() => onPresetsChange(withDefaultVariants(presets, game, value))}>{t.makeDefault}</button>}
                {!naming && favorites.length < MAX_FAVORITE_VARIANTS && (
                  <button className="text-button" type="button" onClick={() => setNaming(true)}>{t.saveFavorite}</button>
                )}
                {favorites.length >= MAX_FAVORITE_VARIANTS && <span className="variants-note">{t.full}</span>}
              </>
            ) : <span className="variants-note">{t.signInToSave}</span>}
          </div>
          {naming && presets && (
            <form className="variants-name" onSubmit={(event) => { event.preventDefault(); saveFavorite() }}>
              <label htmlFor={`${id}-name`}>{t.favoriteName}</label>
              <div>
                <input id={`${id}-name`} value={name} maxLength={MAX_VARIANT_NAME_LENGTH} placeholder={t.favoritePlaceholder} autoFocus onChange={(event) => setName(event.target.value)} />
                <button className="button secondary" type="submit">{t.save}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  )
}

/** Aviso para quien no es anfitrión mientras espera en la sala. */
export function HostChoosesRules({ language }: { language: Language }) {
  return <p className="variants-summary">{copy[language].hostChooses}</p>
}
