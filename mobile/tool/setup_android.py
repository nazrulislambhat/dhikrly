#!/usr/bin/env python3
"""Prepares the android/ folder that `flutter create` generates.

Run from mobile/, after:
  flutter create --platforms=android --org com.stacknothing --project-name dhikrly .
Safe to run more than once. Stops with an error if Flutter's template changes in
a way it doesn't recognise, rather than producing a half-configured app.

The launcher icons come from the website's media kit (public/app-icons/android),
which scripts/brand/build-brand.mjs draws, so the app and the site never differ.
"""
import pathlib
import shutil

APP = pathlib.Path("android/app")
ICONS = pathlib.Path("../public/app-icons/android/res")


def insert(text, anchor, addition, *, after=True):
    if addition in text:
        return text
    if text.count(anchor) != 1:
        raise SystemExit(f"Expected exactly one {anchor!r}; Flutter's template changed.")
    return text.replace(anchor, anchor + addition if after else addition + anchor)


def swap(text, old, new):
    if new in text:
        return text
    if text.count(old) != 1:
        raise SystemExit(f"Expected exactly one {old!r}; Flutter's template changed.")
    return text.replace(old, new)


# --- Manifest -------------------------------------------------------------
path = APP / "src/main/AndroidManifest.xml"
m = path.read_text()
m = insert(
    m,
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android">',
    """
    <uses-permission android:name="android.permission.INTERNET"/>""",
)
m = insert(
    m,
    """                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>""",
    """
            <!-- Email links and Google sign-in come back here (Config.authRedirect). -->
            <intent-filter>
                <action android:name="android.intent.action.VIEW"/>
                <category android:name="android.intent.category.DEFAULT"/>
                <category android:name="android.intent.category.BROWSABLE"/>
                <data android:scheme="com.stacknothing.dhikrly" android:host="login-callback"/>
            </intent-filter>""",
)
# supabase_flutter opens these links itself; stop Flutter's router opening them too.
m = insert(
    m,
    "        </activity>",
    """            <meta-data android:name="flutter_deeplinking_enabled" android:value="false"/>
""",
    after=False,
)
m = swap(m, 'android:label="dhikrly"', 'android:label="Dhikrly"')
m = insert(m, 'android:icon="@mipmap/ic_launcher"', '\n        android:roundIcon="@mipmap/ic_launcher_round"')
path.write_text(m)

# --- Icons ----------------------------------------------------------------
res = APP / "src/main/res"
if not ICONS.is_dir():
    raise SystemExit(f"No icons at {ICONS}; run from mobile/ in the dhikrly repo.")
for density in ICONS.iterdir():
    if density.is_dir():
        shutil.copytree(density, res / density.name, dirs_exist_ok=True)

# Adaptive icon (Android 8+): the D on the emerald sky, and a themed monochrome
# version for Android 13's matching icons.
adaptive = res / "mipmap-anydpi-v26"
adaptive.mkdir(parents=True, exist_ok=True)
xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
"""
(adaptive / "ic_launcher.xml").write_text(xml)
(adaptive / "ic_launcher_round.xml").write_text(xml)

print("Android project ready.")
