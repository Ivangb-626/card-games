import type { CSSProperties } from 'react'
import { isProfileAvatar, isProfileColor, type ProfileAvatar, type ProfileColor } from '../domain/profile'

export const AVATAR_GLYPHS: Record<ProfileAvatar, string> = {
  spade: '♠',
  heart: '♥',
  diamond: '♦',
  club: '♣',
  joker: '🃏',
  crown: '♛',
  star: '★',
  moon: '☾',
  fox: '🦊',
  owl: '🦉',
  cat: '🐱',
  frog: '🐸',
}

export const COLOR_VALUES: Record<ProfileColor, string> = {
  yellow: '#f1bd42',
  coral: '#ff765f',
  lilac: '#aaa4ff',
  mint: '#6fdcb0',
  sky: '#6cc4ff',
  rose: '#ff8fc8',
  orange: '#ff9f43',
  lime: '#b8e05a',
}

type Props = {
  name: string
  avatar?: string | null
  color?: string | null
  /** Foto de perfil: si la hay, sustituye al avatar predefinido. */
  photoUrl?: string | null
  size?: 'small' | 'large'
}

/** Avatar del jugador. Sin perfil (invitados y bots) muestra la inicial del nombre en gris. */
export function PlayerAvatar({ name, avatar, color, photoUrl, size = 'small' }: Props) {
  if (photoUrl) {
    const ring = isProfileColor(color) ? COLOR_VALUES[color] : undefined
    return (
      <span className={`player-avatar is-${size} has-photo`} style={ring ? { '--player-color': ring } as CSSProperties : undefined} aria-hidden="true">
        <img src={photoUrl} alt="" loading="lazy" decoding="async" />
      </span>
    )
  }
  const glyph = isProfileAvatar(avatar) ? AVATAR_GLYPHS[avatar] : (name.trim()[0] ?? '?').toUpperCase()
  const tint = isProfileColor(color) ? COLOR_VALUES[color] : undefined
  return (
    <span
      className={`player-avatar is-${size}${tint ? ' has-color' : ''}`}
      style={tint ? { '--player-color': tint } as CSSProperties : undefined}
      aria-hidden="true"
    >{glyph}</span>
  )
}
