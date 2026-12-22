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

## Limits

- The solver's problem is NP-complete, and it runs on the page's only thread. The slowest solve in 800
  self-played Expert games took 30 ms natively. Very dense custom boards can be slower: 30 by 25 with
  300 drops once took 1.7 s. WebAssembly is slower than native.
- The drawing has been tested with Canvas 2D only. WebGPU is used where the browser has it, but no
  working adapter was available to test it.
- A screen reader hears the cell under the keyboard cursor, not the whole board.

## Blood 0.0.19, what to know

- On Linux, dev builds and tests need `BLOOD_CPU=generic`
  ([#59](https://github.com/anomalyco/blood/issues/59)). The same setting crashes LLVM when building
  for WebAssembly, so `build.sh` unsets it.
- Native tests that reach the `ui` package don't build here: its Linux C code uses inline assembly, which
  Blood forbids in external packages. This is why `play/` doesn't depend on `ui`.
- The web host draws rectangles and text. Triangles and canvas strokes are accepted and never appear, so
  drops and bandages are rows of rectangles, one screen pixel high.
- `ui.web.Surface` drops the mouse button, so every press looks like the left one. `boot.js` sends the
  button separately, just before the press.
- `blood lint` caught a test that could pass without asserting anything.
