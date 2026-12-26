// Guards the signed Aster build path. Run with: node --test tests/aster-release.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const release = read(".github/workflows/aster-release.yml");

test("runs only when the owner starts it", () => {
  const triggers = release.slice(release.indexOf("\non:"), release.indexOf("\npermissions:"));
  assert.match(triggers, /workflow_dispatch/);
  assert.doesNotMatch(triggers, /push|pull_request|schedule/);
});

test("pins the Aster build steps to one commit and takes only a full SHA", () => {
  assert.match(release, /aster-android-release\.yml@[0-9a-f]{40}\n/);
  assert.match(release, /\^\[0-9a-f\]\{40\}\$/);
});

test("signing is off unless chosen, and passes only Aster's own secrets", () => {
  assert.match(release, /sign:[\s\S]*?default: false/);
  assert.doesNotMatch(release, /secrets: inherit|CASTEL_/);
  for (const [, name] of release.matchAll(/secrets\.(\w+)/g)) assert.match(name, /^ASTER_/);
});

test("normal builds never see Aster's key", () => {
  for (const file of readdirSync(new URL("../.github/workflows/", import.meta.url))) {
    if (file !== "aster-release.yml") assert.doesNotMatch(read(".github/workflows/" + file), /ASTER_UPLOAD_/, file);
  }
});

test("the chat header reads Aster", () => {
  assert.doesNotMatch(read("factory/assets/aster-chat.html"), /brand\.name\+' Chat'/);
});
