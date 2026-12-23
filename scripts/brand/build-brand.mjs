#!/usr/bin/env node
/**
 * Builds Dhikrly's media kit and every app icon from one mark: the D is the sun.
 *
 *   node scripts/brand/build-brand.mjs            icons, social graphics, kit
 *   node scripts/brand/build-brand.mjs --video    also the GIF, MP4 and WebM loops
 *
 * The mark's animation is read from app/swiss/components.css (.dl-mark), so the
 * site and the kit always move the same way. Stills are the animation paused at
 * a time of day. Text is Inter ExtraBold, outlined in scripts/brand/wordmark.json
 * (python3 scripts/brand/wordmark.py). Rendering uses Chrome through Playwright.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const PUB = path.join(ROOT, 'public');
const KIT = path.join(PUB, 'brand/sun');
const WITH_VIDEO = process.argv.includes('--video');

/* Brand colours, the same values as the --logo-* tokens in app/swiss/tokens.css. */
const C = {
  night: '#0B1230',
  dawn: '#F8BBA3',
  day: '#2B3FD6',
  dusk: '#C2391B',
  sunNight: '#F3F1E4',
  sunDawn: '#FFF1C9',
  sunDay: '#FFFFFF',
  sunDusk: '#FFC64A',
  dawnInk: '#3B1420',
  ink: '#121A2B',
  ink2: '#555C6C',
};
const TOKENS = `:root{--logo-night:${C.night};--logo-dawn:${C.dawn};--logo-day:${C.day};--logo-dusk:${C.dusk};--logo-sun-night:${C.sunNight};--logo-sun-dawn:${C.sunDawn};--logo-sun-day:${C.sunDay};--logo-sun-dusk:${C.sunDusk};--logo-dawn-ink:${C.dawnInk};}`;

/* Times of day in the 12-second loop. */
const PHASES = { dawn: 1.92, sunrise: 3.12, midday: 6, sunset: 8.64, night: 11 };
const LOOP = 12;

/* The mark's CSS, taken from the site so there is one source. */
const siteCss = fs.readFileSync(path.join(ROOT, 'app/swiss/components.css'), 'utf8');
const MARK_CSS = siteCss.slice(siteCss.indexOf('@keyframes logo-sky'), siteCss.indexOf("/* At night the sky is almost"));
if (!MARK_CSS.includes('.dl-mark .dl-sun')) throw new Error('Mark CSS not found in components.css');

const WORD = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/brand/wordmark.json'), 'utf8'));
const D_PATH = 'M35 20A30 30 0 0 1 35 80Z';

/* ---------- markup ---------- */

/** The mark as on the site (components/ui/Logo.tsx), with an optional corner radius in %. */
function markEl(size, { radius = 24, cls = '' } = {}) {
  return `<svg class="dl-mark ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" style="border-radius:${radius}%">
<rect class="dl-sky" width="100" height="100" fill="var(--logo-day)"/>
<g class="dl-stars" opacity="0" fill="var(--logo-sun-day)"><circle cx="20" cy="22" r="1"/><circle cx="78" cy="18" r="1.2"/><circle cx="66" cy="34" r=".8"/><circle cx="28" cy="40" r=".8"/><circle cx="86" cy="46" r="1"/></g>
<path class="dl-sun" d="${D_PATH}" fill="var(--logo-sun-day)"/>
<rect class="dl-ground" y="65" width="100" height="35" fill="var(--logo-day)" transform="translate(0 40)"/>
<line class="dl-horizon" x1="12" y1="65" x2="88" y2="65" stroke="var(--logo-sun-day)" stroke-width="2.4" stroke-linecap="round" opacity="0"/>
</svg>`;
}

/**
 * Wordmark as SVG, in em units scaled to `fs` px. With tile, the mark stands in
 * for the D (as in the site header); without, the D is drawn as a letter: the
 * upright half sun, one cap height tall.
 */
function wordmark(fs, { colour = C.ink, tile = true, markColour } = {}) {
  const cap = WORD.capHeight;
  const word = WORD.hikrly;
  if (tile) {
    const m = 1.12, gap = 0.1, base = 0.38 + m / 2; // baseline sits 0.38em below the mark's centre
    const w = m + gap + word.advance, h = Math.max(m, base + 0.22); // room for the y's tail
    return {
      w: w * fs, h: h * fs,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${(w * fs).toFixed(1)}" height="${(h * fs).toFixed(1)}" viewBox="0 0 ${w.toFixed(4)} ${h.toFixed(4)}">
${tileSvg({ x: 0, y: 0, s: m })}
<path transform="translate(${(m + gap).toFixed(4)} ${base.toFixed(4)})" fill="${colour}" d="${word.d}"/></svg>`,
    };
  }
  const dw = cap / 2, gap = 0.075;
  const w = dw + gap + word.advance, base = 0.78, h = base + 0.23; // room above the h and below the y
  return {
    w: w * fs, h: h * fs,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${(w * fs).toFixed(1)}" height="${(h * fs).toFixed(1)}" viewBox="0 0 ${w.toFixed(4)} ${h.toFixed(4)}">
<path fill="${markColour || colour}" d="M0 ${(base - cap).toFixed(4)}A${dw.toFixed(4)} ${dw.toFixed(4)} 0 0 1 0 ${base.toFixed(4)}Z"/>
<path transform="translate(${(dw + gap).toFixed(4)} ${base.toFixed(4)})" fill="${colour}" d="${word.d}"/></svg>`,
  };
}

/** A static midday tile for use inside other SVGs. */
function tileSvg({ x, y, s, rx = 0.24, sky = C.day, sun = C.sunDay }) {
  const r = (rx * s).toFixed(4);
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${sky}"/>
<path transform="translate(${x} ${y}) scale(${s / 100})" fill="${sun}" d="${D_PATH}"/>`;
}

/* ---------- standalone SVG files ---------- */

function svgTile({ size = 1024, rx = 0.24, sky = C.day, sun = C.sunDay } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><title>Dhikrly</title>
<rect width="100" height="100" rx="${rx * 100}" fill="${sky}"/><path fill="${sun}" d="${D_PATH}"/></svg>\n`;
}

/** The D alone, cropped to its own box with a little room. */
function svgD({ fill, size = 1024 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="20 20 60 60"><title>Dhikrly</title><path fill="${fill}" d="${D_PATH}"/></svg>\n`;
}

/** The animated mark as one SVG file: works in browsers, still under reduced motion. */
function svgAnimated({ size = 1024, rx = 0.24 } = {}) {
  const css = MARK_CSS.replace(/var\(--logo-([a-z-]+)\)/g, (_, k) => {
    const key = k.replace(/-([a-z])/g, (_m, ch) => ch.toUpperCase());
    if (!C[key]) throw new Error('Unknown colour ' + k);
    return C[key];
  }).replace(/\.dl-mark\s+/g, '');
  const inner = markEl(100).replace(/<svg[^>]*>|<\/svg>/g, '').replace(/var\(--logo-day\)/g, C.day).replace(/var\(--logo-sun-day\)/g, C.sunDay);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><title>Dhikrly</title>
<style>${css.replace(/\.dl-mark \*/g, '*').replace('.dl-mark { display: block; flex: none; overflow: hidden; border-radius: 24%; }', '').replace(/\.dl-mark\[data-still\][^}]*}/, '')}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
<clipPath id="tile"><rect width="100" height="100" rx="${rx * 100}"/></clipPath>
<g clip-path="url(#tile)">${inner}</g></svg>\n`;
}

/* ---------- pages to render ---------- */

const FONT_FACES = [600, 800]
  .map((w) => `@font-face{font-family:Inter;font-weight:${w};src:url(file://${ROOT}/app/fonts/inter-latin-${w}-normal.woff2)}@font-face{font-family:Inter;font-weight:${w};src:url(file://${ROOT}/app/fonts/inter-latin-ext-${w}-normal.woff2);unicode-range:U+0100-02BA,U+02BD-02C5,U+1E00-1E9F}`)
  .join('');

function page(body, { w, h, bg = 'transparent', t = null }) {
  const freeze = t === null ? '' : `.dl-mark *{animation-delay:-${t}s!important;animation-play-state:paused!important}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONT_FACES}${TOKENS}${MARK_CSS}.dl-mark{display:block;overflow:hidden}${freeze}
html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${bg};font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
.c{width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:center}</style></head><body>${body}</body></html>`;
}

/** A square icon: the tile filling `fill` of the canvas, with corner radius in % of the tile. */
function iconPage(size, { fill = 1, radius = 0, t = PHASES.midday, bg = 'transparent' } = {}) {
  return page(`<div class="c">${markEl(Math.round(size * fill), { radius })}</div>`, { w: size, h: size, bg, t });
}

/** The D alone on a plain background, `scale` of the canvas tall. */
function dPage(w, h, { fill, bg = 'transparent', scale = 0.6 }) {
  const s = h * scale;
  return page(`<div class="c"><svg width="${s / 2}" height="${s}" viewBox="35 20 30 60"><path fill="${fill}" d="${D_PATH}"/></svg></div>`, { w, h, bg });
}

/** A still tile in any colours, e.g. the D in moonlight for dark icons. */
function staticPage(size, { fill = 1, radius = 0, sky = C.night, sun = C.sunNight, bg = 'transparent' } = {}) {
  const s = Math.round(size * fill);
  return page(`<div class="c"><svg width="${s}" height="${s}" viewBox="0 0 100 100"><rect width="100" height="100" rx="${radius}" fill="${sky}"/><path fill="${sun}" d="${D_PATH}"/></svg></div>`, { w: size, h: size, bg });
}
const NIGHT_SQUARE = (s) => staticPage(s, { bg: C.night });

const TAGLINE = 'Prayer times, the Qur’an and your adhkār.';

/** The day in five tiles, labelled. */
function phaseRow(tile, { gap, label }) {
  return `<div style="display:flex;gap:${gap}px">${Object.entries(PHASES)
    .map(([name, t]) => `<div style="display:flex;flex-direction:column;align-items:center;gap:${Math.round(tile * 0.16)}px">
<div style="--t:${t}">${markEl(tile).replace('class="dl-mark ', `class="dl-mark ph-${name} `)}</div>
${label ? `<span style="font-weight:600;font-size:${label}px;color:rgba(255,255,255,.72)">${name[0].toUpperCase() + name.slice(1)}</span>` : ''}</div>`)
    .join('')}</div>`;
}
const ON_SKY = '.on-sky .dl-mark{box-shadow:0 0 0 2px rgba(255,255,255,.42)}';
const PHASE_FREEZE = Object.entries(PHASES)
  .map(([n, t]) => `.ph-${n} *{animation-delay:-${t}s!important;animation-play-state:paused!important}`)
  .join('') + ON_SKY; // on the day sky a midday tile is the same blue, so it carries a faint edge

/** A social graphic: wordmark and line on the day sky, the day in tiles beside it. */
function socialPage(w, h, { fs, tile, tag = true, phases = true, label = true, pad, stack = false }) {
  const wm = wordmark(fs, { colour: '#FFFFFF', tile: false });
  const text = `<div style="display:flex;flex-direction:column;gap:${Math.round(fs * 0.22)}px">${wm.svg}
${tag ? `<p style="margin:0;white-space:nowrap;font-weight:600;font-size:${Math.round(fs * 0.3)}px;letter-spacing:-0.01em;color:rgba(255,255,255,.78)">${TAGLINE}</p>` : ''}</div>`;
  const row = phases ? phaseRow(tile, { gap: Math.round(tile * 0.22), label: label ? Math.round(tile * 0.2) : 0 }) : '';
  const layout = stack
    ? `<div style="display:flex;flex-direction:column;justify-content:center;gap:${Math.round(fs * 0.7)}px;height:100%;padding:0 ${pad}px;box-sizing:border-box">${text}${row}</div>`
    : `<div style="display:flex;align-items:center;justify-content:space-between;gap:${pad}px;height:100%;padding:0 ${pad}px;box-sizing:border-box">${text}${row}</div>`;
  return page(`<style>${PHASE_FREEZE}</style><div class="on-sky" style="height:100%">${layout}</div>`, { w, h, bg: C.day });
}

/* ---------- jobs ---------- */

const jobs = [];
const add = (out, w, h, html, opts = {}) => jobs.push({ out, w, h, html, ...opts });
const P = (...p) => path.join(PUB, ...p);

// Rounded tile for "any" icons; square full-bleed where the system rounds it.
const ROUND = (s) => iconPage(s, { radius: 22.5 });
const SQUARE = (s, t) => iconPage(s, { radius: 0, t, bg: C.day });

// PWA
for (const s of [192, 512]) {
  add(P('app-icons/pwa', `icon-${s}.png`), s, s, ROUND(s));
  add(P('app-icons/pwa', `icon-maskable-${s}.png`), s, s, SQUARE(s));
  add(P('favicon', `icon-${s}.png`), s, s, ROUND(s));
  add(P('favicon', `icon-maskable-${s}.png`), s, s, SQUARE(s));
  add(P(`icon-maskable-${s}.png`), s, s, SQUARE(s));
}
// Favicons and legacy root icons
for (const s of [16, 32, 48, 96, 192, 512]) {
  add(P('favicon', `favicon-${s}.png`), s, s, ROUND(s));
  add(P(`favicon-${s}.png`), s, s, ROUND(s));
}
for (const s of [16, 32, 48, 72, 96, 128, 144, 152, 180, 192, 256, 384, 512]) add(P(`icon-${s}.png`), s, s, ROUND(s));
add(P('favicon/apple-touch-icon.png'), 180, 180, SQUARE(180));
add(P('apple-touch-icon.png'), 180, 180, SQUARE(180));
add(P('favicon/mstile-150x150.png'), 150, 150, dPage(150, 150, { fill: '#FFFFFF', scale: 0.42 }));
add(P('mstile-150x150.png'), 150, 150, dPage(150, 150, { fill: '#FFFFFF', scale: 0.42 }));
add(P('icon-full.png'), 1024, 1024, ROUND(1024));
add(P('icon-mark.png'), 1024, 1024, dPage(1024, 1024, { fill: C.day, scale: 0.8 }));

// iOS: square, no transparency; the system rounds it. Dark is the night sky; tinted is grey.
add(P('app-icons/ios/AppIcon.appiconset/AppIcon-1024.png'), 1024, 1024, SQUARE(1024), { opaque: true });
add(P('app-icons/ios/AppIcon.appiconset/AppIcon-Dark-1024.png'), 1024, 1024, NIGHT_SQUARE(1024), { opaque: true });
add(P('app-icons/ios/AppIcon.appiconset/AppIcon-Tinted-1024.png'), 1024, 1024, dPage(1024, 1024, { fill: '#FFFFFF', bg: '#000000', scale: 0.6 }), { opaque: true });
for (const [name, s] of [['1024', 1024], ['20@2x', 40], ['20@3x', 60], ['29@2x', 58], ['29@3x', 87], ['40@2x', 80], ['40@3x', 120], ['60@2x', 120], ['60@3x', 180], ['76', 76], ['76@2x', 152], ['83.5@2x', 167]])
  add(P('app-icons/ios/all-sizes', `Icon-${name}.png`), s, s, SQUARE(s), { opaque: true });

// macOS: the rounded tile on Apple's 1024 grid (824px tile, transparent margin).
const MAC = (s, t) => iconPage(s, { fill: 824 / 1024, radius: 22.5, t });
for (const [n, s] of [['16x16', 16], ['16x16@2x', 32], ['32x32', 32], ['32x32@2x', 64], ['128x128', 128], ['128x128@2x', 256], ['256x256', 256], ['256x256@2x', 512], ['512x512', 512], ['512x512@2x', 1024]])
  add(P('app-icons/macos/AppIcon.iconset', `icon_${n}.png`), s, s, MAC(s));
add(P('app-icons/macos/AppIcon-dark-1024.png'), 1024, 1024, staticPage(1024, { fill: 824 / 1024, radius: 22.5 }));

// Android: legacy, round, adaptive layers (108dp canvas, 66dp safe zone), Play Store.
for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  const dir = `app-icons/android/res/mipmap-${d}`;
  add(P(dir, 'ic_launcher.png'), s, s, iconPage(s, { fill: 0.92, radius: 18 }));
  add(P(dir, 'ic_launcher_round.png'), s, s, iconPage(s, { fill: 0.92, radius: 50 }));
  const a = s * 2.25;
  add(P(dir, 'ic_launcher_background.png'), a, a, page('', { w: a, h: a, bg: C.day }), { opaque: true });
  add(P(dir, 'ic_launcher_foreground.png'), a, a, dPage(a, a, { fill: '#FFFFFF', scale: 0.4 }));
  add(P(dir, 'ic_launcher_monochrome.png'), a, a, dPage(a, a, { fill: '#FFFFFF', scale: 0.4 }));
}
add(P('app-icons/android/play-store-icon-512.png'), 512, 512, SQUARE(512), { opaque: true });

// Windows tiles: the D on the day sky.
for (const [n, s] of [['Square44x44Logo', 44], ['Square71x71Logo', 71], ['Square150x150Logo', 150], ['Square310x310Logo', 310], ['StoreLogo', 50]])
  add(P('app-icons/windows', `${n}.png`), s, s, SQUARE(s));
add(P('app-icons/windows/Wide310x150Logo.png'), 310, 150, dPage(310, 150, { fill: '#FFFFFF', bg: C.day, scale: 0.5 }));

// Wordmark PNGs
const lockupPage = (fsz, colour, scale = 1) => {
  const wm = wordmark(fsz * scale, { colour });
  return { w: Math.ceil(wm.w), h: Math.ceil(wm.h), html: page(`<div class="c">${wm.svg}</div>`, { w: Math.ceil(wm.w), h: Math.ceil(wm.h) }) };
};

// Social graphics: link preview, banners, covers, profile pictures.
add(P('social/dhikrly-link-preview-og-1200x630.png'), 1200, 630, socialPage(1200, 630, { fs: 150, tile: 132, pad: 88, stack: true }), { opaque: true });
add(P('social/dhikrly-x-twitter-header-1500x500.png'), 1500, 500, socialPage(1500, 500, { fs: 120, tile: 92, pad: 96 }), { opaque: true });
add(P('social/dhikrly-facebook-cover-1640x624.png'), 1640, 624, socialPage(1640, 624, { fs: 130, tile: 104, pad: 110 }), { opaque: true });
add(P('social/dhikrly-linkedin-banner-1584x396.png'), 1584, 396, socialPage(1584, 396, { fs: 104, tile: 84, pad: 96 }), { opaque: true });
add(P('social/dhikrly-linkedin-company-cover-1128x191.png'), 1128, 191, socialPage(1128, 191, { fs: 64, tile: 64, pad: 56, tag: false, label: false }), { opaque: true });
add(P('social/dhikrly-google-play-feature-graphic-1024x500.png'), 1024, 500, socialPage(1024, 500, { fs: 112, tile: 92, pad: 80, stack: true, label: false }), { opaque: true });
add(P('social/dhikrly-youtube-banner-2560x1440.png'), 2560, 1440,
  // YouTube crops to a 1546x423 safe area in the middle on every device.
  page(`<style>${PHASE_FREEZE}</style><div class="c">${socialPage(1546, 423, { fs: 108, tile: 84, pad: 0 }).match(/<body>([\s\S]*)<\/body>/)[1].replace('height:100%', 'height:423px;width:1546px')}</div>`, { w: 2560, h: 1440, bg: C.day }), { opaque: true });
add(P('social/dhikrly-instagram-post-1080x1080.png'), 1080, 1080, socialPage(1080, 1080, { fs: 150, tile: 140, pad: 90, stack: true, label: true }), { opaque: true });
add(P('social/dhikrly-instagram-story-1080x1920.png'), 1080, 1920, socialPage(1080, 1920, { fs: 156, tile: 150, pad: 90, stack: true }), { opaque: true });
for (const s of [400, 1024, 4096]) {
  add(P('social/profile-picture', `dhikrly-profile-day-${s}.png`), s, s, SQUARE(s), { opaque: true });
  add(P('social/profile-picture', `dhikrly-profile-night-${s}.png`), s, s, NIGHT_SQUARE(s), { opaque: true });
}

// The kit: the mark at each time of day, the D alone, the wordmark.
for (const [n, t] of Object.entries(PHASES)) {
  add(path.join(KIT, `dhikrly-mark-${n}-1024.png`), 1024, 1024, iconPage(1024, { radius: 24, t }));
  add(path.join(KIT, `dhikrly-mark-${n}-square-1024.png`), 1024, 1024, iconPage(1024, { radius: 0, t }), { opaque: true });
}
add(path.join(KIT, 'dhikrly-mark-4096.png'), 4096, 4096, iconPage(4096, { radius: 24 }));
for (const [n, fill] of [['blue', C.day], ['ink', C.ink], ['white', '#FFFFFF'], ['black', '#000000']])
  add(path.join(KIT, `dhikrly-d-${n}-2048.png`), 2048, 2048, dPage(2048, 2048, { fill, scale: 0.84 }));
for (const [n, colour] of [['ink', C.ink], ['white', '#FFFFFF']]) {
  const l = lockupPage(240, colour);
  add(path.join(KIT, `dhikrly-logo-${n}-2x.png`), l.w, l.h, l.html);
  const xl = lockupPage(240, colour, 4);
  add(path.join(KIT, `dhikrly-logo-${n}-4k.png`), xl.w, xl.h, xl.html);
}
{
  const l = lockupPage(60, C.ink);
  add(P('logo.png'), l.w, l.h, l.html);
  const l2 = lockupPage(120, C.ink);
  add(P('logo@2x.png'), l2.w, l2.h, l2.html);
  add(P('logo2x.png'), l2.w, l2.h, l2.html);
}
add(path.join(KIT, 'dhikrly-day-in-five-3000x900.png'), 3000, 900,
  page(`<style>${PHASE_FREEZE}</style><div class="c">${phaseRow(440, { gap: 96, label: 0 })}</div>`, { w: 3000, h: 900, bg: '#FFFFFF' }), { opaque: true });

// Wallpapers: the D as the sun, below the clock on phones and centred on desktops.
const WALL = {
  blue: { bg: C.day, sun: C.sunDay },
  paper: { bg: '#FFFFFF', sun: C.day },
  night: { bg: C.night, sun: C.sunNight, stars: true },
  black: { bg: '#000000', sun: '#FFFFFF' },
};
const WALL_SIZES = [
  ['phone', 'iphone-pro', 1179, 2556], ['phone', 'iphone-pro-max', 1290, 2796],
  ['phone', 'android-fhd', 1080, 2400], ['phone', 'android-qhd', 1440, 3200],
  ['tablet', 'ipad-portrait', 2048, 2732], ['tablet', 'ipad-landscape', 2732, 2048],
  ['desktop', 'desktop-1080p', 1920, 1080], ['desktop', 'desktop-1440p', 2560, 1440],
  ['desktop', 'desktop-4k', 3840, 2160], ['desktop', 'macbook-pro-16', 3456, 2234],
  ['desktop', 'ultrawide', 3440, 1440],
];
for (const [v, c] of Object.entries(WALL))
  for (const [kind, name, w, h] of WALL_SIZES) {
    const portrait = h > w, dh = Math.min(w, h) * (portrait ? 0.5 : 0.3), cy = h * (portrait ? 0.56 : 0.5);
    const stars = c.stars
      ? [[0.18, 0.2, 1], [0.8, 0.16, 1.3], [0.68, 0.3, 0.8], [0.26, 0.36, 0.8], [0.86, 0.42, 1], [0.12, 0.62, 0.9], [0.74, 0.74, 1.1], [0.4, 0.12, 0.7]]
          .map(([x, y, r]) => `<circle cx="${x * w}" cy="${y * h}" r="${r * Math.min(w, h) * 0.003}" fill="${C.sunNight}" opacity=".8"/>`).join('')
      : '';
    add(P('wallpapers', v, kind, `dhikrly-sun-${v}-${name}-${w}x${h}.png`), w, h,
      page(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">${stars}
<path fill="${c.sun}" d="M${w / 2 - dh / 4} ${cy - dh / 2}a${dh / 2} ${dh / 2} 0 0 1 0 ${dh}Z"/></svg>`, { w, h, bg: c.bg }), { opaque: true });
  }

/* ---------- run ---------- */

function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}

async function main() {
  // SVGs
  const tile = svgTile();
  for (const f of ['favicon/favicon.svg', 'favicon.svg']) write(P(f), svgTile({ size: 64, rx: 0.225 }));
  for (const f of ['favicon/safari-pinned-tab.svg', 'safari-pinned-tab.svg']) write(P(f), svgD({ fill: '#000000', size: 100 }));
  write(P('icon-full.svg'), tile);
  write(P('icon-mark.svg'), svgD({ fill: C.day }));
  write(path.join(KIT, 'dhikrly-mark.svg'), tile);
  write(path.join(KIT, 'dhikrly-mark-square.svg'), svgTile({ rx: 0 }));
  write(path.join(KIT, 'dhikrly-mark-night.svg'), svgTile({ sky: C.night, sun: C.sunNight }));
  write(path.join(KIT, 'dhikrly-mark-animated.svg'), svgAnimated());
  for (const [n, fill] of [['blue', C.day], ['ink', C.ink], ['white', '#FFFFFF'], ['black', '#000000']]) write(path.join(KIT, `dhikrly-d-${n}.svg`), svgD({ fill }));
  for (const [n, colour] of [['ink', C.ink], ['white', '#FFFFFF']]) write(path.join(KIT, `dhikrly-logo-${n}.svg`), wordmark(120, { colour }).svg + '\n');
  for (const [n, colour, markColour] of [['ink', C.ink, C.day], ['white', '#FFFFFF', '#FFFFFF']])
    write(path.join(KIT, `dhikrly-wordmark-${n}.svg`), wordmark(120, { colour, tile: false, markColour }).svg + '\n');
  write(P('logo.svg'), wordmark(60, { colour: C.ink }).svg + '\n');

  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  for (const j of jobs) {
    await pg.setViewportSize({ width: Math.round(j.w), height: Math.round(j.h) });
    await pg.setContent(j.html, { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    fs.mkdirSync(path.dirname(j.out), { recursive: true });
    await pg.screenshot({ path: j.out, omitBackground: !j.opaque, clip: { x: 0, y: 0, width: Math.round(j.w), height: Math.round(j.h) } });
  }
  console.log(`Rendered ${jobs.length} images`);

  // ICO and ICNS from the PNGs.
  execFileSync('python3', ['-c', `
from PIL import Image
p='${PUB}'
for out,src,sizes in [(p+'/favicon/favicon.ico',p+'/icon-512.png',[16,32,48]),(p+'/favicon.ico',p+'/icon-512.png',[16,32,48]),(p+'/app-icons/windows/app.ico',p+'/icon-512.png',[16,32,48,64,128,256])]:
    Image.open(src).save(out, sizes=[(s,s) for s in sizes])
Image.open(p+'/app-icons/macos/AppIcon.iconset/icon_512x512@2x.png').save(p+'/app-icons/macos/AppIcon.icns')
`]);

  if (WITH_VIDEO) await videos(pg);
  await browser.close();

  // The kit in one download.
  const zip = path.join(PUB, 'brand/dhikrly-media-kit.zip');
  fs.rmSync(zip, { force: true });
  execFileSync('zip', ['-qr', '-X', zip, 'sun', '-x', '*.DS_Store'], { cwd: path.join(PUB, 'brand') });
}

/** Loops: the mark (MP4, WebM, GIF) and the wordmark on white (MP4). */
async function videos(pg) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dhikrly-frames-'));
  const film = async (name, w, h, body, fps, bg) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir);
    await pg.setViewportSize({ width: w, height: h });
    const n = LOOP * fps;
    for (let i = 0; i < n; i++) {
      const t = ((i / fps) + PHASES.midday - 1.2) % LOOP; // start on the D
      await pg.setContent(page(body, { w, h, bg, t }), { waitUntil: 'load' });
      await pg.screenshot({ path: path.join(dir, `${String(i).padStart(4, '0')}.png`) });
    }
    return path.join(dir, '%04d.png');
  };
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);

  const mark = await film('mark', 1080, 1080, `<div class="c">${markEl(1080, { radius: 0 })}</div>`, 30, C.day);
  ff('-framerate', '30', '-i', mark, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(KIT, 'dhikrly-mark-animated-1080.mp4'));
  ff('-framerate', '30', '-i', mark, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '42', '-row-mt', '1', '-deadline', 'realtime', '-cpu-used', '8', path.join(KIT, 'dhikrly-mark-animated-1080.webm'));
  ff('-framerate', '30', '-i', mark, '-vf', 'fps=20,scale=480:480:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none', '-loop', '0', path.join(KIT, 'dhikrly-mark-animated-480.gif'));

  const fsz = 260, wm = wordmark(fsz, { colour: C.ink });
  // The still tile in the wordmark is covered by the moving mark.
  const lock = await film('lockup', 1920, 1080, `<div class="c"><div style="position:relative">${wm.svg}<div style="position:absolute;left:0;top:0">${markEl(Math.round(fsz * 1.12))}</div></div></div>`, 30, '#FFFFFF');
  ff('-framerate', '30', '-i', lock, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(KIT, 'dhikrly-logo-animated-1920x1080.mp4'));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('Rendered loops');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
