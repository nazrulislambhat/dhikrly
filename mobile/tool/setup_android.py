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
    <uses-permission android:name="android.permission.INTERNET"/>
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>""",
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
# Prayer reminders are scheduled with Android, so they arrive with the app
# closed and come back after a restart (flutter_local_notifications).
m = insert(
    m,
    "    </application>",
    """        <!-- The home-screen widget (android_overlay/kotlin/PrayerWidget.kt). -->
        <receiver android:exported="false" android:name=".PrayerWidget">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE"/>
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/prayer_widget_info"/>
        </receiver>
        <receiver android:exported="false" android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationReceiver"/>
        <receiver android:exported="false" android:name="com.dexterous.flutterlocalnotifications.ActionBroadcastReceiver"/>
        <receiver android:exported="false" android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationBootReceiver">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED"/>
                <action android:name="android.intent.action.QUICKBOOT_POWERON"/>
                <action android:name="com.htc.intent.action.QUICKBOOT_POWERON"/>
            </intent-filter>
        </receiver>
""",
    after=False,
)
# Android 11 and later only show the app the browsers and map apps it asks
# about: Directions and the bookshops open in them (url_launcher).
m = insert(
    m,
    "    <queries>",
    """
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>""",
)
m = swap(m, 'android:label="dhikrly"', 'android:label="Dhikrly"')
m = insert(m, 'android:icon="@mipmap/ic_launcher"', '\n        android:roundIcon="@mipmap/ic_launcher_round"')
path.write_text(m)

# --- Gradle ---------------------------------------------------------------
path = APP / "build.gradle.kts"
g = path.read_text()
g = swap(g, "compileSdk = flutter.compileSdkVersion", "compileSdk = 37")
g = insert(g, "    compileOptions {", "\n        isCoreLibraryDesugaringEnabled = true")
dep = 'coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")'
if dep not in g:
    g += f"\ndependencies {{\n    {dep}\n}}\n"
path.write_text(g)

# --- Kotlin and resources ------------------------------------------------
main = APP / "src/main/kotlin/com/stacknothing/dhikrly/MainActivity.kt"
if not main.exists():
    raise SystemExit("MainActivity.kt isn't where it was; Flutter's template changed.")
for kt in pathlib.Path("android_overlay/kotlin").glob("*.kt"):
    shutil.copy(kt, main.parent / kt.name)
# The status-bar D, the prayer chime (tool/make_chime.py), the opening
# screen and the widget's layouts.
shutil.copytree("android_overlay/res", APP / "src/main/res", dirs_exist_ok=True)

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
