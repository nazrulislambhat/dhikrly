# Dhikrly brand assets: Horizon

The mark is half a sun on the horizon, with a shorter line under it. The day
starts at Fajr. Blue #2b3fd6, ink #121a2b, white. In dark it is #8291ff on
#0e1116. Every file here is made from one generator (100-unit grid) and the
4096px masters in `brand/horizon/`.

brand/horizon/     4K masters: app icon (blue, light, dark) as SVG and 4096 PNG,
                   the mark alone (ink, night, black, white), logo with wordmark,
                   social header 3840x1280
symbol/            The mark and app icon as SVG, plus 1024 PNG marks
favicon/           favicon.ico (16, 32, 48), favicon.svg, 16 to 512 PNG, apple-touch-icon,
                   maskable icons, Safari pinned tab, Windows tile. Small sizes use a
                   simpler cut: a bigger sun and one heavier line
app-icons/ios/     AppIcon.appiconset (light, dark, tinted 1024) and all-sizes/ for older Xcode
app-icons/android/ res/mipmap-*: launcher, round, adaptive background and foreground, themed
                   monochrome. play-store-icon-512.png for the Play Console
app-icons/pwa/     icon-192/512 (any) and icon-maskable-192/512
app-icons/macos/   AppIcon.iconset, AppIcon.icns, dark 1024
app-icons/windows/ app.ico and Store tile logos
social/            profile-picture/ (blue and dark; 4096, 1024, 400; safe for circle crops),
                   X header 1500x500, LinkedIn banner 1584x396 and company cover 1128x191,
                   Facebook cover 1640x624, YouTube banner 2560x1440 (words inside the
                   1546x423 safe area), Google Play feature graphic 1024x500, link preview 1200x630
wallpapers/        Horizon in four colours: blue, paper, night and black (for OLED screens).
                   phone/ (iPhone Pro and Pro Max, Android FHD and QHD), tablet/ (iPad
                   portrait and landscape), desktop/ (1080p, 1440p, 4K, MacBook Pro 16,
                   ultrawide). The horizon sits below the clock and above the dock.
                   Redraw with: python3 scripts/horizon-wallpapers.py (needs cairocffi)
