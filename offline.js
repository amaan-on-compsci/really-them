// Keeps a copy on the phone so the plan opens without a signal. It only ever fetches this site's own files.
const NAME = 'really-them-3', FILES = ['./', 'style.css', 'app.js', 'scene.js', 'fonts/averia-serif-libre-latin-400-normal.woff2', 'fonts/averia-serif-libre-latin-700-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2']
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())))
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('really-them-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())))
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(NAME).then(c => c.put(e.request, copy)) } return r }).catch(() => caches.match(e.request, { ignoreSearch: true })))
})
