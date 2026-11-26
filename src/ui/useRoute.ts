import { useCallback, useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { parseRoute, routePath, sameRoute, type Route } from './routes'

const BASE = import.meta.env.BASE_URL

function currentRoute(): Route | null {
  return parseRoute(window.location.pathname, BASE)
}

/** Router mínimo sobre la History API: cada pantalla tiene su URL y funciona el botón atrás. */
export function useRoute() {
  const [route, setRoute] = useState<Route>(() => currentRoute() ?? { name: 'home' })

  useEffect(() => {
    // Una URL desconocida se sustituye por el inicio sin dejar rastro en el historial.
    if (!currentRoute()) window.history.replaceState(null, '', routePath({ name: 'home' }, BASE))
    const onPopState = () => setRoute(currentRoute() ?? { name: 'home' })
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = useCallback((next: Route, options: { replace?: boolean } = {}) => {
    const path = routePath(next, BASE)
    if (path !== window.location.pathname) {
      if (options.replace) window.history.replaceState(null, '', path)
      else window.history.pushState(null, '', path)
    }
    setRoute((current) => sameRoute(current, next) ? current : next)
    if (!options.replace) window.scrollTo({ top: 0 })
  }, [])

  /** Propiedades de un enlace interno: URL real para abrir en otra pestaña y navegación sin recarga. */
  const linkProps = useCallback((target: Route) => ({
    href: routePath(target, BASE),
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      navigate(target)
    },
  }), [navigate])

  return { route, navigate, linkProps }
}
