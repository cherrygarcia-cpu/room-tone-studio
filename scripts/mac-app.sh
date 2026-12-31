#!/usr/bin/env bash
# Puts the built program into "Room Tone Studio.app" and zips it: mac-app.sh <rust target> <name for the zip>
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"; sc="$here/build/soundcraft"; app="$here/dist/Room Tone Studio.app"
rm -rf "$app"; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cp "$sc/target/$1/release/soundcraft" "$app/Contents/MacOS/Room Tone Studio"
cp "$here/icon/icon.icns" "$app/Contents/Resources/icon.icns"
cp "$sc/NOTICE" "$sc/ATTRIBUTION.md" "$sc/LICENSE-MIT" "$sc/LICENSE-APACHE" "$here/LICENSE" "$here/NOTICE.md" "$app/Contents/Resources/"
cat > "$app/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Room Tone Studio</string>
<key>CFBundleDisplayName</key><string>Room Tone Studio</string>
<key>CFBundleExecutable</key><string>Room Tone Studio</string>
<key>CFBundleIdentifier</key><string>io.github.cherrygarcia-cpu.room-tone-studio</string>
<key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleVersion</key><string>0.1.0</string>
<key>CFBundleIconFile</key><string>icon</string>
<key>LSMinimumSystemVersion</key><string>11.0</string>
<key>LSApplicationCategoryType</key><string>public.app-category.music</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSSupportsAutomaticGraphicsSwitching</key><true/>
<key>NSMicrophoneUsageDescription</key><string>Room Tone Studio records from the input you choose.</string>
</dict></plist>
P
codesign --force --deep --sign - "$app"; codesign --verify "$app"
ditto -c -k --keepParent "$app" "$here/dist/$2.zip"
