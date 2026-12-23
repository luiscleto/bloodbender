// Runs the show in Blood, off the page's thread, and puts its two pictures on their canvases.
let blood, handle, scene, spill, w = 0, h = 0, back, front, now, said
const NOW = 20, SAID = 6

const room = bytes => Number(blood.blood_alloc(bytes, 16)) >>> 0
const free = (at, bytes) => { if (at) blood.blood_free(at, bytes) }

function size(width, height) {
  if (width === w && height === h) return
  free(back, w * h * 4); free(front, w * h * 4)
  w = width; h = height
  back = room(w * h * 4); front = room(w * h * 4)
  for (const c of [scene, spill]) { c.canvas.width = w; c.canvas.height = h }
  blood.gore_size(handle, w, h)
}

function frame(values) {
  const t = performance.now()
  new Float32Array(blood.memory.buffer, now, NOW).set(values)
  const cues = blood.gore_frame(handle, now, NOW, said, SAID, back, w * h, front, w * h)
  for (const [to, at] of [[scene, back], [spill, front]])
    to.putImageData(new ImageData(new Uint8ClampedArray(blood.memory.buffer, at, w * h * 4), w, h), 0, 0)
  return { cues, said: new Float32Array(blood.memory.buffer, said, SAID).slice(), ms: performance.now() - t }
}

function sound(i) {
  const need = blood.gore_sound(i, 0, 0), at = room(need * 4)
  blood.gore_sound(i, at, need)
  const samples = new Float32Array(blood.memory.buffer, at, need).slice()
  free(at, need * 4)
  return samples
}

onmessage = async ({ data }) => {
  if (data.open) {
    scene = data.scene.getContext('2d'); spill = data.spill.getContext('2d')
    const { instance } = await WebAssembly.instantiateStreaming(fetch('gore.wasm'), {})
    blood = instance.exports
    blood.__wasm_call_ctors?.()
    now = room(NOW * 4); said = room(SAID * 4)
  }
  if (data.open || data.restart) {
    handle = blood.gore_open(BigInt(data.seed), data.opening)
    if (data.restart) blood.gore_size(handle, w, h)
    if (data.open) postMessage({ ready: true })
  }
  if (data.skip) blood.gore_skip(handle)
  if (data.sound !== undefined) { const samples = sound(data.sound); postMessage({ sound: data.sound, samples }, [samples.buffer]) }
  if (data.now) { size(data.w, data.h); postMessage(frame(data.now)) }
}
