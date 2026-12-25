#!/usr/bin/env bash
set -euo pipefail
package=com.castelnoleal.asterchat.preview
adb install -r generated-app/app/build/outputs/apk/debug/app-debug.apk
adb shell monkey -p "$package" -c android.intent.category.LAUNCHER 1
for i in {1..20}; do
  sleep 3
  adb shell uiautomator dump /sdcard/aster-ui.xml >/dev/null 2>&1 || continue
  if adb shell cat /sdcard/aster-ui.xml | grep -F 'Where shall we begin?' >/dev/null; then
    sleep 30
    adb shell pidof "$package"
    adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' | grep -F "$package"
    exit 0
  fi
done
echo 'Aster chat surface did not appear' >&2
exit 1
