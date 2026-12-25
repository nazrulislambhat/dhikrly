#!/usr/bin/env bash
source .github/smoke.sh
{
adb logcat -c
if [ -f first.apk ]; then
  echo "== installing the older build first"; adb install -r -g first.apk; launch; onboard; explore
  echo "== updating"; adb install -r -g dhikrly.apk; launch; explore
else
  adb install -r -g dhikrly.apk; launch; onboard; explore
fi
} 2>&1 | tee steps.txt
adb logcat -d > logcat.txt
grep -E "dhikrly|AndroidRuntime|FATAL|ANR|flutter|audioservice|not responding" logcat.txt > logcat-short.txt || true
