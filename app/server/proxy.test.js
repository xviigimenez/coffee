import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import proxy, { readSettings, sign } from './proxy.js'

const SECRET = 'x'.repeat(40)
const USERS = { gimenez: 'correct horse battery', friend: 'another long password' }
const at = (path, init) => new Request(`https://coffeen.gimas.com.br${path}`, init)
const page = { headers: { accept: 'text/html' } }
const passes = (res) => res.headers.get('x-middleware-next') === '1'
const sessionCookie = (res) => res.headers.get('set-cookie')?.split(';')[0]

function post(password) {
  const body = new FormData()
  body.set('password', password)
  return at('/login', { method: 'POST', body })
}

beforeEach(() => {
  process.env.COFFEEN_USERS = JSON.stringify(USERS)
  process.env.COFFEEN_SECRET = SECRET
})
afterEach(() => {
  delete process.env.COFFEEN_USERS
  delete process.env.COFFEEN_SECRET
})

describe('the login in front of the hosted app', () => {
  it('serves the app at the root, behind the login', async () => {
    const res = await proxy(at('/', page))
    expect(res.headers.get('location')).toBe('/login')
  })

  it('sends a visitor without the cookie to the login page', async () => {
    const res = await proxy(at('/', page))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/login')
  })

  it('refuses the app code itself without the cookie', async () => {
    const res = await proxy(at('/assets/index-abc.js'))
    expect(res.status).toBe(401)
  })

  it('lets the install files through, which hold only the name and icon', async () => {
    expect(passes(await proxy(at('/manifest.webmanifest')))).toBe(true)
    expect(passes(await proxy(at('/icon-192.png')))).toBe(true)
    expect(passes(await proxy(at('/favicon.ico')))).toBe(true) // Safari asks for it without the cookie
  })

  it('shows the login page', async () => {
    const res = await proxy(at('/login', page))
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('type="password"')
  })

  it('refuses a wrong password', async () => {
    const res = await proxy(post('wrong'))
    expect(res.status).toBe(401)
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(await res.text()).toContain('not right')
  })

  it('signs in with each person’s password and lets them in afterwards', async () => {
    for (const password of Object.values(USERS)) {
      const res = await proxy(post(password))
      expect(res.headers.get('location')).toBe('/')
      const cookie = res.headers.get('set-cookie')
      expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Lax/)
      expect(cookie).toMatch(/Max-Age=31536000/)
      expect(passes(await proxy(at('/', { headers: { cookie: sessionCookie(res) } })))).toBe(true)
    }
  })

  it('rejects a forged, expired or removed user’s cookie', async () => {
    const future = Math.floor(Date.now() / 1000) + 1000
    const forged = `coffeen_session=gimenez.${future}.not-a-signature`
    const expired = `coffeen_session=${sign(`gimenez.${Math.floor(Date.now() / 1000) - 10}`, SECRET)}`
    const removed = `coffeen_session=${sign(`stranger.${future}`, SECRET)}`
    const otherSecret = `coffeen_session=${sign(`gimenez.${future}`, 'y'.repeat(40))}`
    for (const cookie of [forged, expired, removed, otherSecret]) {
      expect(passes(await proxy(at('/', { headers: { cookie, accept: 'text/html' } })))).toBe(false)
    }
  })

  it('signs out by clearing the cookie', async () => {
    const res = await proxy(at('/logout'))
    expect(res.headers.get('set-cookie')).toMatch(/Max-Age=0/)
    expect(res.headers.get('location')).toBe('/login')
  })

  it('says what is wrong with the settings, without showing any value', () => {
    const say = (env) => readSettings(env).problem ?? 'ok'
    const good = { COFFEEN_USERS: JSON.stringify(USERS), COFFEEN_SECRET: SECRET }
    expect(say(good)).toBe('ok')
    expect(say({ ...good, COFFEEN_USERS: undefined })).toMatch(/COFFEEN_USERS is missing/)
    expect(say({ ...good, COFFEEN_USERS: '{\u201cgimenez\u201d:\u201ccorrect horse battery\u201d}' })).toMatch(/curly quotes/)
    expect(say({ ...good, COFFEEN_USERS: "{'gimenez':'x'}" })).toMatch(/not valid JSON/)
    expect(say({ ...good, COFFEEN_USERS: '{"Gimenez Correa":"correct horse battery"}' })).toMatch(/name "Gimenez Correa"/)
    expect(say({ ...good, COFFEEN_USERS: '{"gimenez":"short"}' })).toMatch(/at least 12/)
    expect(say({ ...good, COFFEEN_USERS: '{"gimenez":"short"}' })).not.toContain('short"')
    expect(say({ ...good, COFFEEN_SECRET: undefined })).toMatch(/COFFEEN_SECRET is missing/)
    expect(say({ ...good, COFFEEN_SECRET: 'abc' })).toMatch(/at least 32/)
    expect(say({ ...good, COFFEEN_USERS: `  ${JSON.stringify(USERS)}\n` })).toBe('ok') // stray spaces are fine
  })

  it('refuses everything when it is not configured, instead of opening up', async () => {
    delete process.env.COFFEEN_SECRET
    expect((await proxy(at('/', page))).status).toBe(503)
    process.env.COFFEEN_SECRET = SECRET
    process.env.COFFEEN_USERS = '{"gimenez":"short"}' // passwords must be 12 characters or more
    expect((await proxy(at('/', page))).status).toBe(503)
  })
})
