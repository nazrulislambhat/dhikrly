#!/usr/bin/env bash
source .github/smoke.sh
{
adb install -r -g dhikrly.apk; launch; onboard
adb shell am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:com.stacknothing.dhikrly; sleep 6; shot appinfo
adb shell input keyevent 3; sleep 2; shot home-screen
adb shell cmd package resolve-activity --brief com.stacknothing.dhikrly | tail -1
adb shell dumpsys package com.stacknothing.dhikrly | grep -iE "icon|versionName" | head
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -iE "dhikrly.*icon|IconCache|AppIcon" logcat.txt > logcat-short.txt || true
