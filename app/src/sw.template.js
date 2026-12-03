// Service worker: a small script the browser keeps running beside the app.
// It stores the app's files on the device so Coffeen opens without internet.
// The build fills in the two placeholders below (see vite.config.js).

const CACHE = 'coffeen-__VERSION__'
const ASSETS = __ASSETS__

// First visit (or new version): download and store every file of the app.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)))
  self.skipWaiting()
})

// A new version took over: delete the files of the old ones.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

// Every request: answer from the stored files, and only go to the network
// (ignoreVary: the app's scripts and fonts are asked for with an Origin header
// that the stored copies were not; a server answering "Vary: Origin" would
// otherwise make them miss offline)
// for something that is not stored.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  event.respondWith(
    caches
      .match(event.request, { ignoreSearch: true, ignoreVary: true })
      .then((stored) => stored ?? fetch(event.request)),
  )
})
