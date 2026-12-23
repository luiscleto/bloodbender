// What a page has and Blood does not: random bits, storage, the screen's size, fonts, and whether
// a pointer is a finger. Everything else happens in Blood, behind Blood's own web host (blood/).
const KEY = 'bloodsweeper'
const OLD_KEY = 'bloodbender' // the game's first name; its saves still count
const surface = document.getElementById('surface')
const root = document.documentElement
let blood = null, handle = 0n, saved = 0n, room = null

const store = {
  read() { try { return localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) } catch { return null } },
  write(text) { try { localStorage.setItem(KEY, text) } catch {} },
}

// Lends `size` bytes of Blood's memory to `use`.
function lend(size, use) {
  const at = room(size)
  try { return use(at) } finally { blood.blood_free(at, size) }
}

// The page is as big as Blood asks, and never smaller than the screen is wide.
function fit() {
  // An even width keeps the centred board on whole pixels.
  surface.style.width = `${2 * Math.floor(Math.max(root.clientWidth, blood.bs_page(handle, 0)) / 2)}px`
  surface.style.height = `${Math.ceil(blood.bs_page(handle, 1))}px`
}

function screenSize() { blood.bs_screen(handle, root.clientWidth, innerHeight, devicePixelRatio) }

function save() {
  const rev = blood.bs_rev(handle)
  if (rev === saved) return
  saved = rev
  const size = 65536
  lend(size, at => {
    const n = blood.bs_save(handle, at, size)
    if (n <= size) store.write(new TextDecoder().decode(new Uint8Array(blood.memory.buffer, at, n)))
  })
}

// Called by blood/window.js once the module is running, before its first frame.
globalThis.onBloodOpen = (exports, opened, alloc) => {
  blood = exports; handle = opened; room = alloc
  blood.bs_seed(handle, crypto.getRandomValues(new BigUint64Array(1))[0])
  const text = new TextEncoder().encode(store.read() ?? '')
  if (text.length) lend(text.length, at => {
    new Uint8Array(blood.memory.buffer, at, text.length).set(text)
    blood.bs_load(handle, at, text.length)
  })
  screenSize()
  fit()
}

// What the show around the game may know; see bs_mood in app/web.blood.
const MOOD = 12
globalThis.bloodMood = () => blood && lend(MOOD * 4, at => {
  blood.bs_mood(handle, at, MOOD)
  return new Float32Array(blood.memory.buffer, at, MOOD).slice()
})

// Called by blood/window.js after every frame.
globalThis.onBloodStep = () => { save(); fit() }

addEventListener('resize', () => { if (blood) { screenSize(); fit() } })
addEventListener('pointerdown', e => { if (blood) blood.bs_pointer(handle, e.button, e.pointerType === 'touch' ? 1 : 0) }, true)
surface.addEventListener('contextmenu', e => e.preventDefault())
// The middle button would start scrolling.
surface.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault() })

// Blood draws with WebGPU when it can. If the graphics device dies, start again on Canvas 2D.
const NO_GPU = 'bloodsweeper-no-gpu'
const error = document.getElementById('error')
try {
  if (sessionStorage.getItem(NO_GPU)) Object.defineProperty(navigator, 'gpu', { value: undefined })
  else new MutationObserver(() => {
    if (!error.textContent.startsWith('Graphics device lost')) return
    sessionStorage.setItem(NO_GPU, '1')
    location.reload()
  }).observe(error, { childList: true })
} catch {}

await Promise.allSettled(['400 16px OpenMono', '700 16px OpenMono', '400 16px Anton'].map(f => document.fonts.load(f)))
await import('./blood/host.js')
