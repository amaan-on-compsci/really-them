import W from './words.js'
import { word, stroke, cross, query } from './lettering.js'

const $ = s => document.querySelector(s), body = document.body, main = $('#main')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const fill = (s, name) => s.replace('{name}', name)

// ---------- the plan. It lives in this browser and nowhere else. ----------
const KEY = 'really-them'
let canSave = true
let plan = { people: [], other: null, ask: '', agreed: [], done: false }
try { plan = Object.assign(plan, JSON.parse(localStorage.getItem(KEY) || '{}')) } catch { canSave = false }
function save() { try { localStorage.setItem(KEY, JSON.stringify(plan)); canSave = true } catch { canSave = false } }
// Some contact apps copy invisible marks along. Each becomes a space, so two numbers never run together.
const seen = n => (n || '').replace(/[\u00ad\u061c\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
const ascii = n => seen(n).replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, d => (d.charCodeAt(0) - (d < '\u06f0' ? 0x660 : d < '\u0966' ? 0x6f0 : 0x966)))
const digits = t => t.replace(/\D/g, '')
// What the button dials, or nothing when in doubt: two numbers in one box, an extension, or a number that was cut off
// (the box takes 80 characters, a number has fewer than 40). "+44 (0)20" is dialled without the 0.
function tel(n) {
  const t = ascii(n).trim().replace(/^((?:\+|00|011)[\d\s.-]*)\(\s*0\s*\)/, '$1'), d = digits(t)
  if (!/^\+?[\d\s().\/-]+$/.test(t) || t.length > 39 || d.length < 3) return ''
  const abroad = t[0] === '+' ? d : /^(0011|00|011)[1-9]/.test(d) ? d.replace(/^(0011|00|011)/, '') : ''
  const two = by => t.split(by).filter(x => digits(x).length > 5).length > 1       // "+44 7911 - 123456" is one number
  if (two('/') || (!abroad && two(/\s-+\s/)) || digits(t.slice(0, Math.max(0, t.lastIndexOf('(')))).length > 5) return ''
  if (abroad ? abroad.length > (/^1/.test(abroad) ? 11 : /^(44|91)/.test(abroad) ? 12 : /^(43|49|62)/.test(abroad) ? 14 : 13) : d.length > (/^08/.test(d) ? 13 : 12)) return ''
  const g = t.match(/\d+/g), half = g.length / 2, size = l => l.map(x => x.length).join()      // "12 34 56 12 35 57"
  if (!abroad && g.length > 2 && g[0] === g[half] && d.length > 11 && size(g.slice(0, half)) === size(g.slice(half))) return ''
  return (t[0] === '+' ? '+' : '') + d
}

// ---------- small builders ----------
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k === 'on') e.addEventListener('click', v); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v)
  }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e
}
const svg = (html, cls, box) => { const t = document.createElement('template'); t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" class="${cls}" fill="none" aria-hidden="true">${html}</svg>`; return t.content.firstChild }
const ps = list => list.map(t => el('p', {}, t))
const h1 = t => el('h1', { tabindex: '-1' }, t)
const onward = (t, on, more = {}) => el('button', { cls: 'go', type: 'button', on, ...more }, el('span', {}, t))
const wire = (t, on, more = {}) => el('button', { cls: 'wire', type: 'button', on, ...more }, t)
const HANDSET = '<path d="M5 15.5C5 9 11 5 20 5s15 4 15 10.500c0 1.600-1 2.700-2.600 2.700h-4.300c-1.500 0-2.500-1-2.600-2.500l-.2-2.300c-3.400-1-7.200-1-10.600 0l-.2 2.300c-.1 1.500-1.100 2.500-2.600 2.500H7.600C6 18.200 5 17.100 5 15.500Z" fill="currentColor"/>'
// ringing out: the handset is up at your ear, with your voice going out of it
const up = () => svg('<path fill="currentColor" d="M8.200 3.300 5.300 4.900C3.400 6 3 8.200 3.600 10.500c1.900 7.300 8 13.500 15.400 15.600 2.300.7 4.600.2 5.700-1.700l1.600-2.800c.6-1 .3-2.200-.7-2.800l-4.300-2.500c-.9-.5-2-.3-2.700.5l-1.500 1.800c-3.300-1.500-5.900-4.200-7.300-7.500l1.800-1.400c.8-.7 1-1.800.5-2.700L9.800 4c-.3-.7-1-1-1.600-.7Z"/><path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" d="M17.500 8.200c2 .5 3.600 2.100 4.100 4.100M18.300 3.200c4.200.9 7.500 4.200 8.400 8.400"/>', 'lifted', '0 0 30 30')
const down = () => svg(HANDSET, 'handset', '0 0 40 22')

// ---------- sound, only if asked for ----------
let ac = null, ringer = null
function tone(f, at, len, vol, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.setValueAtTime(vol, at + len * .6); g.gain.exponentialRampToValueAtTime(.0001, at + len)
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len + .05); return o
}
const sound = {
  on: false,
  ring() { if (!this.on) return; const once = () => { const t = ac.currentTime + .03; for (const k of [0, .55]) { tone(660, t + k, .42, .035); tone(554, t + k, .42, .03); tone(1320, t + k, .3, .006) } }; once(); ringer = setInterval(once, 2600) },
  hush() { clearInterval(ringer); ringer = null },
  click() { if (this.on) { tone(170, ac.currentTime, .07, .12, 'triangle'); tone(90, ac.currentTime + .02, .09, .1) } },
  arrive() { if (this.on) [392, 523.25, 659.25].forEach((f, i) => tone(f, ac.currentTime + .08 + i * .13, 1.5, .03)) },
}

// ---------- the shore ----------
let shore = null
const calls = []                                    // what the words asked for before the shore was ready
const V = (name, ...a) => { if (shore) return shore[name](...a); calls.push([name, a]) }
async function loadShore() {
  try {
    const { createScene } = await import(new URL(SCENE, document.baseURI).href)
    shore = await createScene($('#shore'), { still })
    shore.labels(placeNames)
    calls.splice(0).forEach(([n, a]) => { if (n !== 'ringBack') shore[n](...a) })
    requestAnimationFrame(() => requestAnimationFrame(() => $('#shore').classList.add('up')))
  } catch { body.classList.add('plain') }
}
let namesOn = false
const tags = Array.from({ length: 6 }, () => $('#names').appendChild(el('span')))
function placeNames(at) {
  const all = everyone(), top = main.firstElementChild ? main.firstElementChild.getBoundingClientRect().top : innerHeight
  const wide = innerWidth / innerHeight > 1.05, edge = wide && main.firstElementChild ? main.firstElementChild.getBoundingClientRect().right - 16 : 0      // never behind the words
  tags.forEach((t, i) => {
    const p = all[i], a = at[i], show = namesOn && p && a.x > 8 && a.x < innerWidth - 8 && a.y > 50 && (wide || a.y + 32 < top)
    t.classList.toggle('on', !!show); if (!show) return
    if (t.textContent !== p.n) t.textContent = p.n
    const w = t.offsetWidth / 2; if (wide && a.x - w < edge) { t.classList.remove('on'); return }
    t.style.transform = `translate(${Math.min(innerWidth - w - 8, Math.max(w + 8, a.x)).toFixed(1)}px,${a.y.toFixed(1)}px) translate(-50%,0)`
  })
}
const everyone = () => [...plan.people, ...(plan.other && plan.other.n ? [plan.other] : [])].slice(0, 6)

function hour(h) { body.dataset.hour = h; const c = { mist: '#a9c6c2', squall: '#76827a', closed: '#6c776e', gone: '#a7b0aa', lifting: '#9cc3c6', clear: '#84bcc6', noon: '#74b3c1' }[h]; $('meta[name=theme-color]').content = c }
function look(view, time, names = false, sec) { hour(time); namesOn = names; V('go', view, time, sec) }

// ---------- moving between moments ----------
// Every step is a step in the browser's own history, so the phone's Back button works like ours.
let here = '', depth = 0
const drafts = {}
history.scrollRestoration = 'manual'
function show(name, { how = 'push', focus = true, top = 0 } = {}) {
  if (how === 'push' && here && here !== name) { history.replaceState({ ...history.state, top: scrollY }, ''); history.pushState({ at: name, depth: ++depth }, '') }
  else if (how !== 'pop') history.replaceState({ at: name, depth }, '')
  here = name; sound.hush(); if (name !== 'ring') V('ringing', false)
  const s = el('section', { cls: 'moment', id: 'm-' + name })
  s.append(...[SCREENS[name]()].flat(3).filter(Boolean)); main.replaceChildren(s); main.className = 'at-' + name
  $('#back').hidden = !depth || name === 'keep' || name === 'travel'
  $('#now').hidden = name === 'open' || name === 'help' || ['ring', 'voice', 'quiet', 'travel'].includes(name)
  $('#tag').hidden = !['ring', 'voice', 'quiet', 'travel'].includes(name)
  if (!$('#tag').hidden) { const h = s.querySelector('h1'); h.id = 'h'; h.setAttribute('aria-labelledby', 'tag h') }      // heard as well as seen: every step of the call says it's pretend
  if (focus) { const h = s.querySelector('h1'); if (h) h.focus({ preventScroll: true }) }
  scrollTo(0, top)
}
addEventListener('popstate', e => { const s = e.state || {}; depth = s.depth || 0; const to = SCREENS[s.at] ? s.at : 'open'; show(to === 'travel' ? 'quiet' : to, { how: 'pop', top: s.top || 0 }) })
$('#back').append(svg('<path d="M14 4 6 12l8 8" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>', 'chev', '0 0 20 24'), W.back); $('#now').textContent = W.now; $('#tag').textContent = W.tag
// erased in one tab is erased in every tab, or the next change in the other one would save it again
addEventListener('storage', e => { let left = null; try { left = localStorage.getItem(KEY) } catch { return } if ((e.key === KEY || e.key === null) && !left) { plan = { people: [], other: null, ask: '', agreed: [], done: false }; for (const k in drafts) delete drafts[k]; if (here === 'help') main.querySelectorAll('.dials').forEach(e => e.remove()); else show('open', { how: 'replace' }) } })
$('#back').onclick = () => history.back()
$('#now').onclick = () => show('help')

function title() {
  const a = word('really', 70, 260), b = word('them', 170, 556), box = '0 20 700 562'
  const bird = '<g class="bird"><path class="body" d="M0 0c-3-13 5-25 18-27 3-6 12-8 17-3l9 3-8 4c1 13-8 23-20 24L-8 12-4 2Z"/><path class="wing" d="M8-14c7-3 14-2 18 3-4 7-13 9-22 7Z"/><circle cx="29" cy="-25" r="1.700" class="eye"/><path d="M13 1v8M19 0v8" class="leg"/></g>'
  const t = svg(`<path class="line" pathLength="1" d="${a.d}"/><path class="line two" pathLength="1" d="${b.d}"/><path class="line three" pathLength="1" d="${stroke(cross, 170, 556)}"/><path class="line three" pathLength="1" d="${stroke(query, b.end + 24, 546)}"/><circle class="dot" cx="${b.end + 52}" cy="527" r="9"/><g class="perch" transform="translate(650 243)">${bird}</g><g class="perch small" transform="translate(74 555) scale(-.78 .78)">${bird}</g>`, 'title', box)
  t.querySelectorAll('.perch').forEach(p => p.addEventListener('click', () => { p.classList.add('gone'); setTimeout(() => p.classList.remove('gone'), 9000) }))
  return el('h1', { tabindex: '-1', cls: 'sign', 'aria-label': W.title }, t)
}

// a name and a number, with the phone's own contact list where the browser has one
function personForm(words, done, { value = {}, label } = {}) {
  const name = el('input', { id: 'n', type: 'text', autocomplete: 'off', autocapitalize: 'words', maxlength: '40', enterkeyhint: 'next', value: value.n || '' })
  const num = el('input', { id: 't', type: 'tel', autocomplete: 'off', maxlength: '80', enterkeyhint: 'done', value: seen(value.t), 'aria-describedby': 'hint' })
  const me = here, d = drafts[me] || value, bad = el('p', { cls: 'hint warn', role: 'alert', id: 'bad' })
  name.value = d.n || ''; num.value = d.t || ''
  const submit = () => {
    const n = name.value.trim(), t = seen(num.value).trim(); if (!n) { bad.textContent = W.who.need; name.focus(); return false }
    if (t && !tel(t)) { bad.textContent = W.who.bad; num.setAttribute('aria-invalid', 'true'); num.focus(); return false }
    delete drafts[me]; done({ n, t }); return true
  }
  const f = el('form', { novalidate: true }, el('label', { for: 'n' }, words.name), name, el('label', { for: 't' }, words.number), num, bad, el('p', { cls: 'hint', id: 'hint' }, W.who.hint + (me === 'who' && !plan.people.length ? ' ' + W.who.why : '')),
    'contacts' in navigator && 'ContactsManager' in window ? wire(W.who.pick, async () => { try { const [c] = await navigator.contacts.select(['name', 'tel']); if (c) { name.value = (c.name?.[0] || '').slice(0, 40); num.value = c.tel?.[0] || '' } } catch { /* they closed it */ } }) : null,
    label ? el('button', { cls: 'wire strong', type: 'submit' }, label) : null)
  f.addEventListener('input', () => { drafts[me] = { n: name.value, t: num.value }; bad.textContent = ''; num.removeAttribute('aria-invalid') })
  f.addEventListener('submit', e => { e.preventDefault(); submit() })
  return { f, submit, name, typed: () => !!(name.value.trim() || num.value.trim()) }
}
const dials = list => list.length ? el('div', { cls: 'dials' }, list.map(p => callLink(p))) : null, backup = () => plan.other && plan.other.n ? [plan.other] : []
const callLink = p => { const n = tel(p.t); return n ? el('a', { cls: 'dial', href: 'tel:' + n }, up(), el('span', {}, el('b', {}, fill(W.keep.call, p.n)), el('small', {}, p.t))) : el('p', { cls: 'find' }, fill(W.keep.byHand, p.n)) }
const drawer = (q, list) => el('details', {}, el('summary', {}, q), ...ps(list))

const SCREENS = {
  open() {
    look('open', 'mist'); V('people', 0)
    return [title(), el('div', { cls: 'words' }, ps(W.open.p), onward(W.open.go, () => show('ready')), el('button', { cls: 'urgent', type: 'button', on: () => show('help') }, W.now), el('p', { cls: 'small' }, W.open.small))]
  },
  ready() {
    look('home', 'mist')
    const box = el('input', { type: 'checkbox', id: 'snd' }); box.checked = sound.on
    box.onchange = () => { sound.on = box.checked; if (box.checked) { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); sound.arrive() } }
    return [h1(W.ready.h), ps(W.ready.p), el('label', { cls: 'tick', for: 'snd' }, box, el('span', {}, W.ready.sound)), onward(W.ready.go, () => show('ring')), wire(W.ready.skip, () => show('who'))]
  },
  ring() { look('close', 'squall', false, 2.2); V('ringing', true); sound.ring(); return [h1(W.ring.h), ps(W.ring.p), onward(W.ring.go, () => { sound.click(); show('voice') })] },
  voice() {
    look('close', 'closed'); V('ringing', true)               // the fog takes everyone else; only the caller's wire is left
    const more = el('p', { cls: 'answer', tabindex: '-1' })
    const but = wire(W.voice.but, () => { more.textContent = W.voice.answer; more.focus({ preventScroll: true }); but.remove() })
    return [h1(W.voice.h), ps(W.voice.p), el('button', { cls: 'go hang', type: 'button', on: () => { sound.click(); show('quiet') } }, down(), el('span', {}, W.voice.go)), but, more]
  },
  quiet() { look('gone', 'gone', false, 3.4); return [h1(W.quiet.h), ps(W.quiet.p), onward(W.quiet.go, () => show('travel')), el('p', { cls: 'small' }, W.quiet.note)] },
  travel() {
    hour('clear'); namesOn = false; const me = here
    const go = () => { if (here === me) { sound.arrive(); show('home', { how: 'replace' }) } }
    const t = performance.now(), then = () => setTimeout(go, Math.max(500, 1800 - performance.now() + t))      // always long enough to read
    if (shore) shore.ringBack(0).then(then); else then()
    return [h1(W.travel.h)]
  },
  home() { look('them', 'clear'); return [h1(W.home.h), ps(W.home.p), onward(W.home.go, () => show('who'))] },

  who() {
    look('family', 'lifting', true); V('people', everyone().length)
    const list = el('ul', { role: 'list', cls: 'people' }), slot = el('div'), warn = el('p', { cls: 'hint warn', role: 'status' })
    const next = onward(W.who.go, () => { if (form && form.typed() && !form.submit()) return; if (!plan.people.length) { warn.textContent = W.who.need; if (form) form.name.focus(); return } show('other') })
    let form = null
    const draw = focus => {
      list.replaceChildren(...plan.people.map((p, i) => el('li', { tabindex: '-1' }, el('span', {}, el('b', {}, p.n), p.t ? el('small', {}, p.t) : null), el('button', { type: 'button', cls: 'quiet', 'aria-label': fill(W.who.remove, p.n), on: () => { plan.people.splice(i, 1); save(); V('people', everyone().length); draw(); (list.children[Math.min(i, plan.people.length - 1)] || $('h1')).focus({ preventScroll: true }) } }, svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 'x', '0 0 24 24')))))
      list.hidden = !plan.people.length
      if (plan.people.length >= 5) { slot.replaceChildren(el('p', { cls: 'hint' }, W.who.full)); form = null; return }
      if (plan.people.length && !focus) { form = null; slot.replaceChildren(wire(W.who.another, () => draw(true), { cls: 'wire strong' })); return }
      form = personForm(W.who, p => { plan.people.push(p); save(); warn.textContent = ''; if (shore) shore.light(plan.people.length - 1); V('people', plan.people.length - 1); sound.arrive(); draw(); list.lastElementChild.focus({ preventScroll: true }) }, { label: W.who.add })
      form.f.addEventListener('input', () => { warn.textContent = '' }); slot.replaceChildren(form.f); if (focus) form.name.focus({ preventScroll: true })
    }
    draw(); return [h1(W.who.h), ps(W.who.p), list, slot, warn, next]
  },
  other() {
    look('family', 'lifting', true)
    const go = () => { V('people', everyone().length); show('ask') }
    const form = personForm(W.other, p => { plan.other = p; save(); go() }, { value: plan.other || {} })
    return [h1(W.other.h), ps(W.other.p), form.f, onward(W.other.go, () => form.submit()), wire(W.other.skip, () => { plan.other = null; save(); go() })]
  },
  ask() {
    look('family', 'clear', true)
    const own = el('textarea', { id: 'q', rows: '2', maxlength: '120' }), pick = el('div', { cls: 'choices', role: 'group', 'aria-label': W.ask.h })
    const mark = () => pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === plan.ask)))
    W.ask.choices.forEach(c => pick.append(el('button', { type: 'button', 'aria-pressed': 'false', on: () => { plan.ask = plan.ask === c ? '' : c; own.value = ''; save(); mark() } }, c)))
    if (plan.ask && !W.ask.choices.includes(plan.ask)) own.value = plan.ask
    own.oninput = () => { plan.ask = own.value.trim(); save(); mark() }; mark()
    return [h1(W.ask.h), ps(W.ask.p), pick, el('label', { for: 'q' }, W.ask.own), own, el('p', { cls: 'hint' }, W.ask.warn), drawer(W.ask.more, W.ask.moreText), onward(W.ask.go, () => show('never')), wire(W.ask.skip, () => { plan.ask = ''; save(); show('never') })]
  },
  never() {
    look('family', 'clear', true)
    const next = onward(W.never.go, () => { if (plan.agreed.filter(Boolean).length === 4) show('tryit') })
    const label = next.firstChild, set = () => { const all = [0, 1, 2, 3].every(i => plan.agreed[i]); next.setAttribute('aria-disabled', String(!all)); label.textContent = all ? W.never.go : W.never.left }
    const list = el('ul', { role: 'list', cls: 'vows' }, W.never.list.map((t, i) => { const b = el('button', { type: 'button', 'aria-pressed': String(!!plan.agreed[i]), on: () => { plan.agreed[i] = !plan.agreed[i]; b.setAttribute('aria-pressed', String(plan.agreed[i])); save(); sound.click(); set() } }, svg('<path class="staff" d="M9 3v47"/><path class="flag" d="M10 5h30l-7 8 7 8H10z"/>', 'mast', '0 0 44 52'), el('span', {}, t)); return el('li', {}, b) }))
    set(); return [h1(W.never.h), ps(W.never.p), list, next]
  },
  tryit() {
    if (!plan.people.length) return SCREENS.who()
    look('family', 'clear', true)
    const p = plan.people.find(x => tel(x.t)) || plan.people[0] || { n: '…' }, end = () => { plan.done = true; save(); show('keep') }
    return [h1(W.tryit.h), el('p', {}, fill(W.tryit.p[0], p.n)), el('p', {}, W.tryit.p[1]), callLink(p), onward(W.tryit.go, end), wire(W.tryit.skip, end)]
  },
  keep() {
    look('keep', 'noon', true, 4.5); V('people', everyone().length)
    // the question opens where the finger already is, so the second half of a double tap must not answer it.
    // timed by when the finger touched, not by when a slow phone got round to it
    let opened = 0; const tooSoon = e => { const t = e.timeStamp, soon = t - opened < 800; if (soon) opened = t; return soon }
    const erase = wire(W.keep.erase, e => { sure.hidden = false; opened = e.timeStamp; sure.scrollIntoView({ block: 'nearest' }); sure.firstChild.focus({ preventScroll: true }) }), sure = el('div', { cls: 'sure', hidden: true }, el('p', { tabindex: '-1' }, W.keep.sure), wire(W.keep.yes, e => { if (tooSoon(e)) return; try { localStorage.removeItem(KEY) } catch { /* nothing was kept */ } plan = { people: [], other: null, ask: '', agreed: [], done: false }; for (const k in drafts) delete drafts[k]; show('open', { how: 'replace' }) }), wire(W.keep.no, e => { if (tooSoon(e)) return; sure.hidden = true; erase.focus() }))
    return [h1(W.keep.h), el('p', { cls: 'lead' }, W.keep.lead),
      el('ol', { role: 'list', cls: 'steps' }, el('li', {}, W.keep.s1), el('li', {}, W.keep.s2, dials(plan.people)), el('li', {}, (plan.other ? fill(W.keep.s3, plan.other.n) : W.keep.s3none) + ' ' + W.keep.wait, dials(backup())), plan.ask ? el('li', {}, W.keep.s4, el('q', {}, plan.ask), W.keep.after) : null),
      el('h2', {}, W.keep.promise), el('ul', { role: 'list', cls: 'promised' }, W.never.list.map(t => el('li', {}, t))),
      el('p', { cls: 'note' }, canSave ? W.keep.note : W.keep.unsaved), onward(W.keep.print, () => { paper(); window.print() }), wire(W.keep.picture, picture), el('p', { cls: 'hint' }, W.keep.pictureNote),
      el('div', { cls: 'last' }, el('p', { cls: 'small' }, W.keep.where), wire(W.keep.change, () => show('who')), erase, sure, wire(W.keep.sources, () => show('sources')))]
  },
  help() {
    look('home', 'mist'); const out = el('div', { cls: 'report', role: 'status' }), pick = el('div', { cls: 'choices short', role: 'group', 'aria-label': W.help.where })
    W.places.forEach(([n, rows]) => pick.append(el('button', { type: 'button', 'aria-pressed': 'false', on: e => {
      pick.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget)))
      out.replaceChildren(...rows.map(([who, num, href, note]) => el('p', {}, who, num ? el('a', { href, rel: 'noreferrer noopener', target: href.startsWith('tel') ? null : '_blank' }, ...num.split(/(?=\.)(.*)/s).slice(0, 2).flatMap((x, i) => i ? [el('wbr'), x] : x)) : null, note ? el('small', {}, note) : null)))
    } }, n)))
    const paid = el('h2', { tabindex: '-1' }, W.help.paidH)
    // a drawing of the call screen, so nobody takes this for a button that ends the call
    const screen = svg('<rect x="2" y="2" width="60" height="108" rx="10" class="case"/><path d="M20 27h24M25 38h14" class="who"/><circle cx="32" cy="84" r="15" class="end"/><g transform="translate(22.500 79) scale(.475)" class="hs">' + HANDSET + '</g>', 'screen', '0 0 64 112')
    return [el('div', { cls: 'first' }, el('div', {}, ...[el('div', { cls: 'stop' }, screen, el('div', {}, h1(W.help.h), el('p', {}, W.help.how))), W.help.p.map(t => el('p', { cls: 'after' }, t)), el('button', { cls: 'jump', type: 'button', on: () => { paid.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); paid.focus({ preventScroll: true }) } }, el('span', {}, W.help.jump), svg('<path d="M12 4v15m-6-6 6 6 6-6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>', 'x', '0 0 24 24'))].flat())), el('p', { cls: 'label' }, W.help.then), el('ol', { role: 'list', cls: 'steps' }, el('li', {}, W.help.s[0], el('p', {}, W.help.land), dials(plan.people)), el('li', {}, W.help.s[1], dials(backup()))), el('p', { cls: 'note' }, W.help.danger),
      paid, ps(W.help.paid), el('p', { cls: 'label' }, W.help.where), pick, out, onward(W.help.done, () => depth ? history.back() : show(plan.done ? 'keep' : 'open'))]
  },
  sources() {
    look('keep', 'noon')
    return [h1(W.sources.h), el('ul', { role: 'list', cls: 'sources' }, W.sources.list.map(([t, who, href]) => el('li', {}, t, el('a', { href, target: '_blank', rel: 'noreferrer noopener' }, who)))), el('p', { cls: 'note' }, W.sources.note), onward(W.back, () => depth ? history.back() : show('keep'))]
  },
}

// ---------- on paper ----------
function paper() {
  const a = word('really', 90, 260, 900, 110), x = a.end + 220, b = word('them', x, 260, 110, 1200), row = (t, p) => el('div', { cls: 'row' }, el('span', {}, t), el('b', {}, p.n), el('em', { cls: p.t ? '' : 'blank' }, p.t || ''))
  const head = svg(`<path d="${a.d}"/><path d="${b.d}"/><path d="${stroke(cross, x, 260)}"/><path d="${stroke(query, b.end + 30, 250)}"/><circle cx="${b.end + 58}" cy="232" r="7" fill="#111"/>`, 'sign', '0 10 1500 380')
  $('#paper').className = everyone().length > 3 || plan.ask.length > 70 ? 'long' : ''      // a long plan still has to fit one sheet
  $('#paper').replaceChildren(...[head, el('h2', {}, W.print.h), el('ol', {}, el('li', {}, W.keep.s1), el('li', {}, W.keep.s2), el('li', {}, (plan.other ? fill(W.keep.s3, plan.other.n) : W.keep.s3none) + ' ' + W.keep.wait)),
    el('div', { cls: 'rows' }, plan.people.map((p, i) => row(i ? '' : W.print.people, p)), plan.other ? row(W.print.other, plan.other) : null),
    plan.ask ? el('p', { cls: 'q' }, W.print.ask + ' ', el('b', {}, plan.ask), ' ' + W.keep.after, el('small', {}, W.print.foot)) : null,
    el('h3', {}, W.keep.promise), el('ul', {}, W.never.list.map(t => el('li', {}, t))),
    el('h3', {}, W.help.paidH), el('p', {}, W.print.paid), el('div', { cls: 'rows bank' }, row(W.print.bank, { n: W.print.card, t: '' })), el('p', {}, W.print.back)].filter(Boolean))      // a skipped question would print as "null"
}
addEventListener('beforeprint', paper)

// ---------- a picture anyone can send: only the habit, nothing from the plan ----------
async function picture() {
  const c = el('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d')
  await document.fonts.load('400 90px "Averia Serif Libre"')
  x.fillStyle = '#dfe6dc'; x.fillRect(0, 0, 1080, 1350)
  if (shore) { const s = shore.picture(), r = Math.min(s.width / 1080, s.height / 1350); const w = 1080 * r, h = 1350 * r; x.drawImage(s, innerWidth > innerHeight ? s.width - w : (s.width - w) / 2, 0, w, h, 0, 0, 1080, 1350) }
  const g = x.createLinearGradient(0, 560, 0, 960); g.addColorStop(0, 'rgba(223,230,220,0)'); g.addColorStop(1, 'rgba(223,230,220,1)'); x.fillStyle = g; x.fillRect(0, 560, 1080, 790)
  x.fillStyle = '#17292d'; x.font = '700 104px "Averia Serif Libre"'; x.fillText(W.picture.a, 80, 985); x.font = '400 80px "Averia Serif Libre"'; x.fillText(W.picture.b, 80, 1090); x.fillText(W.picture.c, 80, 1184); x.fillStyle = '#a8301a'; x.font = '400 46px "Averia Serif Libre"'; x.fillText(W.picture.d, 80, 1278)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)), file = new File([blob], 'hang-up-ring-back.jpg', { type: 'image/jpeg' })
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file] }) } catch { /* they changed their mind */ } return }
  const a = el('a', { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

{
  const s = history.state || {}; depth = s.depth || 0                  // a reload stays on the same step
  show(s.at === 'travel' ? 'quiet' : SCREENS[s.at] ? s.at : plan.done ? 'keep' : 'open', { how: 'replace', focus: false })
}
const awake = () => body.classList.add('awake')
setTimeout(awake, 1600)
requestAnimationFrame(() => setTimeout(() => loadShore().then(awake), 60))
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('offline.js').catch(() => {})
