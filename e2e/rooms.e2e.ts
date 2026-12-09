import { expect, test } from '@playwright/test'

// Salas con código contra el Supabase real (necesitan VITE_SUPABASE_ANON_KEY en .env.local). Crean una sala de invitado
// con un bot y la dejan caducar a los 30 minutos; no tocan ninguna cuenta.
const ROOMS: { name: string; path: string; players: number }[] = [
  { name: 'Ocho loco', path: '/digital/ocho-loco', players: 2 },
  { name: 'Corazones', path: '/digital/corazones', players: 4 },
  { name: 'Picas', path: '/digital/picas', players: 4 },
  { name: 'Gin Rummy', path: '/digital/gin-rummy', players: 2 },
  { name: 'Mus', path: '/digital/mus', players: 4 },
  { name: 'Klondike', path: '/digital/klondike', players: 1 },
  { name: 'Blackjack', path: '/digital/blackjack', players: 2 },
]

for (const room of ROOMS) {
  test(`${room.name}: sala con código, bots y primera mano`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(room.path)
    await page.getByLabel(/nombre temporal/i).fill('Prueba E2E')
    await page.getByRole('button', { name: /crear sala/i }).click()
    await expect(page.locator('.room-members')).toBeVisible({ timeout: 20_000 })
    const addBot = page.getByRole('button', { name: /añadir bot/i })
    for (let i = 1; i < room.players; i += 1) await addBot.click()
    await expect(page.locator('.room-member')).toHaveCount(room.players, { timeout: 20_000 })
    await page.locator('.digital-room-panel button.button.primary', { hasText: /empezar/i }).click()
    await expect(page.locator('.brisca-table, .kl-board')).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(2500)
    expect(errors).toEqual([])
  })
}
