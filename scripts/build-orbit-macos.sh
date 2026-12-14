#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' desktop/macos/Info.plist)"
OUT=build/orbit-macos
APP="$OUT/Orbit.app"
DMG="$OUT/Orbit-$VERSION.dmg"
ZIP="$OUT/Orbit-$VERSION.zip"
mkdir -p "$OUT/bin" "$APP/Contents/MacOS" "$APP/Contents/Resources"
SDK="$(xcrun --sdk macosx --show-sdk-path)"
for arch in arm64 x86_64; do
  xcrun --sdk macosx swiftc -swift-version 5 -O -target "$arch-apple-macosx14.0" -sdk "$SDK" \
    desktop/macos/Orbit.swift desktop/macos/OrbitUpdater.swift -framework AppKit -framework WebKit -o "$OUT/bin/Orbit-$arch"
done
lipo -create "$OUT/bin/Orbit-arm64" "$OUT/bin/Orbit-x86_64" -output "$APP/Contents/MacOS/Orbit"
lipo "$APP/Contents/MacOS/Orbit" -verify_arch arm64 x86_64
cp desktop/macos/Info.plist "$APP/Contents/Info.plist"
plutil -lint "$APP/Contents/Info.plist"
swift desktop/macos/MakeIcon.swift "$OUT/AppIcon.iconset"
iconutil -c icns "$OUT/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
cp desktop/macos/orbit-update.sh "$APP/Contents/Resources/orbit-update.sh"
chmod 755 "$APP/Contents/Resources/orbit-update.sh"
bash -n "$APP/Contents/Resources/orbit-update.sh"
codesign --force --sign - "$APP"
codesign --verify --deep --strict "$APP"
mkdir -p "$OUT/staging"
ditto "$APP" "$OUT/staging/Orbit.app"
ln -sfn /Applications "$OUT/staging/Applications"
hdiutil create -ov -format UDZO -volname "Orbit $VERSION" -srcfolder "$OUT/staging" "$DMG"
hdiutil verify "$DMG"
ditto -c -k --sequesterRsrc --keepParent "$APP" "$ZIP"
(cd "$OUT" && shasum -a 256 "Orbit-$VERSION.dmg" "Orbit-$VERSION.zip" > SHA256SUMS.txt && shasum -a 256 -c SHA256SUMS.txt)
