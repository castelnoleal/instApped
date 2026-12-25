#!/usr/bin/env bash
set -euo pipefail
package=com.castelnoleal.asterchat.preview
adb install -r generated-app/app/build/outputs/apk/debug/app-debug.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb logcat -c
adb shell am start -W -n "$package/.MainActivity"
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
adb shell dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' || true
adb logcat -d -s AndroidRuntime:E CastelAppFactory:I chromium:E | tail -100 | cut -c1-500 || true
adb shell cat /sdcard/aster-ui.xml | sed 's/></>\n</g' | tail -35 | cut -c1-400 || true
echo 'Aster chat surface did not appear' >&2
exit 1
