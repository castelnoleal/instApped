#!/usr/bin/env bash
# Builds an app project (React Native, Expo, Flutter, Capacitor, Android Studio) into a release
# APK + AAB. Runs the project's own code (npm install, Gradle), so build-native.yml runs it in a
# job with no secrets and no write token. Signing happens later, in a separate job.
#
#   scripts/native/build.sh <project-dir> <manifest.json> <icon-or-empty> <out-dir>
set -euo pipefail
DIR=$(cd "$1" && pwd); MANIFEST=$(realpath "$2"); ICON=${3:+$(realpath "$3")}; OUT=$(mkdir -p "$4" && cd "$4" && pwd)
HERE=$(cd "$(dirname "$0")" && pwd)
PY="python3 -I $HERE/project.py"
STAGE_FILE="${RUNNER_TEMP:-/tmp}/native-stage.txt"
stage() { echo "$1" > "$STAGE_FILE"; echo "::group::$1"; }
eval "$($PY detect "$DIR")"   # sets fw and android
echo "Framework: $fw (android folder: $android)"
PKG=$(jq -r .packageName "$MANIFEST"); VNAME=$(jq -r .versionName "$MANIFEST"); VCODE=$(jq -r .versionCode "$MANIFEST")
export CI=1 EXPO_NO_TELEMETRY=1 NEXT_TELEMETRY_DISABLED=1

install_js() {
  stage "Installing packages"
  cd "$DIR"
  if [ -f yarn.lock ]; then corepack enable >/dev/null 2>&1 || true; yarn install --frozen-lockfile 2>/dev/null || yarn install
  elif [ -f pnpm-lock.yaml ]; then corepack enable >/dev/null 2>&1 || npm i -g pnpm; pnpm install --frozen-lockfile || pnpm install
  elif [ -f bun.lockb ] || [ -f bun.lock ]; then npm i -g bun; bun install
  elif [ -f package-lock.json ]; then npm ci --include=dev || npm install --include=dev
  else npm install --include=dev; fi
  echo "::endgroup::"
}

gradle_build() {
  local android=$1
  stage "Setting the app name, package ID and icon"
  $PY identity "$android" "$MANIFEST" "$ICON"
  $PY keystore "$android"
  stage "Compiling with Gradle"
  cd "$android"
  if [ -f gradlew ]; then chmod +x gradlew; G=./gradlew; else G=gradle; fi
  local log="${RUNNER_TEMP:-/tmp}/gradle-attempt.log"
  local args=(assembleRelease bundleRelease --no-daemon --stacktrace -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g")
  if ! $G "${args[@]}" 2>&1 | tee "$log"; then
    # Package servers (Maven Central, Google) sometimes refuse or drop downloads: wait and try once more.
    if grep -qE "status code (429|5[0-9][0-9])|Could not GET|Connection reset|Read timed out|Connect timed out" "$log"; then
      echo "A package server was busy. Trying again in 90 seconds…"; sleep 90
      $G "${args[@]}"
    else
      return 1
    fi
  fi
  echo "::endgroup::"
}

case "$fw" in
  react-native)
    install_js
    gradle_build "$DIR/android" ;;
  expo)
    install_js
    if [ "$android" != 1 ]; then
      stage "Creating the Android project (Expo prebuild)"
      $PY expo "$DIR" "$MANIFEST"
      cd "$DIR" && npx --yes expo prebuild --platform android --no-install
      echo "::endgroup::"
    fi
    gradle_build "$DIR/android" ;;
  capacitor)
    install_js
    cd "$DIR"
    if jq -e '.scripts.build' package.json >/dev/null; then stage "Building the web app"; npm run build; echo "::endgroup::"; fi
    stage "Adding Android (Capacitor)"
    [ -d android ] || npx --yes cap add android
    npx --yes cap sync android
    echo "::endgroup::"
    gradle_build "$DIR/android" ;;
  flutter)
    stage "Installing Flutter packages"
    cd "$DIR"
    if [ "$android" != 1 ]; then flutter create --platforms=android --org "${PKG%.*}" --project-name "$(grep -E '^name:' pubspec.yaml | awk '{print $2}')" . ; fi
    flutter pub get
    echo "::endgroup::"
    stage "Setting the app name, package ID and icon"
    $PY identity "$DIR/android" "$MANIFEST" "$ICON"
    stage "Compiling with Flutter"
    flutter build apk --release --build-name "$VNAME" --build-number "$VCODE"
    flutter build appbundle --release --build-name "$VNAME" --build-number "$VCODE"
    echo "::endgroup::" ;;
  android)
    gradle_build "$DIR" ;;
esac
stage "Collecting the APK and AAB"
$PY outputs "$DIR" "$fw" "$OUT"
echo "$fw" > "$OUT/framework.txt"
echo "::endgroup::"
