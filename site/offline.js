// Keeps a copy on the phone so the plan opens without a signal. It only ever fetches this site's own files.
// The page is one file and the scenery is named after its contents, so a copy is never half old and half new.
const NAME = 'really-them-' + '3edd4ea6', LASTING = /\.woff2$|\/scene\.\w{8}\.js$/
const FILES = ['./', 'scene.82642852.js', 'fonts/averia-serif-libre-latin-400-normal.woff2', 'fonts/averia-serif-libre-latin-700-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2']
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => f === './' ? new Request(f, { cache: 'reload' }) : f))).then(() => skipWaiting())))
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('really-them-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())))
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return
  const copy = () => caches.match(e.request, { ignoreSearch: true })
  if (LASTING.test(new URL(e.request.url).pathname)) return e.respondWith(copy().then(r => r || fetch(e.request).then(n => { if (n.ok) { const mine = n.clone(); caches.open(NAME).then(c => c.put(e.request, mine)) } return n })))
  // a server that takes the call and never answers must not leave the page blank: after three seconds the copy opens, if there is one
  const slow = new Promise(done => setTimeout(() => copy().then(r => r && done(r)), 3000))
  // the whole page has to arrive, not only its first bytes, before it counts as an answer
  const whole = async r => e.request.mode === 'navigate' && r.ok && !r.redirected ? new Response(await r.blob(), r) : r
  e.respondWith(Promise.race([slow, fetch(e.request).then(async r => (r.status >= 500 && await copy()) || whole(r)).catch(async () => (await copy()) || Response.error())]))
})
