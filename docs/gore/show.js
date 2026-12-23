// The page's half of the show: it tells Blood where things are, puts up the words it is cued to and
// plays its sounds. The pictures, the timing and the sounds themselves are made in gore/ (Blood).
const $ = id => document.getElementById(id)
const root = document.documentElement
const surface = $('surface'), scene = $('scene'), spill = $('spill'), film = $('film'), words = $('words')

const CARD_ONE = 1, CARD_TWO = 2, TITLE = 4, HANDS_OFF = 8, HIT = 16, LOST = 32, CLEAR = 64, WON = 128, BEAT = 256, STARE = 512
const DRONE = 0, HEART = 1, BOOM = 2, POUR = 3, WAKE = 4, SIGH = 5

const remember = (store, key, value) => { try { value === undefined || store.setItem(key, value); return store.getItem(key) } catch { return null } }
const calm = matchMedia('(prefers-reduced-motion: reduce)')

let worker = null, busy = false, running = false, opening = false
let big = 3, load = 0, steady = 0, gap = 16.7, last = 0, moved = -1e9, mood = null
let mx = .5, my = .5, was = [.5, .5], place = [screenX, screenY], drift = [0, 0], losses = 0

// Words
// -----

function say(title, under, look = '') {
  words.firstChild.textContent = title
  words.lastChild.textContent = under
  words.className = look
  void words.offsetWidth // starts the animation again
  words.classList.add('on')
}

function cue(cues) {
  const drops = mood?.[9] ?? 10, cells = mood?.[10] ?? 81
  if (cues & CLEAR) words.className = ''
  if (cues & CARD_ONE) say(`${cells} cells`, `${drops} of them are full of blood`)
  if (cues & CARD_TWO) say('whatever you do', 'do not wake it', 'small')
  if (cues & TITLE) say('bloodsweeper', 'nobody asked for this', 'red')
  if (cues & HANDS_OFF) { opening = false; remember(sessionStorage, 'bloodsweeper-opening', 'seen') }
  if (cues & HIT && !opening) losses++
  if (cues & LOST) {
    const lines = ['it saw that', 'you hit a drop', `${drops - 1} more where that came from`, 'mind the floor']
    const eyes = losses < 7 ? `eye number ${losses + 1} has opened` : 'all seven are watching'
    if (mood?.[11]) say('that was deducible', `it knew. ${eyes}.`, 'small')
    else say(drops > 1 ? lines[(losses - 1) % lines.length] : lines[0], eyes, 'small')
  }
  if (cues & WON) say('no blood spilled', 'it went back to sleep', 'small')
  if (cues & HIT) play(BOOM, 1)
  if (cues & STARE) play(WAKE, .9)
  if (cues & WON) play(SIGH, .8)
  if (cues & BEAT) play(HEART, opening || mood?.[0] === 2 ? .9 : .45)
}

// Sound
// -----

let audio = null, loud = null, pour = null
const made = []

function play(i, volume, loop = false) {
  if (!made[i] || audio?.state !== 'running') return null
  const from = audio.createBufferSource(), level = audio.createGain()
  from.buffer = made[i]; from.loop = loop; level.gain.value = volume
  from.connect(level).connect(loud); from.start()
  return level
}

function setSound(on) {
  $('sound').textContent = on ? 'sound on' : 'sound off'
  $('sound').setAttribute('aria-pressed', on)
  if (!on) { audio?.suspend(); return }
  if (audio) { audio.resume(); return }
  audio = new AudioContext(); loud = audio.createGain(); loud.gain.value = .55
  loud.connect(audio.createDynamicsCompressor()).connect(audio.destination)
  for (let i = 0; i <= SIGH; i++) worker.postMessage({ sound: i })
}

function heard(i, samples) {
  made[i] = audio.createBuffer(1, samples.length, 32000)
  made[i].copyToChannel(samples, 0)
  if (i === DRONE) play(DRONE, .5, true)
  if (i === POUR) pour = play(POUR, 0, true)
}

// Frames
// ------

function step(t) {
  if (!running) return
  requestAnimationFrame(step)
  const quiet = !opening && mood && mood[0] < 2 && t - moved > 1200
  // Half the frames are enough when nothing happens.
  gap = quiet ? 33.3 : 16.7
  if (busy || t - last < (quiet ? 30 : 12)) return
  send(Math.min((t - last) / 1000, .05), t)
  last = t
}

function send(dt, t) {
  mood = globalThis.bloodMood?.() ?? mood
  const box = surface.getBoundingClientRect(), W = innerWidth, H = innerHeight
  const m = mood ?? [0, 0, 0, 0, 0, box.width * .3, 0, box.width * .7, box.height, 10, 81, 0]
  const X = x => (box.left + x) / W, Y = y => (box.top + y) / H
  // Dragging the window about sloshes the blood in it.
  const speed = [(screenX - place[0]) / dt, (screenY - place[1]) / dt], cell = Math.sqrt(W * H / 5400)
  const push = speed.map((v, i) => -(v - drift[i]) / dt / cell)
  drift = speed; place = [screenX, screenY]
  while (W * H / big / big > 170000) big++
  const wet = opening && globalThis.bloodMood === undefined ? 0 : m[0]
  busy = true
  worker.postMessage({
    w: Math.max(Math.ceil(W / big), 8), h: Math.max(Math.ceil(H / big), 8),
    now: [dt, mx, my, (mx - was[0]) / dt, (my - was[1]) / dt, t - moved < 6000 ? 1 : 0, wet, m[1], m[2], X(m[3]), Y(m[4]),
      X(m[5]), Y(m[6]), X(m[7]), Y(m[8]), .34, push[0], push[1], 0, 0],
  })
  was = [mx, my]
}

function drawn({ cues, said, ms }) {
  busy = false
  const [front, shake, bars, game, , drops] = said
  spill.classList.toggle('over', front > 0)
  film.style.setProperty('--bars', bars)
  for (const el of [surface, document.querySelector('footer')]) el.style.opacity = game >= 1 ? '' : game
  surface.style.transform = shake > .01 ? `translate(${(Math.random() - .5) * 26 * shake}px, ${(Math.random() - .5) * 26 * shake}px)` : ''
  if (pour) pour.gain.value = front ? Math.min(drops / 4000, 1) * .9 : 0
  cue(cues)
  // Bigger pixels if this machine can't keep up. An idle processor slows itself down, so what counts
  // is how much of the time between frames a frame takes.
  load = load * .95 + ms / gap * .05
  if (load > .92 && big < 8) { big++; load = .5; steady = 0 }
  // Smaller ones again after a while, if the extra work would still fit.
  else if (++steady > 240 && big > 3 && load * (big / (big - 1)) ** 2 < .7) { big--; steady = 0 }
}

// Starting and stopping
// ---------------------

function show(text) { $('effects').textContent = text; $('effects').setAttribute('aria-pressed', text === 'effects on') }

function start(withOpening) {
  opening = withOpening
  running = true
  last = performance.now()
  show('effects on')
  for (const c of [scene, spill]) c.hidden = false
  requestAnimationFrame(step)
}

function stop() {
  running = opening = false
  show('effects off')
  for (const c of [scene, spill]) c.hidden = true
  words.className = ''
  film.style.setProperty('--bars', 0)
  surface.style.opacity = surface.style.transform = document.querySelector('footer').style.opacity = ''
  if (audio) setSound(false)
}

const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]

function setUp() {
  const wanted = remember(localStorage, 'bloodsweeper-show') !== 'off' && !calm.matches
  opening = wanted && !remember(sessionStorage, 'bloodsweeper-opening') && scrollY < 50
  if (opening) surface.style.opacity = 0
  // The game must turn up even if the show doesn't.
  const late = setTimeout(stop, 5000)
  worker = new Worker(new URL('worker.js', import.meta.url))
  worker.onerror = () => { clearTimeout(late); stop(); root.classList.remove('show') }
  worker.onmessage = ({ data }) => {
    if (data.ready) { clearTimeout(late); root.classList.add('show'); wanted ? start(opening) : stop() }
    else if (data.samples) heard(data.sound, data.samples)
    else if (running) drawn(data)
    else busy = false
  }
  const a = scene.transferControlToOffscreen(), b = spill.transferControlToOffscreen()
  worker.postMessage({ open: true, seed: seed(), opening, scene: a, spill: b }, [a, b])
}

addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; moved = performance.now() }, { passive: true })
// Anything skips the opening, and does nothing else.
for (const kind of ['pointerdown', 'mousedown', 'click', 'keydown']) addEventListener(kind, e => {
  if (!opening || e.target.closest?.('#show') || e.ctrlKey || e.metaKey || e.altKey) return
  e.stopImmediatePropagation()
  if (kind !== 'keydown' || e.key === ' ') e.preventDefault()
  worker.postMessage({ skip: true })
}, true)
addEventListener('keydown', e => { if (e.key === 'm' && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT' && running) $('sound').click() })
$('sound').onclick = () => { if (running) setSound($('sound').getAttribute('aria-pressed') !== 'true') }
$('effects').onclick = () => {
  remember(localStorage, 'bloodsweeper-show', running ? 'off' : 'on')
  running ? stop() : start(false)
}
$('again').onclick = () => {
  scrollTo(0, 0); losses = 0; words.className = ''
  worker.postMessage({ restart: true, seed: seed(), opening: true })
  running ? opening = true : start(true)
}

if (window.Worker && scene.transferControlToOffscreen) setUp()
