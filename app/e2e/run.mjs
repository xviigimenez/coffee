// Browser checks of the built app, at phone size (390×844, touch).
// Run with: npm run build && npm run e2e   (uses Playwright's Chromium, pre-installed in Claude's
// cloud sessions; elsewhere install it with `npx playwright install chromium`)
//
// Each check prints ✓ or ✗; screenshots go to e2e/shots/ (not committed).

import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const PORT = 4180
const APP = `http://127.0.0.1:${PORT}/`
const shots = new URL('./shots/', import.meta.url).pathname
mkdirSync(shots, { recursive: true })

// The built app, served by Vite (in its own process group, so stopping it
// also stops anything it started).
const server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true })
const stop = () => {
  try { process.kill(-server.pid) } catch {}
}
process.on('exit', stop)
for (let i = 0; i < 50; i++) {
  try { await fetch(APP); break } catch { await new Promise((r) => setTimeout(r, 200)) }
}

let failed = 0
const check = (ok, what) => {
  console.log(`${ok ? '✓' : '✗'} ${what}`)
  if (!ok) failed++
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

await page.goto(APP)
await page.getByText('Dismiss', { exact: false }).count() // notices may show; they are dismissed below
const ok = page.getByRole('button', { name: 'Dismiss' })
if (await ok.count()) await ok.click()

// 1. First launch: no roast yet, so Log asks for one.
check(await page.getByText('First, a roast.').isVisible(), 'first launch asks for a roast')
await page.screenshot({ path: shots + '1-first-launch.png' })

// Saving without a roast or verdict says what is missing.
await page.getByRole('button', { name: 'Log this cup' }).click()
check((await page.getByRole('alert').textContent()).includes('Pick a roast.'), 'saving without a roast says so')

// 2. Add the first roast from Log, with a new tasting note and a colour.
await page.getByText('First, a roast.').click()
await page.getByPlaceholder('Guji Natural').fill('Guji Natural')
await page.getByPlaceholder('Who roasted it').fill('Little Kiln')
await page.getByRole('button', { name: '+ New note' }).click()
await page.getByLabel('New tasting note').fill('Blueberry')
await page.getByLabel('New tasting note').press('Enter')
await page.getByRole('button', { name: 'Violet' }).click()
await page.screenshot({ path: shots + '2-new-roast.png' })
await page.getByRole('button', { name: 'Add roast' }).click()
check(await page.getByRole('button', { name: 'Guji Natural' }).getAttribute('aria-pressed') === 'true', 'the new roast is chosen on Log')

// 3. Pick a method: its starting grams fill in, and the ratio follows.
await page.getByRole('button', { name: 'French Press' }).click()
check(await page.getByLabel('coffee, grams').inputValue() === '30' && await page.getByLabel('water, grams').inputValue() === '500', 'French Press fills in 30 g / 500 g')
check((await page.locator('.ratio').textContent()).includes('16.7'), 'the ratio shows 1 : 16.7')
await page.getByRole('button', { name: 'More coffee' }).click()
check((await page.locator('.ratio').textContent()).includes('16.1'), '+1 g of coffee changes the ratio to 1 : 16.1')
await page.getByLabel('water, grams').fill('480')
await page.getByLabel('water, grams').press('Enter')
check((await page.locator('.ratio').textContent()).includes('15.5'), 'typed water counts (31 g / 480 g → 1 : 15.5)')

// 4. Verdict and note, then save.
await page.getByRole('button', { name: '5 of 5' }).click()
check(await page.locator('.verdict-word').textContent() === 'Take it to the grave', 'five skulls: "Take it to the grave"')
await page.getByPlaceholder('A line about it (optional)').fill('Blueberry, for real.')
await page.screenshot({ path: shots + '3-log-filled.png' })
await page.getByRole('button', { name: 'Log this cup' }).click()
check(await page.getByText('Logged.').isVisible(), 'saving shows "Logged."')
await page.waitForTimeout(1700)
check(await page.getByRole('button', { name: '5 of 5' }).getAttribute('aria-pressed') === 'false', 'the verdict resets for the next cup')

// 5. After a reload, the brew is in Brews with the right ratio.
await page.reload()
await page.getByRole('button', { name: 'Brews' }).click()
const brew = page.locator('.brew').first()
check(await brew.isVisible(), 'the brew survives a reload')
check((await brew.textContent()).includes('31 g → 480 g') && (await brew.textContent()).includes('1:15.5'), 'Brews shows 31 g → 480 g · 1:15.5')
check((await brew.textContent()).includes('Guji Natural · Little Kiln'), 'Brews shows the roast and roaster')
check(await page.getByRole('heading', { name: 'Today' }).isVisible(), 'grouped under Today')
await page.screenshot({ path: shots + '4-brews.png' })

// 6. Back on Log, French Press is still chosen and its last grams come back.
await page.getByRole('button', { name: 'Log' }).click()
await page.getByRole('button', { name: 'V60' }).click()
await page.getByRole('button', { name: 'French Press' }).click()
check(await page.getByLabel('coffee, grams').inputValue() === '31' && await page.getByLabel('water, grams').inputValue() === '480', 'French Press now fills in its last brew (31 g / 480 g)')

// 7. Roasts tab: the shelf, and editing a roast.
await page.getByRole('button', { name: 'Roasts' }).click()
check((await page.locator('.shelf').textContent()).includes('1 cup'), 'the shelf counts the cup')
await page.screenshot({ path: shots + '5-roasts.png' })
await page.locator('.shelf .tile').first().click()
await page.getByRole('button', { name: 'Teal' }).click()
await page.getByRole('button', { name: 'Save roast' }).click()
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('coffeen.v1')))
check(saved.roasts[0].color === 'teal' && saved.tags[0].name === 'blueberry', 'editing the roast saves its colour; the note was saved')

// 8. Offline: once loaded, the app opens without the network.
await page.goto(APP)
await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 5000 }).catch(() => {})
await context.setOffline(true)
await page.reload()
check(await page.getByRole('heading', { name: "What's in the cup?" }).isVisible(), 'opens offline')
await context.setOffline(false)

check(errors.length === 0, `no errors in the console${errors.length ? ': ' + errors.join(' | ') : ''}`)

await browser.close()
stop()
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
