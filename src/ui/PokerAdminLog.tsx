import { useState } from 'react'
import type { PokerAdminActionType, PokerLogEntry } from '../domain/poker'
import type { Language } from './language'
import type { PokerCopy } from './physicalPokerCopy'

const ICONS: Record<PokerAdminActionType, string> = {
  'award-pots': '◆',
  'act-for-absent': '…',
  'adjust-stack': '±',
  'void-hand': '⊘',
  expel: '✕',
  pause: '❚❚',
  resume: '▶',
  'approve-rebuy': '↺',
  'reject-rebuy': '↺',
  'approve-join': '+',
  'reject-join': '+',
  'change-blinds': '◎',
  'settle-manually': '✎',
  'correct-bet': '✎',
  'change-hints': '?',
  'finish-game': '■',
}

/** Tono de cada tipo de entrada, para distinguir de un vistazo correcciones, entradas y salidas. */
const TONES: Partial<Record<PokerAdminActionType, string>> = {
  'award-pots': 'is-award',
  'adjust-stack': 'is-fix',
  'settle-manually': 'is-fix',
  'correct-bet': 'is-fix',
  'change-hints': 'is-config',
  'void-hand': 'is-fix',
  expel: 'is-out',
  'finish-game': 'is-out',
  'approve-rebuy': 'is-in',
  'approve-join': 'is-in',
  'change-blinds': 'is-config',
}

type Props = {
  t: PokerCopy
  language: Language
  log: PokerLogEntry[]
  nameOf: (id?: string) => string
}

/** Registro de las intervenciones del administrador, con la más reciente arriba. */
export function PokerAdminLog({ t, language, log, nameOf }: Props) {
  const [open, setOpen] = useState(true)
  const time = (at: number) => new Date(at).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })

  return (
    <section className="poker-log" aria-labelledby="poker-log-title">
      <div className="poker-log-head">
        <h2 id="poker-log-title">{t.log} <small>{t.logCount(log.length)}</small></h2>
        <button className="text-button" type="button" aria-expanded={open} aria-controls="poker-log-list" onClick={() => setOpen((current) => !current)}>
          {open ? t.logHide : t.logShow}
        </button>
      </div>
      {open && (log.length === 0
        ? <p className="poker-log-empty">{t.logEmpty}</p>
        : (
          <ol className="poker-log-list" id="poker-log-list">
            {[...log].reverse().map((entry, index) => (
              <li key={log.length - index} className={TONES[entry.type]}>
                <span className="poker-log-icon" aria-hidden="true">{ICONS[entry.type]}</span>
                <span className="poker-log-text">{t.logEntry(entry, nameOf)}</span>
                <span className="poker-log-meta">
                  {entry.handNumber > 0 && <span>{t.logHand(entry.handNumber)}</span>}
                  <time dateTime={new Date(entry.at).toISOString()}>{time(entry.at)}</time>
                </span>
              </li>
            ))}
          </ol>
        ))}
    </section>
  )
}
