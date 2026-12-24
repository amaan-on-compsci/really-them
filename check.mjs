// node check.mjs : uses the page like a person would and checks what it promises. About half a minute.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright'
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }
const server = http.createServer((q, r) => { const f = path.join('site', q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(b || '') }) })
await new Promise(r => server.listen(0, r)); const url = `http://localhost:${server.address().port}/`
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] }).catch(() => chromium.launch())
const out = 'shots/check'; fs.mkdirSync(out, { recursive: true })
const log = `${out}/result-${process.argv[2] || 'all'}.txt`; fs.writeFileSync(log, ''); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok    ' : 'FAIL  ') + t); fs.appendFileSync(log, (ok ? 'ok    ' : 'FAIL  ') + t + '\n') }
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const plan = { people: [{ n: 'Zara', t: '555 0142' }, { n: 'Grandpa Joe', t: '' }], other: { n: 'Aunt Noor', t: '555 0177' }, ask: 'What did we eat last time we were together?', agreed: [true, true, true, true], done: true }
const seeded = async (opts = {}) => { const c = await browser.newContext({ ...phone, ...opts }); await c.addInitScript(p => { if (!localStorage.getItem('really-them')) localStorage.setItem('really-them', JSON.stringify(p)) }, plan); return c }
const watch = (p, name) => { const e = []; p.on('pageerror', x => e.push(x.message)); p.on('console', m => m.type() === 'error' && e.push(m.text())); return () => say(!e.length, name + ': no errors' + (e.length ? ' ' + e.slice(0, 3).join(' | ') : '')) }

async function walk(name, opts, press) {           // start to finish, then come back
  const c = await browser.newContext(opts), p = await c.newPage(), done = watch(p, name), asked = []; p.setDefaultTimeout(9000); p.on('request', r => asked.push(r.url()))
  let last = ''; p.on('close', () => console.log('      last moment: ' + last)); const t0 = Date.now(); await p.goto(url); const at = id => { last = id; return p.waitForSelector('#m-' + id, { timeout: 15000 }) }
  await at('open'); await press(p, '.go'); await at('ready'); await press(p, '.go'); await at('ring'); await press(p, '.go'); await at('voice'); await press(p, '.go'); await at('quiet'); await press(p, '.go'); await at('home'); await press(p, '.go'); await at('who')
  const overflow = []; const wide = async id => { if (await p.evaluate(() => document.documentElement.scrollWidth) > p.viewportSize().width + 1) overflow.push(id) }
  await wide('who'); await p.fill('#n', '<b>Zara</b>'); await p.fill('#t', '555 0142'); await press(p, 'form .strong'); await press(p, '.moment > .go'); await at('other'); await wide('other'); await p.fill('#n', 'Aunt Noor'); await press(p, '.moment > .go'); await at('ask'); await wide('ask'); await press(p, '.choices button'); await press(p, '.moment > .go'); await at('never'); await wide('never')
  await p.$eval('.moment > .go', b => b.click()); say(await p.$('#m-never'), name + ': cannot agree before all four are tapped')
  say(true, name + ': at the promises'); for (let i = 1; i < 5; i++) await press(p, `.vows li:nth-child(${i}) button`)
  await press(p, '.moment > .go'); await at('tryit'); await wide('tryit'); await press(p, '.moment > .go'); await at('keep'); await wide('keep')
  await p.reload(); await at('keep'); say((await p.textContent('.dials')).includes('<b>Zara</b>'), name + ': plan is kept after closing, and a name is only ever text')
  const small = await p.$$eval('button:not([hidden]), a.dial, input', b => b.filter(x => x.offsetParent && x.offsetHeight < 47).map(x => x.textContent.slice(0, 20))); say(!small.length, name + ': every control is at least 48px tall ' + small)
  say(!overflow.length, name + ': nothing wider than the screen ' + overflow); say(asked.every(u => u.startsWith(url) || /^(data|blob):/.test(u)), `${name}: ${asked.length} requests, all for its own files`)
  done(); say(await p.evaluate(() => fetch('https://example.com/').then(() => false, () => true)), name + ': the page is blocked from sending anything out')
  console.log(`      ${name} took ${((Date.now() - t0) / 1000).toFixed(0)}s`); await c.close()
}
const tap = (p, s) => p.click(s), key = async (p, s) => { await p.focus(s); await p.keyboard.press('Enter') }
const jobs = {
  walkPhone: () => walk('phone', phone, tap),
  walkKeys: () => walk('keyboard, 320px, calm motion', { viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' }, key),
  async paper() { const c = await seeded(), p = await c.newPage(); await p.goto(url); await p.waitForSelector('#m-keep'); await p.evaluate(() => dispatchEvent(new Event('beforeprint'))); await p.emulateMedia({ media: 'print' }); await p.setViewportSize({ width: 700, height: 1000 }); await p.screenshot({ path: out + '/paper.png' }); const b = await p.pdf({ path: out + '/paper.pdf', format: 'A4', preferCSSPageSize: true }).catch(() => null); if (b) { const n = (b.toString('latin1').match(/\/Type \/Page\b/g) || []).length; say(n === 1, 'paper: one page, got ' + n) } await c.close() },
  async picture() { const c = await seeded({ isMobile: false, hasTouch: false }), p = await c.newPage(), done = watch(p, 'picture'); await p.goto(url); await p.waitForSelector('#shore.up', { timeout: 15000 }); await p.waitForTimeout(3500); const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Make a picture to send')]); await d.saveAs(out + '/picture.jpg'); say(true, 'picture: saved'); done(); await c.close() },
  async flat() { const c = await browser.newContext(phone); await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a) }; Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked') } }) }); const p = await c.newPage(); await p.goto(url); await p.waitForTimeout(3500); await p.screenshot({ path: out + '/flat-open.png' }); for (const s of ['ready', 'ring', 'voice', 'quiet', 'home', 'who']) { await p.click('.go'); await p.waitForSelector('#m-' + s, { timeout: 8000 }); if (s === 'voice') { await p.waitForTimeout(800); await p.screenshot({ path: out + '/flat-voice.png' }) } } say(true, 'no 3D and no storage: still works'); await c.close() },
  async offline() { const c = await seeded(), p = await c.newPage(); await p.goto(url + 'offline.js'); await p.evaluate(() => caches.open('somebody-elses-page')); await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500); await c.setOffline(true); await p.reload(); await p.waitForSelector('#m-keep', { timeout: 8000 }); say(true, 'offline: the plan opens without a signal'); say(await p.evaluate(() => caches.has('somebody-elses-page')), 'offline: leaves other pages at this address alone'); await c.close() },
  async back() {                                     // the phone's own Back button, and nobody left out
    const c = await browser.newContext(phone), p = await c.newPage(), done = watch(p, 'back'); p.setDefaultTimeout(9000)
    const at = id => p.waitForSelector('#m-' + id), fits = async n => say(await p.evaluate(() => [...document.querySelectorAll('#names .on')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth })), n)
    await p.goto('about:blank'); await p.goto(url); await at('open'); await p.tap('.go'); await at('ready'); await p.tap('.wire'); await at('who')
    await p.fill('#n', 'Mum'); await p.fill('#t', 'call me maybe'); await p.tap('form .strong'); say((await p.textContent('#bad')).length > 10, 'back: says when a number is not a number')
    await p.screenshot({ path: out + '/number.png' })
    await p.fill('#t', ''); await p.tap('#now'); await at('help'); await p.goBack(); await at('who'); say(await p.inputValue('#n') === 'Mum', 'back: from the urgent page to where they were, half-typed name kept')
    await p.tap('form .strong'); await p.tap('.wire.strong'); await p.fill('#n', 'Great-Grandmother Aurelia'); await p.fill('#t', '\u0665\u0665\u0665 0142'); await p.tap('form .strong'); await p.waitForSelector('#shore.up'); await p.waitForTimeout(4500); await fits('back: long names stay on screen'); await p.screenshot({ path: out + '/long-name.png' })
    await p.tap('.moment > .go'); await at('other'); await p.goBack(); await at('who'); await p.goBack(); await at('ready'); await p.goBack(); await at('open'); say(true, 'back: one step at a time to the start')
    await p.goForward(); await at('ready'); await p.goForward(); await at('who'); await p.reload(); await at('who'); say(true, 'back: a reload stays on the same step')
    await p.tap('#now'); await at('help'); const t = await p.textContent('.dials'); say(t.includes('Mum') && t.includes('contacts') && await p.$('a.dial[href="tel:5550142"]'), 'back: a person without a number is still listed, other digits still dial')
    await p.waitForTimeout(900); await p.screenshot({ path: out + '/help.png' }); await p.tap('.jump'); await p.waitForTimeout(1200); say(await p.evaluate(() => document.activeElement.getBoundingClientRect().top < 200), 'back: already paid is one tap away'); await p.screenshot({ path: out + '/paid.png' })
    done(); await c.close()
  },
  async usa() {                                      // a number to ring in the United States, after the real person and the bank
    const c = await seeded(), p = await c.newPage(), done = watch(p, 'usa'); await p.goto(url); await p.waitForSelector('#m-keep'); await p.tap('#now'); await p.waitForSelector('#m-help'); await p.tap('.choices.short button:has-text("United States")')
    const t = await p.textContent('#m-help'), spots = ['Hang up now', 'Ring the real person', 'Ring your bank now', 'Elder Fraud Hotline', 'ReportFraud'].map(x => t.indexOf(x)); say(spots.every((x, i) => x > (i ? spots[i - 1] : -1)), 'usa: hang up, the real person, the bank, and only then the hotline')
    say(await p.$('.report a[href="tel:+18333728311"]') && t.includes('60 or older') && t.includes('10 am to 6 pm Eastern'), 'usa: the hotline can be rung, and says who it is for and when')
    await p.$eval('.report', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500); await p.screenshot({ path: out + '/usa.png' }); done(); await c.close()
  },
  async large() {                                    // text at 200% on small phones: nothing off the side, and help still on the first screen
    for (const [w, h] of [[320, 640], [360, 640], [390, 844]]) { const c = await seeded({ viewport: { width: w, height: h }, isMobile: false, reducedMotion: 'reduce' }), p = await c.newPage(), wide = []; await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%' })); await p.goto(url); await p.waitForSelector('#m-keep')
      for (const id of ['open', 'ready', 'ring', 'voice', 'quiet', 'home', 'who', 'other', 'ask', 'never', 'tryit', 'keep', 'sources', 'help']) { await p.evaluate(id => dispatchEvent(new PopStateEvent('popstate', { state: { at: id, depth: 1 } })), id); await p.waitForSelector('#m-' + id); if (id === 'help') { const e = await p.$eval('.jump', b => b.getBoundingClientRect().bottom); say(e <= h, `large text ${w}x${h}: "I already paid" ends at ${Math.round(e)} without scrolling`); await p.screenshot({ path: `${out}/large-${w}.png` }); await p.click('text=Canada') } const x = await p.evaluate(() => document.documentElement.scrollWidth); if (x > w + 1) wide.push(id + ' ' + x) }
      say(!wide.length, `large text ${w}x${h}: nothing off the side ${wide}`); await c.close() } },
  async side() { const c = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(); await p.goto(url); await p.waitForTimeout(4500); await p.screenshot({ path: out + '/side-open.png' }); await c.close(); const t = await browser.newContext({ viewport: { width: 820, height: 1180 } }), q = await t.newPage(); await q.goto(url); await q.waitForTimeout(4500); await q.screenshot({ path: out + '/tablet-open.png' }); await t.close() },
}
const pick = process.argv.slice(2), list = Object.entries(jobs).filter(([n]) => !pick.length || pick.includes(n))
for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(([n, f]) => f().catch(e => say(false, n + ': ' + e.message.split('\n').slice(0, 3).join(' ')))))
await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0)
