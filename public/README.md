# Dhikrly brand assets: the D is the sun

The mark is the letter D drawn as the sun. Through one day it rises as a half
sun at dawn, stands up as the D at midday and lies down to set at dusk. At night
the stars come out, and then the day starts again. The loop takes 12 seconds.
When the mark stands still it shows midday: a white D on the day sky.

On the site the mark is `DhikrlyMark` and the wordmark (the mark in place of the
D, then "hikrly") is `DhikrlyLogo`, both in `components/ui/Logo.tsx`. Their
animation is in `app/swiss/components.css` and stops under reduced motion.

Every file below comes from one script and uses the same CSS as the site:

    node scripts/brand/build-brand.mjs            icons, social graphics, wallpapers, kit
    node scripts/brand/build-brand.mjs --video    also the GIF, MP4 and WebM loops

## Colours

| Time    | Sky       | Sun       |
| ------- | --------- | --------- |
| Dawn    | `#F8BBA3` | `#FFF1C9` |
| Midday  | `#0B7A50` | `#FFFFFF` |
| Sunset  | `#C2391B` | `#FFC64A` |
| Night   | `#0B1230` | `#F3F1E4` |

The horizon line at dawn is `#3B1420`; at other times it is white. Text is ink
`#121A2B` on white, or white on the day sky. The type is Inter ExtraBold.

## Using it

- Keep clear space of a quarter of the mark's width on every side.
- The smallest size is 16px for the mark and 20px type for the wordmark.
- On the day sky, give the tile a faint white edge so it doesn't disappear.
- Don't recolour, stretch or rotate the mark, and don't put words inside it.

## Files

    brand/sun/                The media kit
      dhikrly-mark.svg          Tile, midday (also -square, -night)
      dhikrly-mark-animated.svg The animated tile as one SVG file
      dhikrly-mark-4096.png     Tile, midday, 4096px
      dhikrly-mark-<time>-1024.png         Dawn, sunrise, midday, sunset and night,
      dhikrly-mark-<time>-square-1024.png  rounded and square
      dhikrly-mark-animated-1080.mp4/.webm, -480.gif   The 12-second loop
      dhikrly-logo-ink/white.svg (and 2x and 4k PNGs)  The wordmark with the tile
      dhikrly-wordmark-ink/white.svg   The wordmark with the D as a letter
      dhikrly-logo-animated-1920x1080.mp4              The wordmark moving, on white
      dhikrly-d-blue/ink/white/black.svg (and 2048 PNGs)  The D alone
      dhikrly-day-in-five-3000x900.png The day in five tiles
    brand/dhikrly-media-kit.zip  Everything in brand/sun/ in one download
    favicon/                  favicon.ico (16, 32, 48), favicon.svg, 16 to 512 PNG,
                              apple-touch-icon, maskable icons, Safari pinned tab, Windows tile
    app-icons/ios/            AppIcon.appiconset (light, dark, tinted 1024) and all-sizes/
    app-icons/android/        res/mipmap-*: launcher, round, adaptive background and
                              foreground, themed monochrome; play-store-icon-512.png
    app-icons/pwa/            icon-192/512 (any) and icon-maskable-192/512
    app-icons/macos/          AppIcon.iconset, AppIcon.icns, dark 1024
    app-icons/windows/        app.ico and Store tile logos
    social/                   Link preview 1200x630, X header 1500x500, LinkedIn banner
                              1584x396 and company cover 1128x191, Facebook cover 1640x624,
                              YouTube banner 2560x1440 (inside the 1546x423 safe area),
                              Google Play feature graphic 1024x500, Instagram post 1080x1080
                              and story 1080x1920, profile-picture/ (day and night; 4096,
                              1024, 400; safe for circle crops)
    wallpapers/               The D in four colours: blue, paper, night and black (for OLED).
                              phone/, tablet/ and desktop/ sizes
