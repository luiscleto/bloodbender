# bloodsweeper

![Demo: a Beginner board gets stuck, the assist opens a dry cell, then a drop bursts and floods the board](docs/demo.gif)

*Three cells in, nothing more can be deduced, so the assist opens a dry one instead of making you
guess. Then somebody clicks a drop.*

Minesweeper with a no-guess assist, written in [Blood](https://github.com/anomalyco/blood), interface
included. **Play: https://cleto.dev/bloodsweeper/**

It is the sequel to [minebender](https://github.com/luiscleto/minebender), the same game in Bend 2.
Mines are drops of blood and flags are bandages. Red always means blood: nothing safe is drawn in it.
Hit a drop and it all comes out.

## The assist

Press it when you are stuck. If no hidden cell is provably dry from what you can see (the numbers and
the drop count), it opens a dry one, so no game needs a guess. If one could be deduced, you lose, and
that cell is shown. Bandages don't count as knowledge.

## What is where

| | |
|---|---|
| `game/` | the rules, the solver, and the laws they must obey (`laws_tests.blood`) |
| `play/` | input, clock, levels, statistics |
| `app/` | everything on screen, and what the browser calls |
| `docs/` | the page: a little HTML, `boot.js`, and what `build.sh` puts in `docs/blood/` |

`game/` and `play/` declare `caps: []`, so the compiler refuses them any clock, file, network or
randomness. The solver takes a `Knowledge`, never a `Game`, so it can't peek at the drops.

## Checked, not proven

minebender's laws are *proven* in Bend, for every board. Here the same laws are *tested*:

- in every game on five small boards, up to 4 by 3, by walking every reachable state (`verify`'s
  model checker). On 3 by 2 and 4 by 2 that includes every bandage and chord.
- in random games on boards up to 20 cells, against a brute-force list of every possible layout
- by the solver playing 60 full games, which it must always win

That is strong evidence, not a proof for all boards.

## Building

Needs Blood 0.0.19, `wasm-ld` (package `lld`) and `patch`.

```sh
./check.sh   # types, lint, laws, app logic
./build.sh   # compiles to WebAssembly and fills docs/blood/
python3 -m http.server -d docs
```

`NOTES.md` has the decisions, the limits, and what to know about Blood 0.0.19.

## License

MIT (see `LICENSE`). `docs/blood/` is Blood's web host, slightly patched (`tools/host.patch`), and
compiler output that includes parts of Blood's runtime and standard library: MIT, see
`docs/blood/LICENSE`. The fonts are [OpenMono](https://github.com/anomalyco/openmono) and
[Anton](https://github.com/googlefonts/AntonFont), under the SIL Open Font License
(`docs/fonts/OFL-*.txt`).

A fan project, not affiliated with Anomaly.
