// Copied from Nextodo (app/src/platform.js).
// What kind of device and window the app is running in.

/** iPhone or iPad (iPads report themselves as Macs, but have a touch screen). */
export const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Opened from the Home Screen (installed), not in a browser tab. */
export const isInstalled =
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export const isTouch = window.matchMedia('(pointer: coarse)').matches

// Chrome and Edge offer their own install prompt. The browser announces it
// once, early, so it is caught here when the app starts and used later by the
// "Install" button.
let installPrompt = null
const listeners = new Set()
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault() // shown from our button instead of the browser's banner
  installPrompt = event
  listeners.forEach((fn) => fn(true))
})
window.addEventListener('appinstalled', () => {
  installPrompt = null
  listeners.forEach((fn) => fn(false))
})

export const canPromptInstall = () => installPrompt !== null

/** Calls fn(available) whenever the browser's install prompt appears or goes away. */
export function onInstallPromptChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Shows the browser's install prompt. Resolves true if the user installed. */
export async function promptInstall() {
  if (!installPrompt) return false
  const prompt = installPrompt
  installPrompt = null
  prompt.prompt()
  const { outcome } = await prompt.userChoice
  listeners.forEach((fn) => fn(false))
  return outcome === 'accepted'
}
