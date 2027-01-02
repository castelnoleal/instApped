# instApped

> **© 2026 instApped. All rights reserved. Not open source.**
> This repository is public to read, not to reuse. Copying, forking for reuse, running your own copy, or redistributing any part of instApped needs written permission first: **instapped@gmail.com** (subject "instApped permission request"). Apps you build with instApped are yours to publish.
> Full terms: [LICENSE.md](LICENSE.md) · https://instapped.com/license.html

Commercial-grade HTML/website → Android app builder, branded instApped.

## Goals

- Generate Android apps from uploaded HTML/ZIP projects or HTTPS websites.
- Produce reproducible Android projects.
- Build a debug APK for testing.
- Build a release AAB for Google Play distribution.
- Validate package name, version code, target API, manifest, icons, and source layout before building.
- Keep signing credentials outside source control.
- Support a growing catalogue of separately versioned customer apps.

## Current platform baseline

- Target API: 36 (Google Play requirement for new mobile apps and updates beginning August 31, 2026).
- Android Gradle Plugin: 9.4.0.
- Gradle: 9.6.0.
- JDK: 17.
- AndroidX WebKit: 1.17.0.

The exact versions are centralized so the build template can be upgraded deliberately after compatibility testing.

## Repository layout

- `site/` — public website for instapped.com (landing, legal and support pages). Deploy this folder only.
- `factory/` — instApped browser control panel and project-generation logic.
- `android-template/` — clean Android WebView application template.
- `scripts/` — validation utilities.
- `.github/workflows/` — clean-build and release pipelines.
- `cloudflare-worker/` — the build service at api.instapped.com (builds, licenses, promo codes, master edition).
- `presets/` — importable projects for the Google Play editions of instApped.
- `tests/` — unit and browser tests run in CI.

## Share on instApped Community

Projects and the build-ready screen have **Share on Community**. It opens https://instapped.com/community with this device's projects (name, version, website, a small icon and the newest build ID) in the address fragment, so nothing is uploaded from the factory. The person signs in there, picks what to share, and testers who join download the build through Community, which keeps only the build ID and streams the APK from `api.instapped.com/download/<id>/apk`. In the Android app the link opens through `CastelApp.openExternal`.

## App projects (React Native, Expo, Flutter, Capacitor, Android Studio)

Besides HTML/ZIP and websites, Create → **App project** takes a ZIP of a coded app project and builds it natively. The factory reads the ZIP and recognises the framework (a project ZIP uploaded under HTML or ZIP switches by itself); the checks name it and flag missing pieces (a React Native project without `android/`, `node_modules` left in the ZIP).

- The build request has `sourceMode: "native"` and `nativeFramework` (`react-native`, `expo`, `flutter`, `capacitor`, `android`). The build service queues it on `build-<id>` like other builds and dispatches `.github/workflows/build-native.yml` (override with `GITHUB_NATIVE_WORKFLOW`).
- `scripts/native/project.py` unpacks the ZIP safely (no paths outside the project, no links, `node_modules`/`build`/`.gradle` skipped), detects the framework and writes the app name, package ID (`applicationId`), version and launcher icon into the Android project. `scripts/native/build.sh` installs packages (npm, yarn, pnpm or bun by lockfile), runs Expo prebuild when there is no `android/` folder, `cap add/sync android` for Capacitor, `flutter create/build` for Flutter, and `./gradlew assembleRelease bundleRelease` otherwise.
- The project's own code runs only in the `compile` job, which has no secrets and no write token. The `finish` job never runs project code: it checks the package ID inside the APK, signs the AAB (jarsigner) and APK (apksigner) with the Play upload key when signing is on (otherwise the APK gets a one-off test key), opens the app on an Android emulator (it must keep running), publishes `build-<id>` and writes the status. A failure writes the step that failed and Gradle's "What went wrong" into the status `error`.
- Web-app options (zoom, back button, offline storage, update notices) don't apply to app projects; the project's code decides those.

## Music apps (window.CastelMedia)

Apps built from HTML/ZIP that use `window.CastelMedia` get music support automatically. For any app, including website builds, turn on **Music player** under Permissions in the factory (it sends `"mediaPlayer": true`). Other apps never get the extra permissions.

- **Finds music automatically:** `CastelMedia.scan(cb)` asks for the music permission and returns the device's songs (MediaStore) with URLs the page can play, seek and run through Web Audio.
- **Native playback (steadiest):** `CastelMedia.engineLoad/enginePlay/enginePause/engineSeek/engineNext/...` play device songs in Android's own media player instead of the WebView: no stutter when the page is busy, keeps going in the background, gapless change-over to the next song, and boost/bass/EQ through Android's audio effects. Events arrive at `window.CastelMediaEngine(type, data)`.
- **Notification, lock screen and headset controls:** `CastelMedia.update(json)` mirrors what's playing. Controls call `window.CastelMediaEvents(action, value)` (`play`, `pause`, `next`, `prev`, `seek`).
- **Keeps playing in the background** with a media foreground service, and pauses when headphones are unplugged. The WebView handles audio focus for the song itself (pausing for calls), so the service doesn't request it too, because two focus requests make Android pause the song.
- Adds `READ_MEDIA_AUDIO`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK` and a `mediaPlayback` service. On Google Play, declare the media-playback foreground service in the app content form.
- Reference app and emulator test: `test-inputs/media/musync.html`, `.github/workflows/media-player-test.yml`.

The full API is documented at the top of `android-template/optional/media/MediaBridge.java`.

## Library folders (window.CastelFiles)

Apps built from HTML/ZIP that use `window.CastelFiles` get a real folder on the phone, like desktop apps that keep a `pics` folder next to them. It's compiled in automatically (or with `"localFiles": true` in the build manifest; `false` turns it off). No permission is added.

- **Where:** the app's own folder in shared storage (`Android/data/PACKAGE/files`, reachable over USB and by file managers), or any folder the person picks with `CastelFiles.chooseFolder(cb)` (e.g. `Internal storage/KodeX`). Files pasted into the folder with any file manager are used straight away.
- **Use files directly:** `CastelFiles.url(path)` gives `https://appassets.androidplatform.net/castel-files/PATH`, which works in `<img>`, `<audio>`, `fetch` and in pages the app frames.
- **Read and write:** `ensure("A/pics,A/data")`, `list(dir)` (JSON array of file names), `exists`, `readText`, `writeText`, `writeBase64`, `remove`, `usage(dir)`, `info()`.
- **Bulk downloads:** `download(job, json, perSecond)` with `[{"u": url, "p": path}, …]` runs natively in the background (no CORS, no page memory), skips files that already exist so it resumes, and reports to `window.__castelFiles(job, done, total, failed, finished)`. `cancel(job)` stops it.
- **Imports:** `importFolder(dest, cb)` copies a folder the person picks; `importZip(dest, cb)` unpacks a ZIP.

## Signing

Never commit a keystore, private signing key, or signing password. Release signing must be injected through GitHub Actions secrets or another secure secret manager.

## Verification rule

A project is **not** considered build-verified because source generation succeeded. It is build-verified only when a clean CI run successfully produces the expected APK/AAB artifacts and the validation job passes.

## Editions

The same factory (`factory/index.html`) runs as four editions. It picks one at start-up; nothing needs a separate copy.

| Edition | Where | How it's detected | How premium is unlocked |
| --- | --- | --- | --- |
| Web | create.instapped.com | default | Promo code or license key (no online checkout) |
| Master | `https://api.instapped.com/master` | injected by the build service after owner sign-in | none: everything unlocked |
| Play (no purchases) | Google Play app built from `presets/instapped-play-lite.json` | user agent tag `instApped-Play/lite` | none in the app; promo codes and license keys can be entered in Settings |
| Play (Google Play Billing) | Google Play app built from `presets/instapped-play-billing.json` | user agent tag `instApped-Play/billing` | Google Play subscriptions → the same license key |

All editions use the same license keys, so a customer's plan works everywhere.

**Publish only one Play edition.** Two near-identical listings break Google Play's repetitive content policy. Ship the no-purchases edition first, or the Billing edition if you want in-app subscriptions. Both use the package `com.instapped.app` and replace each other as updates.

### Master edition (owner only)

- Open `https://api.instapped.com/master` and sign in with the owner token (`CASTEL_SIGNING_ACCESS_TOKEN`). Sign-in sets a 30-day HttpOnly cookie, so the token never sits in the page.
- The build service serves the factory from the `main` branch (cached for 60 seconds), so master always mirrors the public site. Every feature is unlocked: signed builds, Business tools and test builds, with no ads.
- **Owner tools** (in the menu) show:
  - build service configuration
  - issuing complimentary Pro or Business keys
  - looking up a key's plan, expiry and reference
  - revoking by reference (needs the `LICENSES` KV namespace)
- Master stores projects separately from create.instapped.com because it runs on a different site. To move projects across, export them under Settings → Backup and import them on the other site.
- Sign-in is limited to 8 attempts per 15 minutes per IP. Rotating `LICENSE_SECRET` (or `OWNER_SESSION_SECRET`, if set) signs out every session.

### Building the Play editions

1. In the master edition, go to Settings → Backup → Import and import `presets/instapped-play-lite.json` or `presets/instapped-play-billing.json`.
2. Add the icon, check the listing text, and build a signed AAB.
3. Upload it to Play Console as `com.instapped.app`.

The presets point the app at `https://create.instapped.com/`, set the user agent tag, turn on the free trial bridge (`"trust": true`) and let the app turn to any orientation (`"orient": "any"`, Android's `fullUser`: it follows the phone's rotation lock and includes upside down). On a phone held sideways, the factory moves the tab bar to a side rail so the page keeps its height.

### Free trial and premium codes (Play app)

The Play presets build the app with `"trust": true`, which compiles the `window.CastelTrust` bridge into it (owner builds only; customers' apps never get it). It powers two things in Settings:

- **3-day free trial, once per phone.** The app sends SHA-256 of the phone's Android ID and the package name. Android keeps that ID across uninstalls (it changes only after a factory reset), and the build service stores each phone's trial in the `LICENSES` KV namespace with no expiry. Reinstalling restores a running trial and an ended trial stays ended. The trial is a normal signed Pro license key, and builds are checked on the server, so changing the phone's clock or editing the page can't extend it.
  - `TRIAL_INTEGRITY` decides how strictly the service checks requests. `auto` (default) checks Google Play Integrity when the app sends a verdict. `required` refuses a trial without a passing verdict, so nobody can script trials with made-up IDs. Set `required` once Play Integrity is linked (Play Console → Test and release → App integrity → link the Google Cloud project, enable the Play Integrity API there, and give the `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` service account access to that project). `off` never checks.
  - `TRIAL_DAYS` (default 3), `TRIAL_PLAN` (`pro` or `business`, default `pro`), `TRIAL_IP_DAILY` (new trials per network per day, default 6).
- **Promo codes.** A promo code is a free way to get Pro or Business. People type it into the single "Promo code or license key" box in Settings → Plan and license, or into Plans → Have a promo code. In the master edition, Owner tools → Promo codes (or the Console's Codes tab) creates codes: Pro or Business, for a number of days or for life, an optional redeem-by date, how many people can use each code, up to 100 codes at a time, or one custom code such as `KODEX-VIP`. People redeem them under Settings → Premium code, in the Play app or on create.instapped.com. Each phone can redeem a code once. A code extends an active license of the same plan. Disabling a code stops new redemptions and can also end premium for people who already redeemed it.
- **Keys.** Owner tools → Complimentary license still issues keys directly, now with a Lifetime option for Pro and Business.

Endpoints: `POST /trial/status`, `/trial/nonce`, `/trial/start`, `/license/redeem`; owner-only `GET|POST /admin/codes`, `POST /admin/codes/disable`. Trials and codes need the `LICENSES` KV namespace.

On Google Play, the Data safety form should list **Device or other IDs** (collected, not shared, for fraud prevention and app functionality).

### Master app, banner ad and code editing

- `presets/instapped-master.json` builds the master edition as its own app (`com.instapped.master`, opens `https://api.instapped.com/master`). The owner sign-in lasts 90 days.
- Owner tools → **Top banner ad** edits the banner Free users see on create.instapped.com and in the instApped app (paid plans, passes, trials and the master edition never see it). Closing it hides it only for the owner-set minutes (`returnMinutes`, 1–60, default 3); it is back on every refresh and every new open. The Console has the same control. It is saved on the build service (`config:ad` in `LICENSES`) and served at `GET /ad`; every copy picks it up the next time it opens. **Back to the built-in ad** removes it.
- Owner tools → Promo codes → **Edit** changes a code's plan, length, redeem-by date, people allowed and note, or turns it back on. People who already redeemed keep what they got.
- Licenses, codes and passes are kept in localStorage, IndexedDB and a small cookie, so a full storage (large project icons) or a partial clean-up never loses them.
- Free-plan apps show a small, semi-transparent "made with instApped" mark in the bottom-left corner of every screen (`WATERMARK`, set from `brandBadge`). It never takes touches.

### instApped Console (owner app)

`https://api.instapped.com/console` is a phone-first owner app. Sign in with the owner token (`CASTEL_SIGNING_ACCESS_TOKEN`); the sign-in lasts 90 days. It is served from `console/index.html` on `main` (cached for a minute), so changes go live without rebuilding the app.

- **Codes**: make premium codes for Pro or Business for 1, 3, 7, 14, 30, 90 or 365 days, a custom number of days or lifetime; set how many codes, people per code, a redeem-by date, a custom code and a note. Search, filter, copy, share a ready-made message, edit, disable (optionally taking premium back) and export to CSV.
- **Keys**: give Pro, Business, App Pass or Launch Pass keys, list website, Google Play, complimentary and trial licenses, and revoke.
- **News**: announcements shown inside instApped as a banner or a one-time pop-up, by look (info, update, promo, warning), audience (everyone, free, paid), place (website, Play app), start and end time, and an optional button. Pinned ones stay on top and can't be closed. Saved as `config:announcements` and served at `GET /announcements?edition=&plan=`; every edition checks on open and every 30 minutes.
- **More**: pause new builds for everyone with a message (`config:service`; `/build` answers `503 builds_paused`, the owner can still build), the top banner ad, recent builds and a link to the master edition.
- To use it as an app: in the master edition, Settings → Backup → Import `presets/instapped-console.json` and build it (`com.instapped.console`, a website app that opens the console).

Owner endpoints: `GET /admin/stats`, `GET|POST /admin/announcements`, `POST /admin/announcements/delete`, `GET|POST /admin/service`.

### Update notices, feedback and the help center

- **App update notice** (Console → News): set the newest version code of an app (for instApped itself, `com.instapped.app`). Its update feed, `GET /app-update/<package>`, is what built apps check (Settings → update alerts, with the feed URL `https://api.instapped.com/app-update/<package>`; the instApped presets already use it, checking every 6 hours). Only installs with a lower version code get the in-app notice and a phone notification, once per version; it clears after they update. An optional "must update below" version makes the notice impossible to dismiss for very old versions. Announcements marked "Also send as a phone notification" ride along in the same feed.
- **Feed checks per user**: a page can call `CastelApp.setFeedQuery('lat=10.32&lon=123.89')` to add parameters to every update feed check, including the hourly background one, so the feed can answer for that user. `CastelApp.feedChecksEnabled()` says whether the app has background checks. The text is kept on the phone, limited to 200 characters of plain `name=value` pairs, and removed with `setFeedQuery('')`.
- **Feedback** (Settings → Send feedback or report a problem): `POST /feedback`, at most 6 per hour per network, read in Console → Inbox (mark seen/done, reply by email, delete). Error cards and failed builds have a "Report this" button that fills in what happened.
- **Guided tour**: offered once to people with no projects, and always under Settings → How to use instApped. It lights up the real controls and a small phone plays what each one does. A sample project stands in for theirs while it runs (`touring`), so nothing is saved, uploaded or built. The stops are the `STOPS` list in `factory/index.html`.
- **Help center**: the round Help button (glowing "Guide" for premium users). Free users get tips and answers plus the first two steps of the Google Play guide; premium users get every step, with ticks and a minimized mode to keep it handy while building. Console → News → Help center adds articles (`GET /help`); using a built-in article's ID (like `t-blank` or `g-test`) replaces it.
- **Connection and errors**: an offline notice lists what still works and what needs internet and clears itself when the connection returns; errors explain why and what to do; builds show a percentage, the current phase and advice, then big download buttons or failure steps.
- **Built apps**: a friendlier error screen with Try again, Wi-Fi settings and Open in browser (it stays up until a page really loads, so Android's own "Webpage not available" page never shows); maps, chat and social links open in their own apps; an optional floating contact button (WhatsApp, call, Messenger, email); an optional Google Play rating prompt.
- **Downloadable HTML edition**: `node scripts/build-app-html.mjs [play-billing|play-lite]` writes `dist/instapped-app-<edition>.html`, a single file you can upload to instApped (Source → HTML or ZIP) with the Play preset to build the instApped app from it. The API accepts requests from the app's own pages (`https://appassets.androidplatform.net`). A new version means a new app release, so pair it with an App update notice.

- **Premium that stays**: a promo code's license is kept on the device (local storage, IndexedDB and a cookie), so it survives refreshes. In apps that can identify the phone (presets with `trust`), the server also remembers the phone's promo license (`devlic:`), and `POST /license/restore {device}` brings it back after a reinstall or cleared data (never if revoked or expired).
- **Same data after moving to the HTML edition**: an app built from HTML can serve its files under the website address an earlier version loaded (Source → "Moving from a website app? Keep its data", manifest `localDomain`, website apps never). Storage belongs to the address, so the update keeps people's projects, promo codes and settings. instApped's HTML edition carries `localDomain: create.instapped.com` and fills it in when uploaded. It also carries `deepLink: instapped`, so the app it builds (owner builds) opens `instapped://open?handoff=CODE` links from the Create an App builder; the pre-build checks show "Opens apps sent from the builder".
- **Prices in the Play app**: until Google Play subscriptions exist, the Play edition shows the regular prices (converted to the local currency) instead of empty ones.

Public endpoints: `GET /app-update/<package>`, `GET /help`, `POST /feedback`. `POST /license/restore`. Owner endpoints: `GET|POST /admin/app-updates`, `POST /admin/app-updates/delete`, `GET /admin/feedback`, `POST /admin/feedback/update`, `POST /admin/feedback/delete`, `GET|POST /admin/help`, `POST /admin/help/delete`.

### Google Play Billing setup (Billing edition only)

1. In Play Console → Monetize → Subscriptions, create the subscriptions `instapped_pro` and `instapped_business`. Give each one auto-renewing base plans with the IDs `monthly` and `annual`. Free-trial offers are optional; the app buys the base plan.
2. In Google Cloud, create a service account and download a JSON key. In Play Console → Users and permissions, invite the service account with *View financial data* and *Manage orders and subscriptions* for the app.
3. Set the build service secrets and variables:
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (secret): the whole JSON key.
   - `PLAY_PACKAGES` (optional): allowed package names, comma separated. Default `com.instapped.app`.
   - `PLAY_PRODUCTS` (optional): a JSON map of product ID to plan. Default `{"instapped_pro":"pro","instapped_business":"business"}`.
4. The app buys through Google Play. `POST /license/play` then:
   - checks the purchase token with the Google Play Developer API
   - acknowledges it (Google refunds purchases left unacknowledged for 3 days)
   - returns a license valid until the subscription's expiry plus one day
   The app restores purchases quietly on launch, which picks up renewals, reinstalls and new phones.

Customers can also add **Google Play Billing** to their own apps (a Business feature, under Create → Offline & updates). It exposes `window.CastelBilling` (`products`, `purchase`, `restore`, `acknowledge`). Their own server must verify purchases.

## Android or iPhone (create.instapped.com)

Everyone starts at create.instapped.com and picks Android or iPhone & iPad there; a switch beside the title changes it at any time and keeps the files, name and icon. `?platform=android` and `?platform=ios` preselect it. The choice is stored in the project (`plat`), and each platform keeps its own builds (`buildId` and `iosBuildId`). The Google Play editions build for Android only and don't show the switch. The old pages (`/builder/platform/`, `/builder/ios/`, `/builder/legacy/`) forward here; the two iOS ones first offer any draft still saved in the browser.

- **Home Screen app (PWA)**: made in the browser. A ZIP with the site, `manifest.webmanifest`, icons, an offline service worker (`sw.js`) and the "Add to Home Screen" tip. For a live website it's a kit with the lines to paste. "Older iPhones" leaves out the service worker and points out code that old Safari can't run.
- **IPA**: `POST /build` with `"platform": "ios"` dispatches `.github/workflows/build-ios.yml` (override with `GITHUB_IOS_WORKFLOW`) on a macOS runner. `scripts/ios/build.py` compiles `ios-template/App.swift` (a WKWebView app; uploaded pages are served from `app://localhost/`), `scripts/ios/smoke.sh` opens it on an iPhone simulator, and the IPA goes to the build's release. It is **not signed**: Apple only lets an app install after it's signed with the owner's own Apple account. App projects (React Native, Flutter…) are Android only. macOS runners are free for public repositories; on a private one they use 10 times the minutes.

## Builders

`/builder/` (apps) and `/website-builder/` (websites) share `site/builder/app.js`. They need an instApped Community account: people without one are sent to `/community/?next=…`, which returns them to the page they asked for. Complete apps and websites people can start from are plain HTML files in `site/builder/samples/` and `site/website-builder/samples/`, listed in `site/builder/app-samples.js`. Templates made of blocks are in `templates.js`, each with a design style (`LOOKS` in `runtime.js`). On wide screens the code is docked beside the page, and clicking any part marks its line.

## iOS Appstore Legacy
`site/builder/publish/` publishes HTTPS web app listings using the authenticated Community API (`platform: iOS Legacy`, `is_published: true`). The marketplace loads public results only. Users host the exported HTML and assets separately, and can edit or unpublish listings. Compatibility declarations are developer-reported.
