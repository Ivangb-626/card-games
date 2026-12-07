import { useState } from 'react'
import type { Language } from './language'

const copy = {
  es: {
    share: 'Compartir resultado',
    sharing: 'Preparando imagen…',
    downloaded: 'Imagen descargada',
    failed: 'No se pudo crear la imagen',
    winner: 'Gana',
    footer: 'Card Games',
  },
  en: {
    share: 'Share result',
    sharing: 'Preparing image…',
    downloaded: 'Image downloaded',
    failed: 'The image could not be created',
    winner: 'Wins',
    footer: 'Card Games',
  },
  it: {
    share: 'Condividi il risultato',
    sharing: 'Preparo l’immagine…',
    downloaded: 'Immagine scaricata',
    failed: 'Non è stato possibile creare l’immagine',
    winner: 'Vince',
    footer: 'Card Games',
  },
  eu: {
    share: 'Partekatu emaitza',
    sharing: 'Irudia prestatzen…',
    downloaded: 'Irudia deskargatuta',
    failed: 'Ezin izan da irudia sortu',
    winner: 'Irabazlea',
    footer: 'Card Games',
  },
} as const

export type ResultRow = {
  name: string
  /** Puntos, fichas o cartas, ya con su unidad. */
  value: string
  winner?: boolean
}

type Props = {
  language: Language
  /** Juego y modo, por ejemplo «Chinchón · Salas con código». */
  title: string
  /** Una línea de resumen: ganador, rondas, manos… */
  subtitle: string
  rows: ResultRow[]
}

const SIZE = 1080
const MAX_ROWS = 9

/** Dibuja el resultado en una imagen cuadrada con los colores de la mesa. No se guarda en ningún sitio. */
function drawResult(language: Language, title: string, subtitle: string, rows: ResultRow[]): Promise<Blob | null> {
  const t = copy[language]
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) return Promise.resolve(null)
  const font = (weight: number, size: number) => `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`

  const felt = context.createRadialGradient(SIZE / 2, SIZE * 0.4, 80, SIZE / 2, SIZE / 2, SIZE * 0.75)
  felt.addColorStop(0, '#1f5b45')
  felt.addColorStop(1, '#10241d')
  context.fillStyle = felt
  context.fillRect(0, 0, SIZE, SIZE)

  context.fillStyle = '#f1bd42'
  context.font = font(700, 34)
  context.fillText(title.toUpperCase(), 80, 130)
  context.fillStyle = '#f7f4ec'
  context.font = font(800, 64)
  context.fillText(subtitle, 80, 220, SIZE - 160)

  const shown = rows.slice(0, MAX_ROWS)
  const rowHeight = Math.min(84, 560 / Math.max(shown.length, 1))
  shown.forEach((row, index) => {
    const y = 320 + index * rowHeight
    if (row.winner) {
      context.fillStyle = 'rgba(241, 189, 66, 0.18)'
      context.fillRect(60, y - rowHeight * 0.68, SIZE - 120, rowHeight * 0.9)
    }
    context.fillStyle = row.winner ? '#f1bd42' : '#f7f4ec'
    context.font = font(row.winner ? 800 : 600, 40)
    context.fillText(`${index + 1}. ${row.name}${row.winner ? ` · ${t.winner}` : ''}`, 80, y, SIZE - 420)
    context.textAlign = 'right'
    context.font = font(700, 40)
    context.fillText(row.value, SIZE - 80, y)
    context.textAlign = 'left'
  })

  context.fillStyle = 'rgba(247, 244, 236, 0.7)'
  context.font = font(600, 30)
  context.fillText(t.footer, 80, SIZE - 70)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

/**
 * Botón para compartir el resultado final como imagen: con el menú de compartir del móvil si puede enviar archivos
 * y, si no, descargándola. La imagen se crea en el momento y no se guarda.
 */
export function ShareResultButton({ language, title, subtitle, rows }: Props) {
  const t = copy[language]
  const [status, setStatus] = useState<'idle' | 'busy' | 'downloaded' | 'failed'>('idle')

  const share = async () => {
    setStatus('busy')
    const blob = await drawResult(language, title, subtitle, rows)
    if (!blob) return setStatus('failed')
    const file = new File([blob], 'card-games-resultado.png', { type: 'image/png' })
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${title} · ${subtitle}` })
        return setStatus('idle')
      } catch {
        // Cancelado: se ofrece la descarga.
      }
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('downloaded')
  }

  return (
    <>
      <button className="button secondary" type="button" disabled={status === 'busy'} onClick={() => void share()}>
        {status === 'busy' ? t.sharing : t.share}
      </button>
      {(status === 'downloaded' || status === 'failed') && (
        <span className="share-result-status" role="status">{status === 'downloaded' ? t.downloaded : t.failed}</span>
      )}
    </>
  )
}
