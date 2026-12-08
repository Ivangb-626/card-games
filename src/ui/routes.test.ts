import { describe, expect, it } from 'vitest'
import { parseRoute, routePath, type Route } from './routes'

describe('parseRoute', () => {
  it('reads every screen at the site root', () => {
    expect(parseRoute('/', '/')).toEqual({ name: 'home' })
    expect(parseRoute('/fisico', '/')).toEqual({ name: 'physical-games' })
    expect(parseRoute('/fisico/chinchon/', '/')).toEqual({ name: 'physical' })
    expect(parseRoute('/fisico/poker', '/')).toEqual({ name: 'physical-poker' })
    expect(parseRoute('/digital', '/')).toEqual({ name: 'digital-games' })
    expect(parseRoute('/digital/chinchon', '/')).toEqual({ name: 'digital' })
    expect(parseRoute('/digital/poker', '/')).toEqual({ name: 'digital-poker' })
    expect(parseRoute('/cuenta', '/')).toEqual({ name: 'account' })
    expect(parseRoute('/aprender', '/')).toEqual({ name: 'learn' })
    expect(parseRoute('/aprender/poker', '/')).toEqual({ name: 'learn-poker' })
    expect(parseRoute('/aprender/cartas', '/')).toEqual({ name: 'learn-gallery' })
  })

  it('reads a room link and normalises its code', () => {
    expect(parseRoute('/sala/ab3k9z', '/')).toEqual({ name: 'room', code: 'AB3K9Z' })
  })

  it('rejects unknown paths and malformed room codes', () => {
    expect(parseRoute('/cartas', '/')).toBeNull()
    expect(parseRoute('/sala/', '/')).toBeNull()
    expect(parseRoute('/sala/AB-12', '/')).toBeNull()
  })

  it('works under a base path', () => {
    expect(parseRoute('/card-games/', '/card-games/')).toEqual({ name: 'home' })
    expect(parseRoute('/card-games', '/card-games/')).toEqual({ name: 'home' })
    expect(parseRoute('/card-games/sala/ABC123', '/card-games/')).toEqual({ name: 'room', code: 'ABC123' })
    expect(parseRoute('/otro/fisico', '/card-games/')).toBeNull()
  })
})

describe('routePath', () => {
  it('builds paths that parse back to the same route', () => {
    const routes: Route[] = [
      { name: 'home' },
      { name: 'physical-games' },
      { name: 'physical' },
      { name: 'physical-poker' },
      { name: 'digital-games' },
      { name: 'digital' },
      { name: 'digital-poker' },
      { name: 'room', code: 'ABC123' },
      { name: 'account' },
      { name: 'digital-ratscrew' },
      { name: 'ratscrew-local' },
      { name: 'chinchon-local' },
      { name: 'poker-local' },
      { name: 'settings' },
      { name: 'local-games' },
      { name: 'physical-poker-table' },
      { name: 'physical-poker-room' },
    ]
    for (const base of ['/', '/card-games/']) {
      for (const route of routes) expect(parseRoute(routePath(route, base), base)).toEqual(route)
    }
  })

  it('keeps the base path', () => {
    expect(routePath({ name: 'home' }, '/')).toBe('/')
    expect(routePath({ name: 'physical' }, '/card-games/')).toBe('/card-games/fisico/chinchon')
  })
})
