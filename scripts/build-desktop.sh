#!/usr/bin/env bash
set -e

echo "============================================="
echo "  Building Dhikrly for macOS (.dmg)          "
echo "============================================="

# 1. Build Next.js with standalone output
echo "→ 1/5 Building Next.js production bundle..."
npx next build --webpack

# 2. Copy static and public assets to standalone (excluding any previous .dmg files)
echo "→ 2/5 Synchronizing static and public assets..."
mkdir -p .next/standalone/.next
rm -rf .next/standalone/public
mkdir -p .next/standalone/public
rsync -av --exclude="*.dmg" --exclude="*.blockmap" public/ .next/standalone/public/ >/dev/null
cp -R .next/static .next/standalone/.next/

if [ -f .env.local ]; then
  cp .env.local .next/standalone/
elif [ -f .env ]; then
  cp .env .next/standalone/
fi

# 3. Ensure icon.icns and tray icons exist
echo "→ 3/5 Verifying macOS icon assets..."
mkdir -p electron/assets
cp public/icon-512.png electron/assets/icon.png
if [ ! -f electron/assets/tray-icon.png ]; then
  sips -z 18 18 public/icon-512.png --out electron/assets/tray-icon.png >/dev/null
  sips -z 36 36 public/icon-512.png --out electron/assets/tray-icon@2x.png >/dev/null
fi

if [ ! -f build/icon.icns ]; then
  mkdir -p build/Dhikrly.iconset
  sips -z 16 16     public/icon-512.png --out build/Dhikrly.iconset/icon_16x16.png >/dev/null
  sips -z 32 32     public/icon-512.png --out build/Dhikrly.iconset/icon_16x16@2x.png >/dev/null
  sips -z 32 32     public/icon-512.png --out build/Dhikrly.iconset/icon_32x32.png >/dev/null
  sips -z 64 64     public/icon-512.png --out build/Dhikrly.iconset/icon_32x32@2x.png >/dev/null
  sips -z 128 128   public/icon-512.png --out build/Dhikrly.iconset/icon_128x128.png >/dev/null
  sips -z 256 256   public/icon-512.png --out build/Dhikrly.iconset/icon_128x128@2x.png >/dev/null
  sips -z 256 256   public/icon-512.png --out build/Dhikrly.iconset/icon_256x256.png >/dev/null
  sips -z 512 512   public/icon-512.png --out build/Dhikrly.iconset/icon_256x256@2x.png >/dev/null
  sips -z 512 512   public/icon-512.png --out build/Dhikrly.iconset/icon_512x512.png >/dev/null
  sips -z 1024 1024 public/icon-512.png --out build/Dhikrly.iconset/icon_512x512@2x.png >/dev/null
  iconutil -c icns build/Dhikrly.iconset -o build/icon.icns
fi

# 4. Package with electron-builder
echo "→ 4/5 Packaging macOS app and generating .dmg installer..."
npx electron-builder --mac dmg --arm64 --publish never

# 5. Make DMG downloadable inside the web application
echo "→ 5/5 Staging DMG for downloadable distribution..."
mkdir -p public/downloads
DMG_FILE=$(find dist -maxdepth 1 -name "*.dmg" | head -n 1)

if [ -n "$DMG_FILE" ]; then
  cp "$DMG_FILE" public/downloads/Dhikrly-macOS.dmg
  cp "$DMG_FILE" public/downloads/Dhikrly.dmg
  echo "✔ Successfully staged DMG to public/downloads/Dhikrly.dmg and public/downloads/Dhikrly-macOS.dmg"
  ls -lh "$DMG_FILE"
fi

echo "============================================="
echo "  Build Completed Successfully!              "
echo "  DMG location: $(pwd)/$DMG_FILE"
echo "============================================="
