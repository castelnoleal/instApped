#!/usr/bin/env bash
# Opens a built app on the running Android emulator and checks it stays open.
#   scripts/native/emulator-check.sh <apk> <manifest.json> <screenshot.png>
set -eu
APK=$1 PKG=$(jq -r .packageName "$2") SHOT=$3
adb wait-for-device
for i in $(seq 1 30); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 5; done
sleep 10
adb install -r "$APK" || { adb kill-server; adb start-server; adb wait-for-device; sleep 15; adb install -r "$APK"; }
adb logcat -c
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 30
adb logcat -d > /tmp/native-runtime.log || true
if grep -A30 "FATAL EXCEPTION" /tmp/native-runtime.log | grep -q "Process: $PKG"; then
  echo "::error::The app closed right after opening (crash)."
  grep -A40 "FATAL EXCEPTION" /tmp/native-runtime.log | head -80
  exit 1
fi
if ! adb shell pidof "$PKG" >/dev/null; then
  echo "::error::The app isn't running after opening."
  grep -iE "$PKG|AndroidRuntime|ActivityManager" /tmp/native-runtime.log | tail -n 80 || true
  exit 1
fi
adb shell screencap -p /sdcard/shot.png && adb pull /sdcard/shot.png "$SHOT" >/dev/null || true
echo "The app opened and kept running."
