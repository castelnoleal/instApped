#!/usr/bin/env bash
# Runs inside the Android emulator job of builder-test.yml: a builder-made app must open,
# show its first page, switch pages from the tabs and keep working offline.
set -u
fail() { echo "::error title=Builder app::$1"; exit 1; }
APK=generated-app/app/build/outputs/apk/debug/app-debug.apk
PKG=com.castel.buildertest
OUT=builder-emulator; mkdir -p "$OUT"
timeout 180 adb wait-for-device || fail "device did not come online"
for attempt in 1 2 3 4 5 6; do
  [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break; sleep 5
done
adb install -r "$APK" || { sleep 20; adb install -r "$APK"; } || fail "adb install failed"
dump() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb exec-out cat /sdcard/ui.xml > "$OUT/$1.xml" 2>/dev/null; adb exec-out screencap -p > "$OUT/$1.png" 2>/dev/null || true; }
has() { grep -F "$2" "$OUT/$1.xml" >/dev/null; }
wait_for() { for i in $(seq 1 12); do dump "$1"; has "$1" "$2" && return 0; sleep 3; done; return 1; }
tap_text() {
  local b; b=$(grep -o "text=\"$2\"[^>]*bounds=\"\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]\"" "$OUT/$1.xml" | head -n1 | sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/')
  [ -z "$b" ] && b=$(grep -o "content-desc=\"$2\"[^>]*bounds=\"\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]\"" "$OUT/$1.xml" | head -n1 | sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/')
  [ -z "$b" ] && return 1
  set -- $b; adb shell input tap $(( ($1 + $3) / 2 )) $(( ($2 + $4) / 2 ))
}
adb logcat -c
adb shell am start -n "$PKG/.MainActivity"
wait_for 1-home "Fresh every morning" || fail "the first page did not show (see the builder-emulator artifact)"
echo "::notice title=Builder app::first page shows"
tap_text 1-home "Menu" || fail "the Menu tab was not found"
wait_for 2-menu "Espresso" || fail "tapping the Menu tab did not open the menu page"
echo "::notice title=Builder app::tabs switch pages"
adb shell am force-stop "$PKG"
adb shell cmd connectivity airplane-mode enable || true
sleep 2
adb shell am start -n "$PKG/.MainActivity"
wait_for 3-offline "Fresh every morning" || fail "the app did not open offline"
echo "::notice title=Builder app::works offline"
# Hand-off link: instapped://open?handoff=CODE opens the start page with the code, cold and while running.
adb shell cmd connectivity airplane-mode disable || true
CODE=AbCdEfGhIjKlMnOpQrStUvWxYz012345
adb shell am force-stop "$PKG"; adb logcat -c
adb shell am start -a android.intent.action.VIEW -d "instapped://open?handoff=$CODE" "$PKG"
sleep 8
adb logcat -d -s CastelAppFactory > "$OUT/deeplink-cold.txt" 2>/dev/null || true
grep -F "handoff=$CODE" "$OUT/deeplink-cold.txt" >/dev/null || fail "the hand-off link did not open the start page with its code"
echo "::notice title=Builder app::hand-off link opens the app (cold start)"
adb logcat -c
adb shell am start -a android.intent.action.VIEW -d "instapped://open?handoff=${CODE}x" "$PKG"
sleep 3
adb logcat -d -s CastelAppFactory > "$OUT/deeplink-bad.txt" 2>/dev/null || true
grep -F "handoff=${CODE}x" "$OUT/deeplink-bad.txt" >/dev/null && fail "a malformed hand-off code was passed to the page"
adb logcat -c
adb shell am start -a android.intent.action.VIEW -d "instapped://open?handoff=ZZZZ${CODE:4}" "$PKG"
sleep 5
adb logcat -d -s CastelAppFactory > "$OUT/deeplink-warm.txt" 2>/dev/null || true
grep -F "DEEP_LINK_OPEN" "$OUT/deeplink-warm.txt" >/dev/null || fail "the hand-off link did not reach the running app"
echo "::notice title=Builder app::hand-off link reaches the running app"
adb logcat -d -b crash > "$OUT/crash-buffer.txt" 2>/dev/null || true
grep -A8 "Process: $PKG" "$OUT/crash-buffer.txt" > "$OUT/crashes.txt" || true
if [ -s "$OUT/crashes.txt" ]; then while IFS= read -r l; do echo "::error title=App crash::$l"; done < "$OUT/crashes.txt"; fail "the app crashed"; fi
echo "Builder app acceptance passed."
