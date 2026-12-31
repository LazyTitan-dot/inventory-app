#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${SWIFTUIWEB_ROOT:?Set SWIFTUIWEB_ROOT to the SwiftUIWeb 0.1.46 checkout}"
export SWIFTUIWEB_ROOT="$(cd "$SWIFTUIWEB_ROOT" && pwd)"
export SWIFTUIWEB_PACKAGE_ROOT="$PWD" SWIFTUIWEB_RELEASE_PROFILE=size SWIFTUIWEB_STABLE_WORKSPACE=1
export BUILD_ONLY=1 SWIFTUIWEB_WASM_SPLIT=0 WASM_OPT_ROUNDS=2 WASM_OPT=1
export WASM_SDK="${WASM_SDK:-swift-6.4.1-RELEASE_wasm-embedded}"
bash "$SWIFTUIWEB_ROOT/Tools/run-browser-embedded.sh" GlassDemo
