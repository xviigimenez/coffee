// The login in front of the hosted app (Vercel "Routing Middleware").
//
// Vercel runs this before answering any request, so nothing of the app (not
// even its code) reaches someone who is not signed in. It is not part of the
// app itself: locally, `npm run dev` and `vite preview` do not run it.
//
// Who may enter is set in the Vercel project's environment variables, never
// in the code:
//   COFFEEN_USERS   JSON with one password per person: {"gimenez":"…","friend":"…"}
//   COFFEEN_SECRET  a long random text that signs the sign-in cookie
// Without both, everything is refused (the site fails closed).
//
// Signing in sets a cookie that lasts a year, so an installed app stays
// signed in. /logout signs out on that device.
//
// Copied from Nextodo (app/server/proxy.js), with its own names: Coffeen lives
// at the root of coffeen.gimas.com.br.

import { createHmac, timingSafeEqual } from 'node:crypto'
import { next } from '@vercel/functions'
import { loginPage } from './login-page.js'

const COOKIE = 'coffeen_session'
const YEAR = 365 * 24 * 60 * 60 // seconds

// What the browser fetches without the sign-in cookie, and reveals nothing
// but the name and icon: needed to install the app on a phone.
const OPEN = new Set([
  '/manifest.webmanifest',
  '/favicon.ico', // browsers ask for it on their own, often without the cookie
  '/favicon-16.png',
  '/favicon-32.png',
  '/favicon-48.png',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/fonts/im-fell-english-latin.woff2', // the login page's fonts: free fonts, nothing private
  '/fonts/work-sans-latin.woff2',
])

export default async function proxy(request) {
  const url = new URL(request.url)
  const path = url.pathname

  if (OPEN.has(path)) return next()

  const { users, secret, problem } = readSettings()
  if (problem) {
    return new Response(
      `Coffeen is not configured yet.\n\n${problem}\n\nFix it in the Vercel project's Settings > Environment Variables (Production), then redeploy.\n`,
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } },
    )
  }

  if (path === '/login') {
    if (request.method === 'POST') return signIn(request, users, secret)
    return html(loginPage())
  }
  if (path === '/logout') {
    return redirect('/login', cookie('', 0))
  }

  if (signedIn(request, users, secret)) return next()

  // Pages go to the login; anything else is simply refused.
  const wantsPage = request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html')
  return wantsPage ? redirect('/login') : new Response('Sign in first.', { status: 401 })
}

async function signIn(request, users, secret) {
  let password = ''
  try {
    password = String((await request.formData()).get('password') ?? '')
  } catch {
    // An empty or broken form is simply a wrong password.
  }
  const name = Object.keys(users).find((n) => same(users[n], password))
  if (!name) {
    await new Promise((r) => setTimeout(r, 600)) // slows down guessing
    return html(loginPage({ wrong: true }), 401)
  }
  const expires = Math.floor(Date.now() / 1000) + YEAR
  return redirect('/', cookie(sign(`${name}.${expires}`, secret), YEAR))
}

/** Whether the request carries a valid, unexpired cookie for a current user. */
export function signedIn(request, users, secret) {
  const value = readCookie(request.headers.get('cookie') ?? '', COOKIE)
  if (!value) return false
  const [name, expires, signature] = value.split('.')
  if (!name || !expires || !signature) return false
  if (!Object.hasOwn(users, name)) return false // removed from the list: signed out
  if (Number(expires) * 1000 < Date.now()) return false
  return same(sign(`${name}.${expires}`, secret).split('.')[2], signature)
}

/** "name.expires" followed by its signature, so the cookie cannot be forged. */
export function sign(payload, secret) {
  return `${payload}.${createHmac('sha256', secret).update(payload).digest('base64url')}`
}

// Reads the settings. Returns { users, secret } or { problem }, where problem
// says what to fix in plain words. It names settings, never their values.
export function readSettings(env = process.env) {
  const raw = env.COFFEEN_USERS
  const secret = env.COFFEEN_SECRET
  if (!raw) return { problem: 'COFFEEN_USERS is missing in this deployment.' }
  let users
  try {
    users = JSON.parse(raw.trim())
  } catch {
    const curly = /[“”‘’]/.test(raw)
    return {
      problem: curly
        ? 'COFFEEN_USERS has curly quotes. Use straight quotes: {"name":"password"}.'
        : 'COFFEEN_USERS is not valid JSON. It should look like {"name":"password","other":"password"}.',
    }
  }
  if (!users || typeof users !== 'object' || Array.isArray(users) || Object.keys(users).length === 0) {
    return { problem: 'COFFEEN_USERS should be a list of names and passwords: {"name":"password"}.' }
  }
  for (const [name, password] of Object.entries(users)) {
    if (!/^[a-z0-9_-]+$/i.test(name)) {
      return { problem: `COFFEEN_USERS: the name "${name}" may only use letters without accents, digits, - and _.` }
    }
    if (typeof password !== 'string' || password.length < 12) {
      return { problem: `COFFEEN_USERS: the password for "${name}" must have at least 12 characters.` }
    }
  }
  if (!secret) return { problem: 'COFFEEN_SECRET is missing in this deployment.' }
  if (secret.length < 32) return { problem: 'COFFEEN_SECRET must have at least 32 characters.' }
  return { users, secret }
}

function readCookie(header, name) {
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return null
}

// Compares in constant time, so the time taken does not hint at the answer.
function same(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

function cookie(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`
}

function redirect(location, setCookie) {
  const headers = { Location: location }
  if (setCookie) headers['Set-Cookie'] = setCookie
  return new Response(null, { status: 303, headers })
}

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
