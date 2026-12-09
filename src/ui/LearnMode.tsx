import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { createSpanishDeck, cardPoints, type ChinchonCard } from '../domain/chinchon'
import {
  completeLesson,
  gameProgress,
  hasPractice,
  isCorrectChoice,
  LEARN_GAMES,
  lessonKey,
  LESSONS,
  type LearnGame,
  type Lesson,
  type LessonChoice,
  type LessonKey,
} from '../domain/learn'
import { createAmericanDeck, POKER_SUITS, type PokerCard } from '../domain/pokerCards'
import type { Profile } from '../domain/profile'
import { loadLearnProgress, saveLearnProgress } from '../infrastructure/storage/learnProgressStorage'
import { AmericanCardFace, americanCardName } from './AmericanCard'
import { cardName } from './DigitalChinchonRoom'
import { HowToPlay } from './HowToPlay'
import type { Language } from './language'
import { learnCopy } from './learnCopy'
import { LocalBrisca } from './LocalBrisca'
import { LocalEscoba } from './LocalEscoba'
import { LocalTute } from './LocalTute'
import { LocalCinquillo } from './LocalCinquillo'
import { LocalSiete } from './LocalSiete'
import { LocalBlackjack } from './LocalBlackjack'
import { LocalKlondike } from './LocalKlondike'
import { LocalMus } from './LocalMus'
import { LocalGin } from './LocalGin'
import { LocalSpades } from './LocalSpades'
import { LocalHearts } from './LocalHearts'
import { LocalOcho } from './LocalOcho'
import { LocalChinchon } from './LocalChinchon'
import { LocalPoker } from './LocalPoker'
import { RatscrewLocal } from './RatscrewLocal'
import type { Route } from './routes'
import { CardBack, SpanishCardFace } from './SpanishCard'

type LinkProps = (route: Route) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void }
type AnyCard = ChinchonCard | PokerCard

const GAME_ROUTES: Record<LearnGame, Route> = {
  chinchon: { name: 'learn-chinchon' },
  brisca: { name: 'learn-brisca' },
  escoba: { name: 'learn-escoba' },
  tute: { name: 'learn-tute' },
  cinquillo: { name: 'learn-cinquillo' },
  sieteymedio: { name: 'learn-sieteymedio' },
  blackjack: { name: 'learn-blackjack' },
  ocho: { name: 'learn-ocho' },
  hearts: { name: 'learn-hearts' },
  spades: { name: 'learn-spades' },
  gin: { name: 'learn-gin' },
  klondike: { name: 'learn-klondike' },
  mus: { name: 'learn-mus' },
  poker: { name: 'learn-poker' },
  ratscrew: { name: 'learn-ratscrew' },
}
const GAME_ICONS: Record<LearnGame, string> = { chinchon: '♧', brisca: '♧', escoba: '♧', tute: '♧', cinquillo: '♧', sieteymedio: '♧', blackjack: '♠', ocho: '♠', hearts: '♥', spades: '♠', gin: '♦', klondike: '♣', mus: '♧', poker: '♠', ratscrew: '✋' }

const isSpanish = (card: AnyCard): card is ChinchonCard => typeof card.suit === 'string' && ['oros', 'copas', 'espadas', 'bastos', 'comodin'].includes(card.suit)
const nameOf = (card: AnyCard, language: Language) => isSpanish(card) ? cardName(card, language) : americanCardName(card, language)

/** Lecciones completadas, guardadas en este dispositivo. */
function useLearnProgress() {
  const [progress, setProgress] = useState<LessonKey[]>(loadLearnProgress)
  const complete = (key: LessonKey) => setProgress((current) => {
    const next = completeLesson(current, key)
    saveLearnProgress(next)
    return next
  })
  return { progress, complete }
}

/** Carta decorativa; el nombre lo pone quien la usa (o se lee aquí si `named`). */
function LearnCard({ card, language, named = false }: { card: AnyCard; language: Language; named?: boolean }) {
  const name = nameOf(card, language)
  return (
    <span className={isSpanish(card) ? `dc-card suit-${card.suit}` : 'dc-card pk-card'} role={named ? 'img' : undefined} aria-label={named ? name : undefined}>
      {isSpanish(card) ? <SpanishCardFace card={card} /> : <AmericanCardFace card={card} />}
    </span>
  )
}

/** Pantalla de entrada del modo: los tres juegos con su progreso y la galería. */
export function LearnHub({ language, linkProps }: { language: Language; linkProps: LinkProps }) {
  const t = learnCopy[language]
  const { progress } = useLearnProgress()
  return (
    <>
      <div className="subpage-heading">
        <p className="eyebrow">04 · {t.title}</p>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </div>
      <div className="game-selection-grid learn-games">
        {LEARN_GAMES.map((game) => {
          const { done, total } = gameProgress(progress, game)
          return (
            <a key={game} className="game-selection-card learn-game-card" {...linkProps(GAME_ROUTES[game])}>
              <span className="game-selection-icon" aria-hidden="true">{GAME_ICONS[game]}</span>
              <span className="game-selection-copy">
                <span className="eyebrow">{t.progress(done, total)}</span>
                <strong>{t.games[game].title}</strong>
                <span>{t.games[game].text}</span>
                <span className="learn-progress-bar" aria-hidden="true"><span style={{ width: `${(done / total) * 100}%` }} /></span>
              </span>
              <span className="arrow" aria-hidden="true">↗</span>
            </a>
          )
        })}
        <a className="game-selection-card learn-game-card" {...linkProps({ name: 'learn-gallery' })}>
          <span className="game-selection-icon" aria-hidden="true">▤</span>
          <span className="game-selection-copy">
            <strong>{t.galleryTitle}</strong>
            <span>{t.galleryText}</span>
          </span>
          <span className="arrow" aria-hidden="true">↗</span>
        </a>
      </div>
    </>
  )
}

type Stage = { kind: 'list' } | { kind: 'lesson'; index: number } | { kind: 'practice' }

type GameProps = {
  game: LearnGame
  language: Language
  profile: Profile | null
}

/** Lecciones de un juego y su partida de prueba. */
export function LearnGamePage({ game, language, profile }: GameProps) {
  const t = learnCopy[language]
  const { progress, complete } = useLearnProgress()
  const [stage, setStage] = useState<Stage>({ kind: 'list' })
  const lessons = LESSONS[game] as Lesson<AnyCard>[]
  const { done, total } = gameProgress(progress, game)
  const toList = () => {
    setStage({ kind: 'list' })
    window.scrollTo({ top: 0 })
  }

  if (stage.kind === 'practice') {
    const practice = { onExit: toList }
    const noPresets = () => undefined
    return game === 'chinchon' ? <LocalChinchon language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'brisca' ? <LocalBrisca language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'sieteymedio' ? <LocalSiete language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'mus' ? <LocalMus language={language} profile={profile} practice={practice} />
      : game === 'klondike' ? <LocalKlondike language={language} profile={profile} practice={practice} />
      : game === 'gin' ? <LocalGin language={language} profile={profile} practice={practice} />
      : game === 'spades' ? <LocalSpades language={language} profile={profile} practice={practice} />
      : game === 'hearts' ? <LocalHearts language={language} profile={profile} practice={practice} />
      : game === 'ocho' ? <LocalOcho language={language} profile={profile} practice={practice} />
      : game === 'blackjack' ? <LocalBlackjack language={language} profile={profile} practice={practice} />
      : game === 'cinquillo' ? <LocalCinquillo language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'tute' ? <LocalTute language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'escoba' ? <LocalEscoba language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : game === 'poker' ? <LocalPoker language={language} profile={profile} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
      : <RatscrewLocal language={language} defaultName={profile?.displayName} variantPresets={null} onVariantPresetsChange={noPresets} practice={practice} />
  }

  if (stage.kind === 'lesson') {
    const lesson = lessons[stage.index]
    return (
      <LessonRunner
        key={lesson.id}
        game={game}
        lesson={lesson}
        language={language}
        hasNext={stage.index + 1 < lessons.length}
        onComplete={() => complete(lessonKey(game, lesson.id))}
        onNext={() => setStage({ kind: 'lesson', index: stage.index + 1 })}
        onPractice={hasPractice(game) ? () => setStage({ kind: 'practice' }) : undefined}
        onBack={toList}
      />
    )
  }

  return (
    <div className="digital-room-panel learn-panel">
      <p className="eyebrow">{t.title} · {t.progress(done, total)}</p>
      <h1>{t.games[game].title}</h1>
      <p>{t.games[game].text}</p>
      <h2 className="learn-section-title">{t.lessonsTitle}</h2>
      <ol className="learn-lessons">
        {lessons.map((lesson, index) => {
          const copy = t.lessons[game][lesson.id]
          const finished = progress.includes(lessonKey(game, lesson.id))
          return (
            <li key={lesson.id}>
              <button className={finished ? 'learn-lesson is-done' : 'learn-lesson'} type="button" onClick={() => setStage({ kind: 'lesson', index })}>
                <span className="learn-lesson-number" aria-hidden="true">{finished ? '✓' : index + 1}</span>
                <span className="learn-lesson-copy">
                  <strong>{copy.title}</strong>
                  <span>{copy.summary}</span>
                </span>
                {finished && <span className="learn-lesson-done">{t.lessonDone}</span>}
              </button>
            </li>
          )
        })}
      </ol>
      {hasPractice(game) && (
        <section className="learn-practice" aria-labelledby="learn-practice-title">
          <h2 id="learn-practice-title" className="learn-section-title">{t.practiceTitle}</h2>
          {done === total && <p className="storage-message success">{t.allDone}</p>}
          <p>{t.practiceText}</p>
          <button className="button primary" type="button" onClick={() => setStage({ kind: 'practice' })}>{t.practiceStart}</button>
        </section>
      )}
      <HowToPlay game={game} language={language} />
    </div>
  )
}

type RunnerProps = {
  game: LearnGame
  lesson: Lesson<AnyCard>
  language: Language
  hasNext: boolean
  onComplete: () => void
  onNext: () => void
  /** Sin partida de prueba (el Mus), la última lección solo vuelve a la lista. */
  onPractice?: () => void
  onBack: () => void
}

/** Una lección paso a paso: explica, pide la jugada y solo acepta la correcta. */
function LessonRunner({ game, lesson, language, hasNext, onComplete, onNext, onPractice, onBack }: RunnerProps) {
  const t = learnCopy[language]
  const copy = t.lessons[game][lesson.id]
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [finished, setFinished] = useState(false)
  const step = lesson.steps[index]
  const stepCopy = copy.steps[step.id]
  const isQuestion = step.choices.length > 0
  const canContinue = !isQuestion || solved
  const last = index + 1 === lesson.steps.length
  // Al pasar de paso o terminar, el foco va al texto nuevo para que el lector de pantalla lo lea.
  const focusRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (index > 0 || finished) focusRef.current?.focus()
  }, [index, finished])

  const choose = (choice: LessonChoice<AnyCard>) => {
    if (solved) return
    if (isCorrectChoice(step, choice.id)) setSolved(true)
    else setWrong((current) => current.includes(choice.id) ? current : [...current, choice.id])
  }
  const advance = () => {
    if (last) {
      onComplete()
      setFinished(true)
      return
    }
    setIndex(index + 1)
    setWrong([])
    setSolved(false)
  }

  if (finished) {
    return (
      <div className="digital-room-panel learn-panel learn-finished">
        <span className="learn-finished-icon" aria-hidden="true">✓</span>
        <h1 tabIndex={-1} ref={(element) => { focusRef.current = element }}>{t.lessonComplete}</h1>
        <p>{copy.title}</p>
        <div className="dc-actions">
          {hasNext
            ? <button className="button primary" type="button" onClick={onNext}>{t.nextLesson}</button>
            : onPractice && <button className="button primary" type="button" onClick={onPractice}>{t.practiceStart}</button>}
          <button className="button secondary" type="button" onClick={onBack}>{t.backToLessons}</button>
        </div>
      </div>
    )
  }

  const choiceLabel = (choice: LessonChoice<AnyCard>) => choice.cards
    ? [t.choices[choice.id], choice.cards.map((card) => nameOf(card, language)).join(', ')].filter(Boolean).join(': ')
    : choice.label ?? t.choices[choice.id]

  return (
    <div className="digital-room-panel learn-panel learn-lesson-panel">
      <p className="eyebrow">{t.games[game].title} · {t.lessonsTitle}</p>
      <h1 className="learn-lesson-title">{copy.title}</h1>
      <div className="learn-steps" aria-hidden="true">
        {lesson.steps.map((item, position) => <span key={item.id} className={position < index ? 'is-done' : position === index ? 'is-current' : ''} />)}
      </div>
      <p className="learn-step-count">{t.stepOf(index + 1, lesson.steps.length)}</p>
      <p className="learn-step-text" key={step.id} tabIndex={-1} ref={(element) => { focusRef.current = element }}>{stepCopy.text}</p>
      {step.rows.map((row) => (
        <div className="learn-row" key={row.id}>
          <p className="learn-row-title">{t.rows[row.id]}</p>
          <div className="learn-cards">{row.cards.map((card) => <LearnCard key={card.id} card={card} language={language} named />)}</div>
        </div>
      ))}
      {isQuestion && (
        <div className={step.choices.some((choice) => choice.cards && choice.cards.length > 1) ? 'learn-choices is-hands' : 'learn-choices'}>
          {step.choices.map((choice) => {
            const state = solved && choice.id === step.answer ? ' is-right' : wrong.includes(choice.id) ? ' is-wrong' : ''
            return (
              <button
                key={choice.id}
                className={`learn-choice${choice.cards ? ' has-cards' : ''}${state}`}
                type="button"
                aria-label={choiceLabel(choice)}
                aria-disabled={solved || undefined}
                onClick={() => choose(choice)}
              >
                {choice.cards && t.choices[choice.id] && <span className="learn-choice-name">{t.choices[choice.id]}</span>}
                {choice.cards
                  ? <span className="learn-cards">{choice.cards.map((card) => <LearnCard key={card.id} card={card} language={language} />)}</span>
                  : choice.label ?? t.choices[choice.id]}
              </button>
            )
          })}
        </div>
      )}
      <div className="learn-feedback" role="status">
        {solved ? <p className="learn-feedback-right"><strong>{t.right}</strong> {stepCopy.why}</p>
          : wrong.length > 0 ? <p className="learn-feedback-wrong">{t.wrong}</p> : null}
      </div>
      <div className="dc-actions">
        {canContinue && <button className="button primary" type="button" onClick={advance}>{last ? t.finish : t.next}</button>}
        <button className="button secondary" type="button" onClick={onBack}>{t.backToLessons}</button>
      </div>
    </div>
  )
}

type Deck = 'spanish' | 'american'

/** Galería de cartas: todas las de cada baraja con su nombre (y, en la española, lo que valen en el Chinchón). */
export function CardGallery({ language }: { language: Language }) {
  const t = learnCopy[language]
  const [deck, setDeck] = useState<Deck>('spanish')
  const spanish = createSpanishDeck(true)
  const american = createAmericanDeck()
  const groups: { id: string; cards: AnyCard[] }[] = deck === 'spanish'
    ? ['oros', 'copas', 'espadas', 'bastos', 'comodin'].map((suit) => ({ id: suit, cards: spanish.filter((card) => card.suit === suit) }))
    : POKER_SUITS.map((suit) => ({ id: suit, cards: american.filter((card) => card.suit === suit).sort((first, second) => second.rank - first.rank) }))
  return (
    <div className="digital-room-panel learn-panel learn-gallery">
      <p className="eyebrow">{t.title}</p>
      <h1>{t.galleryTitle}</h1>
      <p>{t.galleryText}</p>
      <div className="learn-deck-tabs" role="group" aria-label={t.galleryTitle}>
        {(['spanish', 'american'] as const).map((id) => (
          <button key={id} type="button" className={deck === id ? 'button primary' : 'button secondary'} aria-pressed={deck === id} onClick={() => setDeck(id)}>
            {id === 'spanish' ? t.spanishDeck : t.americanDeck}
          </button>
        ))}
      </div>
      {groups.map((group) => (
        <ul className="learn-gallery-grid" key={`${deck}-${group.id}`}>
          {group.cards.map((card) => (
            <li key={card.id}>
              <LearnCard card={card} language={language} />
              <span className="learn-gallery-name">{nameOf(card, language)}</span>
              {isSpanish(card) && <small>{t.chinchonPoints(cardPoints(card))}</small>}
            </li>
          ))}
        </ul>
      ))}
      <ul className="learn-gallery-grid">
        <li>
          <span className="dc-card"><CardBack /></span>
          <span className="learn-gallery-name">{t.cardBack}</span>
        </li>
      </ul>
    </div>
  )
}
