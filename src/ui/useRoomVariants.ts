import { useEffect, useState } from 'react'
import type { DigitalRoom } from '../domain/room'
import { defaultVariants, readVariants, sameVariants, type GameVariants, type VariantGame, type VariantPresets } from '../domain/variants'
import { setRoomVariantsInSupabase } from '../infrastructure/supabase/roomRepository'

/** Espera antes de publicar en la sala las reglas que está eligiendo el anfitrión, para no enviar cada clic. */
const VARIANTS_SYNC_MS = 400

/**
 * Reglas de la sala de espera. El anfitrión empieza con las que ya tenga la sala (si vuelve a entrar), sus
 * predeterminadas o las clásicas, y las va publicando en la sala; los demás leen las de la sala en directo.
 * `local`: partida en un solo dispositivo, sin sala que publicar.
 */
export function useRoomVariants<G extends VariantGame>(
  game: G,
  room: DigitalRoom,
  isHost: boolean,
  local: boolean,
  presets: VariantPresets | null,
  onRoomChange?: (room: DigitalRoom) => void,
): { variants: GameVariants[G]; setVariants: (variants: GameVariants[G]) => void; roomVariants: GameVariants[G] } {
  const roomVariants = readVariants(game, room.variants)
  const roomHasVariants = Object.keys((room.variants as object | undefined) ?? {}).length > 0
  const presetDefault = defaultVariants(game, presets ?? {})
  const [variants, setVariants] = useState<GameVariants[G]>(roomHasVariants ? roomVariants : presetDefault)

  const presetKey = JSON.stringify(presetDefault)
  useEffect(() => {
    if (!roomHasVariants) setVariants(presetDefault)
  }, [presetKey])

  const variantsKey = JSON.stringify(variants)
  const roomVariantsKey = JSON.stringify(roomVariants)
  useEffect(() => {
    if (!isHost || local || room.status !== 'waiting' || sameVariants(variants, roomVariants)) return
    const timer = window.setTimeout(() => {
      void setRoomVariantsInSupabase(room.id, variants).then((result) => { if (result.ok) onRoomChange?.(result.room) })
    }, VARIANTS_SYNC_MS)
    return () => window.clearTimeout(timer)
  }, [isHost, local, room.status, room.id, variantsKey, roomVariantsKey])

  return { variants, setVariants, roomVariants }
}
