#!/usr/bin/env bash
# Opens the app on an iPhone simulator and checks that it keeps running.
#   scripts/ios/smoke.sh <App.app> [screenshot.png]
set -euo pipefail
app=$1; shot=${2:-}
id=$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")
udid=$(xcrun simctl list devices available -j | jq -r '[.devices | to_entries[] | select(.key | test("iOS")) | .value[] | select(.name | test("^iPhone"))] | last | .udid // empty')
test -n "$udid" || { echo "No iPhone simulator is available."; exit 1; }
xcrun simctl boot "$udid" 2>/dev/null || true
xcrun simctl bootstatus "$udid" >/dev/null
xcrun simctl install "$udid" "$app"
pid=$(xcrun simctl launch "$udid" "$id" | awk '{print $NF}')
sleep 12
kill -0 "$pid" 2>/dev/null || { echo "The app closed right after it opened."; exit 1; }
if [ -n "$shot" ]; then xcrun simctl io "$udid" screenshot "$shot"; fi
xcrun simctl shutdown "$udid" || true
echo "The app opened and kept running."
