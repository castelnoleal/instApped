#!/usr/bin/env bash
# Writes a build's status file, which the build service reads.
#   scripts/ios/status.sh <running|success|failed> <message> <progress> [ipa file name]
set -euo pipefail
path="repos/${GITHUB_REPOSITORY}/contents/build-inputs/${BUILD_ID}/status.json"
sha=$(gh api "$path?ref=build-${BUILD_ID}" --jq .sha)
body=$(jq -n --arg id "$BUILD_ID" --arg s "$1" --arg m "$2" --argjson p "$3" --arg ipa "${4:-}" --argjson run "$GITHUB_RUN_ID" \
  --arg url "https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}" \
  '{buildId:$id,platform:"ios",status:$s,message:$m,progress:$p,runId:$run,runUrl:$url,updatedAt:(now|todateiso8601)}
   + (if $s == "failed" then {error:(if $m == "" then "The iPhone build failed." else $m end)} else {} end)
   + (if $ipa != "" then {ipa:$ipa,buildIpaUrl:("https://api.instapped.com/download/" + $id + "/ipa")} else {} end)' | base64 | tr -d '\n')
gh api --method PUT "$path" -f message="Build $BUILD_ID: $1" -f content="$body" -f sha="$sha" -f branch="build-${BUILD_ID}" >/dev/null
