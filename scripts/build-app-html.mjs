#!/usr/bin/env node
// Builds the downloadable HTML edition of instApped: one self-contained file you
// can upload to instApped itself (Source → HTML or ZIP) to build the instApped
// Android app from it, instead of pointing the app at create.instapped.com.
//
//   node scripts/build-app-html.mjs [play-billing|play-lite] [out.html]
//
// The file is the factory (factory/index.html) with a small marker that makes it
// start as the Google Play edition and shows its build date in Settings. It talks
// to the same build service (api.instapped.com), which accepts requests from
// the app's own pages. Because the file is inside the app, a new version of
// instApped means a new app release: use Console → News → App update notice to
// tell people on older versions to update.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { execSync } from "node:child_process";

const edition = ["play-billing", "play-lite"].includes(process.argv[2]) ? process.argv[2] : "play-billing";
const out = resolve(process.argv[3] || `dist/instapped-app-${edition}.html`);
const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
let html = await readFile(resolve(root, "factory/index.html"), "utf8");
let commit = "";
try { commit = execSync("git rev-parse --short HEAD", { cwd: root }).toString().trim(); } catch {}
const d = new Date();
const version = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
// localDomain: the app serves this file as https://create.instapped.com/, the
// address earlier versions of the instApped app loaded, so an update keeps every
// person's projects, promo codes and settings (same storage). instApped fills
// it in by itself when this file is uploaded.
// deepLink: the app opens instapped://open?handoff=CODE, so "Publish with the instApped
// app" in the Create an App builder lands in the app, ready to build (owner builds only).
const marker = `<script>window.INSTAPPED_BUNDLE=${JSON.stringify({ edition, version, commit, localDomain: "create.instapped.com", deepLink: "instapped" })};</script>`;
if (!/<head[^>]*>/i.test(html)) throw new Error("factory/index.html has no <head>");
html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${marker}`);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, html);
console.log(`${out} (${(html.length / 1024).toFixed(0)} KB, ${edition}, ${version}${commit ? ", " + commit : ""})`);
