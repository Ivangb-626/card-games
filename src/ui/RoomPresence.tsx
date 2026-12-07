import { useEffect, useState } from 'react'
import type { RoomMember } from '../domain/room'
import { sendRoomHeartbeat } from '../infrastructure/supabase/roomRepository'
import type { Language } from './language'
import { routePath } from './routes'

/** Cada cuánto avisa el jugador de que sigue en la sala. El servidor lo da por ausente a los 30 s. */
const HEARTBEAT_MS = 10_000
const COPIED_NOTICE_MS = 2500

export const presenceCopy = {
  es: {
    shareLink: 'Compartir enlace',
    copyLink: 'Copiar enlace',
    showQr: 'Mostrar QR',
    hideQr: 'Ocultar QR',
    qrLabel: (code: string) => `Código QR para entrar en la sala ${code}`,
    qrHint: 'Que lo escaneen con la cámara del móvil para entrar.',
    linkCopied: 'Enlace copiado',
    shareTitle: (code: string) => `Sala ${code} · Card Games`,
    shareText: (code: string) => `Únete a mi sala ${code} en Card Games`,
    paused: (names: string[]) => `Partida en pausa: ${names.join(' y ')} ${names.length === 1 ? 'no está' : 'no están'}. Se sigue en cuanto ${names.length === 1 ? 'vuelva' : 'vuelvan'}.`,
    pausedHost: 'Mientras tanto puedes jugar por quien falta (lo hace el bot, sin ver nada más) o expulsarlo.',
    pausedHostAct: 'Mientras tanto puedes pasar o retirarte por quien falta desde su asiento, o expulsarlo.',
    playFor: (name: string) => `Jugar por ${name}`,
    stopPlayingFor: (name: string) => `Devolver el turno a ${name}`,
    autoPlaying: (name: string) => `El bot juega por ${name} hasta que vuelva.`,
    expel: (name: string) => `Expulsar a ${name}`,
    expelConfirm: (name: string) => `¿Expulsar a ${name}? Sale de la partida y no puede volver a ella.`,
    expelBeforeStartConfirm: (name: string) => `¿Expulsar a ${name}? Su asiento queda libre y no podrá volver a entrar en esta sala.`,
    confirmExpel: 'Sí, expulsar',
    cancel: 'Cancelar',
    endGame: 'Acabar partida',
    endGameConfirm: '¿Acabar la partida ahora? La ronda en curso no cuenta y se muestra el resumen final.',
    confirmEnd: 'Sí, acabar',
    reconnecting: 'Reconectando…',
  },
  en: {
    shareLink: 'Share link',
    copyLink: 'Copy link',
    showQr: 'Show QR',
    hideQr: 'Hide QR',
    qrLabel: (code: string) => `QR code to join room ${code}`,
    qrHint: 'Scan it with the phone camera to join.',
    linkCopied: 'Link copied',
    shareTitle: (code: string) => `Room ${code} · Card Games`,
    shareText: (code: string) => `Join my room ${code} on Card Games`,
    paused: (names: string[]) => `Game paused: ${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} away. It carries on as soon as they are back.`,
    pausedHost: 'Meanwhile you can play for whoever is missing (the bot does it, seeing nothing more) or remove them.',
    pausedHostAct: 'Meanwhile you can check or fold for whoever is missing from their seat, or remove them.',
    playFor: (name: string) => `Play for ${name}`,
    stopPlayingFor: (name: string) => `Give the turn back to ${name}`,
    autoPlaying: (name: string) => `The bot plays for ${name} until they are back.`,
    expel: (name: string) => `Remove ${name}`,
    expelConfirm: (name: string) => `Remove ${name}? They leave the game and cannot come back to it.`,
    expelBeforeStartConfirm: (name: string) => `Remove ${name}? Their seat is freed and they cannot enter this room again.`,
    confirmExpel: 'Yes, remove',
    cancel: 'Cancel',
    endGame: 'End game',
    endGameConfirm: 'End the game now? The current round does not count and the final summary is shown.',
    confirmEnd: 'Yes, end',
    reconnecting: 'Reconnecting…',
  },
} as const

/** Mientras se está en una sala, avisa al servidor cada 10 s y al volver a la pestaña. */
export function useRoomHeartbeat(roomId: string | null) {
  useEffect(() => {
    if (!roomId) return
    const beat = () => { void sendRoomHeartbeat(roomId) }
    beat()
    const interval = window.setInterval(beat, HEARTBEAT_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') beat() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', beat)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', beat)
    }
  }, [roomId])
}

/** Enlace de invitación de la sala: menú de compartir del móvil o, si no hay, copiar al portapapeles. */
export function ShareRoomLink({ code, language }: { code: string; language: Language }) {
  const t = presenceCopy[language]
  const [copied, setCopied] = useState(false)
  const [qr, setQr] = useState<string | null>(null)
  const [showQr, setShowQr] = useState(false)
  const url = `${window.location.origin}${routePath({ name: 'room', code }, import.meta.env.BASE_URL)}`

  // El QR se genera al pedirlo: la librería se carga solo entonces.
  useEffect(() => {
    if (!showQr || qr) return
    let active = true
    void import('qrcode')
      .then((QRCode) => QRCode.toString(url, { margin: 1, color: { dark: '#17191fff', light: '#ffffffff' } }))
      .then((svg) => { if (active) setQr(svg) })
      .catch(() => { if (active) setShowQr(false) })
    return () => { active = false }
  }, [showQr, qr, url])
  const canShare = typeof navigator.share === 'function'

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), COPIED_NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [copied])

  const share = async () => {
    if (canShare) {
      try {
        await navigator.share({ title: t.shareTitle(code), text: t.shareText(code), url })
        return
      } catch {
        // Cancelado o no disponible: se copia.
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt(t.copyLink, url)
    }
  }

  return (
    <div className="room-share">
      <code className="room-share-url">{url}</code>
      <button className="button secondary" type="button" onClick={() => void share()}>{canShare ? t.shareLink : t.copyLink}</button>
      <button className="button secondary" type="button" aria-expanded={showQr} onClick={() => setShowQr(!showQr)}>{showQr ? t.hideQr : t.showQr}</button>
      <span className="room-share-status" role="status">{copied ? t.linkCopied : ''}</span>
      {showQr && qr && (
        <figure className="room-qr">
          {/* SVG generado por la librería a partir de la URL de la sala. */}
          <div className="room-qr-code" role="img" aria-label={t.qrLabel(code)} dangerouslySetInnerHTML={{ __html: qr }} />
          <figcaption>{t.qrHint}</figcaption>
        </figure>
      )}
    </div>
  )
}

/** Botón con confirmación en línea, para acciones del anfitrión que no se pueden deshacer. */
export function ConfirmButton({ label, question, confirmLabel, cancelLabel, disabled, onConfirm, className = 'text-button is-danger' }: {
  label: string
  question: string
  confirmLabel: string
  cancelLabel: string
  disabled?: boolean
  onConfirm: () => void
  className?: string
}) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <button className={className} type="button" disabled={disabled} onClick={() => setAsking(true)}>{label}</button>
  return (
    <div className="end-game-confirm" role="alertdialog" aria-label={question}>
      <p>{question}</p>
      <button className="button primary danger" type="button" disabled={disabled} autoFocus onClick={() => { setAsking(false); onConfirm() }}>{confirmLabel}</button>
      <button className="button secondary" type="button" onClick={() => setAsking(false)}>{cancelLabel}</button>
    </div>
  )
}

/** Jugadores de la partida ausentes y sin nadie que juegue por ellos: mientras haya alguno, la partida está en pausa. */
export function absentPlayers(members: RoomMember[], playerIds: string[], myId: string | null): RoomMember[] {
  return members.filter((member) => playerIds.includes(member.id) && member.id !== myId && !member.isBot
    && !member.autoPlay && !member.expelled && member.connection === 'absent')
}

type AbsenceProps = {
  language: Language
  absent: RoomMember[]
  autoPlayed: RoomMember[]
  isHost: boolean
  pending: boolean
  /** Sin esta función el anfitrión no puede ceder el asiento al bot (en el póker actúa por el ausente desde su asiento). */
  onAutoPlay?: (memberId: string, on: boolean) => void
  onExpel: (memberId: string) => void
}

/** Aviso de pausa por ausencia, con las herramientas del anfitrión. */
export function AbsencePanel({ language, absent, autoPlayed, isHost, pending, onAutoPlay, onExpel }: AbsenceProps) {
  const t = presenceCopy[language]
  if (absent.length === 0 && autoPlayed.length === 0) return null
  return (
    <section className="absence-panel" aria-live="polite">
      {absent.length > 0 && <p className="absence-title" role="status">{t.paused(absent.map((member) => member.name))}</p>}
      {absent.length > 0 && isHost && <p className="dc-hint">{onAutoPlay ? t.pausedHost : t.pausedHostAct}</p>}
      {isHost && absent.map((member) => (
        <div className="absence-actions" key={member.id}>
          {onAutoPlay && <button className="button secondary" type="button" disabled={pending} onClick={() => onAutoPlay(member.id, true)}>{t.playFor(member.name)}</button>}
          <ConfirmButton
            label={t.expel(member.name)}
            question={t.expelConfirm(member.name)}
            confirmLabel={t.confirmExpel}
            cancelLabel={t.cancel}
            disabled={pending}
            onConfirm={() => onExpel(member.id)}
          />
        </div>
      ))}
      {autoPlayed.map((member) => (
        <div className="absence-actions" key={member.id}>
          <p className="dc-hint">{t.autoPlaying(member.name)}</p>
          {isHost && onAutoPlay && (
            <button className="text-button" type="button" disabled={pending} onClick={() => onAutoPlay(member.id, false)}>{t.stopPlayingFor(member.name)}</button>
          )}
        </div>
      ))}
    </section>
  )
}
