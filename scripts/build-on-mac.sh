#!/usr/bin/env bash
# Builds Room Tone Studio on this Mac and leaves the app in dist/. Needs Apple's command line tools and Rust.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "$(uname -s)" = Darwin ]] || { echo "This one is for Macs."; exit 1; }
xcode-select -p >/dev/null 2>&1 || { echo "First run:  xcode-select --install   and let it finish, then run this again."; exit 1; }
command -v cargo >/dev/null || { [[ -f "$HOME/.cargo/env" ]] && . "$HOME/.cargo/env"; }
command -v cargo >/dev/null || { echo "First install Rust from https://rustup.rs, open a new Terminal window, then run this again."; exit 1; }
if [[ "$(uname -m)" = arm64 ]]; then target=aarch64-apple-darwin; else target=x86_64-apple-darwin; fi
export MACOSX_DEPLOYMENT_TARGET=11.0 CARGO_PROFILE_RELEASE_LTO=off
[[ -f build/.ready ]] || { rm -rf build; bash scripts/prepare.sh; touch build/.ready; }
echo "Building. On an older Mac this can take hours. Keep it plugged in and awake; if it stops, run this again and it carries on."
(cd build/soundcraft && caffeinate -i cargo build --release --locked -p soundcraft --target "$target")
mkdir -p dist; bash scripts/mac-app.sh "$target" "Room-Tone-Studio-this-Mac"
echo "Done: dist/Room Tone Studio.app"; open dist
