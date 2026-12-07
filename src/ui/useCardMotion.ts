import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'

type Box = { x: number; y: number; width: number }

/** Curva de salida suave: arranca rápido y se posa sin frenazo. */
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)'
const MOVE_MS = 520
const ENTER_MS = 600
const FADE_MS = 360
const STAGGER_MS = 70
const MAX_STAGGER = 10
const FLIP_ID = 'card-flip'

/** Las animaciones se apagan desde Ajustes (clase `no-motion` en `<html>`). */
export function motionEnabled(): boolean {
  return typeof Element.prototype.animate === 'function' && !document.documentElement.classList.contains('no-motion')
}

/** Posición visible ahora mismo, con la animación en curso incluida, en coordenadas de documento. */
function visualBox(element: Element): Box {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + window.scrollX, y: rect.top + window.scrollY, width: rect.width }
}

/**
 * Posición de maqueta, sin transformaciones: `offsetLeft`/`offsetTop` no cambian con una animación
 * a medias, así que no hace falta cancelarla para saber adónde tiene que llegar la carta.
 */
function layoutBox(element: HTMLElement): Box {
  const parent = element.offsetParent as HTMLElement | null
  const origin = parent ? parent.getBoundingClientRect() : { left: -window.scrollX, top: -window.scrollY }
  return {
    x: origin.left + window.scrollX + (parent?.clientLeft ?? 0) + element.offsetLeft,
    y: origin.top + window.scrollY + (parent?.clientTop ?? 0) + element.offsetTop,
    width: element.offsetWidth,
  }
}

const same = (first: Box, second: Box) => Math.abs(first.x - second.x) < 0.5 && Math.abs(first.y - second.y) < 0.5

/**
 * Animación FLIP de las cartas de la mesa. Cada elemento con `data-flip-id` (el id de la carta) se desliza
 * desde donde estaba en el render anterior, aunque cambie de zona: mano, descarte o combinaciones.
 * Una carta nueva sale del elemento `data-flip-anchor` que indique su `data-flip-from` (el mazo o el
 * asiento de un jugador) o, si no tiene origen, aparece con un fundido. Solo se anima cuando cambian
 * las cartas (llegan, se van o cambian de grupo u orden), no por otros cambios de maqueta. Si un movimiento interrumpe
 * otro, sigue desde donde se ve la carta en ese momento.
 *
 * `viewKey` identifica de quién es la mesa que se ve. Si cambia (en un solo dispositivo, al pasar el móvil), la mesa
 * nueva aparece tal cual: si no, toda la mano de la otra persona llegaría volando del mazo como si robara.
 */
export function useCardMotion(root: RefObject<HTMLElement>, viewKey = '') {
  const positions = useRef(new Map<string, Box>())
  const dropped = useRef(new Map<string, Box>())
  const lastLayout = useRef('')
  const initialized = useRef(false)
  const lastViewKey = useRef(viewKey)

  useLayoutEffect(() => {
    const container = root.current
    if (!container) return
    const viewChanged = lastViewKey.current !== viewKey
    lastViewKey.current = viewKey
    const animate = motionEnabled() && !viewChanged
    const anchors = new Map<string, Box>()
    container.querySelectorAll<HTMLElement>('[data-flip-anchor]').forEach((element) => {
      anchors.set(element.dataset.flipAnchor as string, layoutBox(element))
    })

    const slots = [...container.querySelectorAll<HTMLElement>('[data-flip-id]')]
    // Qué cartas hay y en qué grupo y orden. Si no cambia, cualquier desplazamiento viene de otra cosa
    // (un texto que ocupa otra línea, un panel que se abre, las fuentes al cargar) y no se anima.
    const parents: Element[] = []
    const layout = slots.map((element) => {
      const parent = element.parentElement as Element
      if (!parents.includes(parent)) parents.push(parent)
      return `${parents.indexOf(parent)}:${element.dataset.flipId}`
    }).join('|')
    const cardsMoved = layout !== lastLayout.current || dropped.current.size > 0
    lastLayout.current = layout

    const next = new Map<string, Box>()
    let entering = 0
    slots.forEach((element) => {
      const id = element.dataset.flipId as string
      const now = layoutBox(element)
      next.set(id, now)
      if (!animate || !cardsMoved) return

      const previous = positions.current.get(id)
      const running = element.getAnimations().filter((animation) => animation.id === FLIP_ID)
      const release = dropped.current.get(id)
      // Sin cambio de sitio: se deja terminar el movimiento que hubiera.
      if (!release && previous && same(previous, now)) return

      const from = release ?? (running.length > 0 ? visualBox(element) : previous)
        ?? (element.dataset.flipFrom ? anchors.get(element.dataset.flipFrom) : undefined)
      running.forEach((animation) => animation.cancel())

      if (from) {
        const dx = from.x - now.x
        const dy = from.y - now.y
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
        const isNew = !previous && !release
        const delay = isNew ? Math.min(entering++, MAX_STAGGER) * STAGGER_MS : 0
        const scale = from.width / now.width
        const keyframes: Keyframe[] = isNew
          ? [
              { transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(-6deg)`, opacity: 0.4 },
              { opacity: 1, offset: 0.35 },
              { transform: 'none', opacity: 1 },
            ]
          : [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})` }, { transform: 'none' }]
        const animation = element.animate(keyframes, { duration: isNew ? ENTER_MS : MOVE_MS, easing: EASE_OUT, delay, fill: 'backwards' })
        animation.id = FLIP_ID
      } else if (initialized.current) {
        const animation = element.animate(
          [{ opacity: 0, transform: 'translateY(-10px) scale(.94)' }, { opacity: 1, transform: 'none' }],
          { duration: FADE_MS, easing: EASE_OUT, fill: 'backwards', delay: Math.min(entering++, MAX_STAGGER) * 45 },
        )
        animation.id = FLIP_ID
      }
    })
    positions.current = next
    dropped.current.clear()
    initialized.current = true
  })

  /** Guarda dónde se ve ahora una carta (por ejemplo, al soltarla tras arrastrarla) para animar desde ahí. */
  return useCallback((id: string, element: Element) => {
    dropped.current.set(id, visualBox(element))
  }, [])
}
