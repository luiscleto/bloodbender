# Notes

## Decisions

- **Drops are mines, plain dark cells are safe.** Blood on the safe cells would have made the most
  common sight on the board mean danger.
- **A loss spreads from the drop that burst.** The blood is an ordered dither over blocks a quarter of
  a cell wide, thinner further out, so the numbers stay readable and you can see what went wrong.
- **Three packages.** Rules, app logic and drawing are separate so the first two can be tested without
  a window. The drawing is only exercised in a browser.
- **What JavaScript does:** random seed, `localStorage`, screen size, fonts, which button was pressed,
  and starting again on Canvas 2D if the graphics device is lost. The rest is Blood.

## The show

`gore/` is everything around the board. It runs in a worker, so it can't slow the game down.

- **Behind:** a ray tracer on the CPU, one ray a big pixel plus one reflected by the sea, dithered to
  three ramps of six colours. The sea is the wave equation on a 128 by 128 grid.
- **In front:** a FLIP fluid of up to 9000 particles on about 5400 cells. The pointer stirs it, and so
  does dragging the window about.
- **The director** decides camera, eyelids, blood and cues, and is tested without a page. JavaScript puts
  up the words, plays the sounds and moves pixels to the canvas.
- **It can't cheat.** `bs_mood` passes on only what the player can see.
- Pixels start at 3 points and grow if frames don't fit. With reduced motion there is no show
  unless you turn it on.

## Limits

- The solver's problem is NP-complete, and it runs on the page's only thread. The slowest solve in 800
  self-played Expert games took 30 ms natively. Very dense custom boards can be slower: 30 by 25 with
  300 drops once took 1.7 s. WebAssembly is slower than native.
- The drawing has been tested with Canvas 2D only. WebGPU is used where the browser has it, but no
  working adapter was available to test it.
- A screen reader hears the cell under the keyboard cursor, not the whole board.

## Blood 0.0.23, what to know

- The `ui` package is locked to the compiler's version. After installing a new one, run `blood pkg update`,
  then `./build.sh`, and see whether `tools/host.patch` still applies.
- Native tests that reach the `ui` package don't build here: its Linux C code uses inline assembly, which
  Blood forbids in external packages. This is why `play/` doesn't depend on `ui`.
- The web host draws rectangles, text and, as of 0.0.23, strokes. Triangles are accepted and never
  appear. Drops and bandages are rows of rectangles, one screen pixel high.
- Text wider than its box is cut off. `tools/host.patch` squeezes it instead, because our fonts are wider
  than the ones Blood measures with.
- `ui.web.Surface` drops the mouse button, so every press looks like the left one. `boot.js` sends the
  button separately, just before the press.
- `blood lint` caught a test that could pass without asserting anything.
