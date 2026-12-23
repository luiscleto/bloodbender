#!/bin/sh
# Builds the page in docs/. Needs blood 0.0.19, wasm-ld (package lld) and patch.
# docs/index.html, docs/boot.js, docs/gore/*.js, docs/icon.svg and docs/fonts/ are written by hand; this makes the rest:
#   docs/blood/surface.wasm  the game, compiled from game/, play/ and app/
#   docs/gore/gore.wasm      the show around it, compiled from gore/
#   docs/blood/*.js, ui.wgsl Blood's own web host, from the `ui` package this project locks, plus tools/host.patch
set -e
cd "$(dirname "$0")"
command -v wasm-ld >/dev/null || { echo "build.sh: wasm-ld is missing; install lld" >&2; exit 1; }
# BLOOD_CPU=generic, which `blood test` may need on Linux, crashes the WebAssembly backend in 0.0.19.
unset BLOOD_CPU
blood check
mkdir -p docs/blood
blood build app --cdylib --target wasm32-unknown-unknown -o docs/blood/surface.wasm
blood build gore --cdylib --opt 3 --target wasm32-unknown-unknown -o docs/gore/gore.wasm
js=$(dirname .blood/pkgs/*/js/host.js)
for f in abi trap host window render editor; do install -m 644 "$js/$f.js" docs/blood/; done
install -m 644 .blood/pkgs/*/linux/shaders.wgsl.inc docs/blood/ui.wgsl
patch --quiet --no-backup-if-mismatch -d docs/blood -p1 < tools/host.patch
