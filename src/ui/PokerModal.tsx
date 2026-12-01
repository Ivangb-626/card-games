import { useEffect, useId, useRef, type ReactNode } from 'react'

type Props = {
  title: string
  closeLabel: string
  onClose: () => void
  children: ReactNode
  /** `danger` resalta acciones que no se pueden deshacer, como acabar la partida. */
  tone?: 'default' | 'danger'
  wide?: boolean
}

/**
 * Ventana de diálogo de la mesa: se cierra con Escape, con la ✕ o al pulsar fuera, y devuelve el foco al
 * elemento que la abrió.
 */
export function PokerModal({ title, closeLabel, onClose, children, tone = 'default', wide = false }: Props) {
  const titleId = useId()
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const card = cardRef.current
    const first = card?.querySelector<HTMLElement>('[autofocus], input, select, textarea, button:not(.poker-modal-close)')
    first?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab' || !card) return
      // El foco no sale de la ventana mientras está abierta.
      const focusable = [...card.querySelectorAll<HTMLElement>('button, input, select, textarea, [href]')].filter((element) => !element.hasAttribute('disabled'))
      if (focusable.length === 0) return
      const [firstElement, lastElement] = [focusable[0], focusable[focusable.length - 1]]
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  return (
    <div className="poker-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div
        ref={cardRef}
        className={`poker-modal${tone === 'danger' ? ' is-danger' : ''}${wide ? ' is-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="poker-modal-head">
          <h2 id={titleId}>{title}</h2>
          <button className="poker-modal-close" type="button" aria-label={closeLabel} onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}
