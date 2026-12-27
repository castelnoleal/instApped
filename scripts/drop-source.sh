#!/usr/bin/env bash
# Takes a large uploaded source off its build branch once the build machine has it, so the
# repository doesn't keep a copy of every upload. The manifest, icon and status stay.
#   scripts/drop-source.sh <build-id> <manifest.json>      needs GH_TOKEN, GITHUB_REPOSITORY
set -euo pipefail
id=$1; manifest=$2; repo="repos/${GITHUB_REPOSITORY}/git"
[[ "$id" =~ ^[0-9a-fA-F-]{36}$ ]] || { echo "Invalid build ID"; exit 1; }
[ "$(jq -r '.sourceUploaded // false' "$manifest")" = true ] || exit 0
head=$(gh api "$repo/ref/heads/build-$id" --jq .object.sha)
main=$(gh api "$repo/ref/heads/main" --jq .object.sha)
tree=$(jq --arg base "$head" --arg id "$id" \
  '{base_tree:$base, tree:[range(.sourceChunkCount) | tostring | {path:("build-inputs/" + $id + "/source-" + ("0000"[(length):] + .) + ".bin"), mode:"100644", type:"blob", sha:null}]}' "$manifest" \
  | gh api "$repo/trees" --input - --jq .sha)
# The new commit starts from main, so the old commits that held the source are left behind.
commit=$(jq -n --arg t "$tree" --arg p "$main" --arg m "Build $id: source received" '{message:$m, tree:$t, parents:[$p]}' | gh api "$repo/commits" --input - --jq .sha)
gh api --method PATCH "$repo/refs/heads/build-$id" -f sha="$commit" -F force=true >/dev/null
echo "Uploaded source removed from the build branch"
