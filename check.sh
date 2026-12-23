#!/bin/sh
# The gate: types, lint, the laws, and the app logic.
set -e
cd "$(dirname "$0")"
# Blood 0.0.19 dev builds don't link with GNU ld on Linux without this:
# https://github.com/anomalyco/blood/issues/59
export BLOOD_CPU="${BLOOD_CPU:-generic}"
blood check
# Lint covers the packages we depend on too; only ours count.
if blood lint 2>&1 | grep -E '^(game|play|app|gore)/|\(bloodsweeper'; then exit 1; fi
blood test game
blood test play
blood test gore
