#!/usr/bin/env bash
# Fetches SoundCraft and its shared library at fixed versions into build/, and turns them into Room Tone Studio.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
get() { # folder, repository, commit
  mkdir -p "$here/build/$1"; cd "$here/build/$1"; git init -q; git config core.autocrlf false
  git fetch -q --depth 1 "https://github.com/$2" "$3"; git checkout -q -f FETCH_HEAD
}
get soundcraft storytold/soundcraft 2db96009cbf15997f42d4f537535e9d879e4c54d
get craft-libs storytold/craft-libs 2583574b78016f3be7f54336f52cf62546833370
cd "$here/build/craft-libs"; git apply -p1 "$here/patches/craft-libs.patch"
cd "$here/build/soundcraft"; git apply "$here/patches/soundcraft.patch" "$here/patches/build-with-local-libs.patch"; git apply "$here/patches/room-link.patch"
mkdir -p apps/soundcraft/src/room; cp "$here"/app/room-tone.html "$here"/app/room-side.js apps/soundcraft/src/room/
# an icon of its own, wherever the window, the file or the Dock shows one
icons=assets/app-icon
cp "$here/icon/icon.ico" $icons/soundcraft.ico; cp "$here/icon/icon.icns" $icons/soundcraft.icns
cp "$here/icon/icon-512.png" $icons/soundcraft-macos-512.png
for n in 128 256; do cp "$here/icon/icon-$n.png" "$icons/hicolor/${n}x${n}/apps/ai.storyteller.soundcraft.png"; done
echo "ready: build/soundcraft"
