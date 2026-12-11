import { useCallback, useEffect, useState } from 'react'
import { subscribeToGame } from '../infrastructure/supabase/gameRepository'

/** ARQ-01: hook compartido para el patrón de sincronización que se repetía igual en varios componentes de sala
 * (Brisca, Escoba, Cinquillo, Ratscrew, Siete y medio, Tute): carga inicial, Realtime y un sondeo de respaldo por si
 * se pierde algún aviso. `DigitalChinchonRoom` no lo usa porque su fuente de datos admite partida local además de
 * sala (abstracción `source` propia), distinta de esta.
 */
export function useGameSync<T extends { version: number }>(
  roomId: string,
  roomStatus: string,
  load: () => Promise<T | null>,
  refreshMs = 3000,
) {
  const [snapshot, setSnapshot] = useState<T | null>(null)

  const reload = useCallback(async () => {
    const next = await load()
    if (next) setSnapshot((current) => current && current.version > next.version ? current : next)
  }, [load])

  useEffect(() => {
    void reload()
    const unsubscribe = subscribeToGame(roomId, () => { void reload() })
    // Respaldo por si se pierde algún aviso de Realtime.
    const interval = window.setInterval(() => { void reload() }, refreshMs)
    return () => {
      unsubscribe?.()
      window.clearInterval(interval)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, roomId, roomStatus])

  return { snapshot, setSnapshot, reload }
}
