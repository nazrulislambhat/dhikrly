---
name: electron-macos-packaging
description: >-
  Covers the Electron macOS desktop application architecture, packaging, auto-updates, and native menus for Dhikrly.
  Use when modifying Electron main/preload processes, DMG builds, or desktop-specific features.
---

# Electron Desktop & macOS Packaging

Dhikrly packages the Next.js web application into a native macOS desktop experience (`.dmg`) using Electron.

## Architecture

- **Main Process**: [`electron/main.ts`](file:///Users/nazrul/code/dhikrly/electron/main.ts) initializes the BrowserWindow, manages macOS native menus, tray icons, and handles deep links (`dhikrly://`).
- **Preload Script**: [`electron/preload.ts`](file:///Users/nazrul/code/dhikrly/electron/preload.ts) exposes safe, context-isolated IPC APIs to the renderer window.
- **Build Configuration**: [`electron-builder.json`](file:///Users/nazrul/code/dhikrly/electron-builder.json) defines macOS targets (DMG, universal/arm64/x64), signing entitlements, and category mappings.

## Essential Scripts

- Run Electron in development: `npm run electron:dev`
- Build desktop app: `npm run build:desktop`
- Auto-updates powered by `electron-updater` checking GitHub Releases.

## macOS Packaging Best Practices

- Always ensure permissions for notifications and audio playback operate smoothly in sandboxed macOS environments.
- Verify that offline storage (CacheStorage and IndexedDB) persists across app restarts inside Electron's application data directory.
