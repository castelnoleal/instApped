import io
import json
import os
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GENERATOR = ROOT / "scripts" / "generate-app.py"


def run_case(name, package_name, source_type, source_bytes=b"", source_file_name="", build=False):
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        output = tmp / "generated"
        source_url = "https://example.com/" if source_type.startswith("HTTPS") else ""
        manifest.write_text(json.dumps({
            "appName": name,
            "packageName": package_name,
            "versionName": "2.3.4",
            "versionCode": 23,
            "sourceType": source_type,
            "sourceUrl": source_url,
            "sourceFileName": source_file_name,
            "orientation": "portrait",
            "backNavigation": True,
        }), encoding="utf-8")
        env = os.environ.copy()
        env["BUILD_MANIFEST"] = str(manifest)
        env["BUILD_OUTPUT"] = str(output)
        env["SOURCE_FILE"] = ""
        env["ICON_FILE"] = ""
        if source_bytes:
            source_path = tmp / (source_file_name or "source.bin")
            source_path.write_bytes(source_bytes)
            env["SOURCE_FILE"] = str(source_path)
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)

        assert (output / "settings.gradle").exists()
        assert (output / "app" / "build.gradle").exists()
        assert (output / "app" / "src" / "main" / "AndroidManifest.xml").exists()
        java = next((output / "app" / "src" / "main" / "java").rglob("MainActivity.java"))
        text = java.read_text(encoding="utf-8")
        assert f"package {package_name};" in text
        assert f"applicationId '{package_name}'" in (output / "app" / "build.gradle").read_text(encoding="utf-8")
        assert "com.castel.generatedapp" not in text
        assert 'Log.i("CastelAppFactory", "PAGE_LOADED:" + url);' in text
        assert "BACK_NAVIGATION" in text
        assert "PLAY_BILLING = false;" in text
        assert not list((output / "app" / "src").rglob("PlayBilling.java")), "Play Billing must only be compiled in when asked for"
        assert not (output / "optional").exists()
        assert "billingclient" not in (output / "app" / "build.gradle").read_text(encoding="utf-8")
        assert "MEDIA_PLAYER = false;" in text
        assert not list((output / "app" / "src").rglob("MediaBridge.java")), "Music support must only be compiled in when used"
        assert "READ_MEDIA_AUDIO" not in (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        assert "LOCAL_FILES = false;" in text
        assert not list((output / "app" / "src").rglob("LocalFiles.java")), "Library folders must only be compiled in when used"

        if source_type.startswith("HTTPS"):
            assert 'webView.loadUrl(first != null ? first : "https://example.com/")' in text
            assert 'START_URL = "https://example.com/";' in text
            assert not (output / "app" / "src" / "main" / "assets" / "index.html").exists()
        else:
            index = output / "app" / "src" / "main" / "assets" / "index.html"
            assert index.exists()
            assert "Smoke" in index.read_text(encoding="utf-8")
            if source_file_name.lower().endswith(".zip"):
                assert (output / "app" / "src" / "main" / "assets" / "app.js").exists()

        if build:
            subprocess.run(
                ["gradle", "-p", str(output), "lintDebug", "assembleDebug", "bundleRelease", "--no-daemon", "--stacktrace"],
                cwd=ROOT,
                check=True,
            )
            apk = output / "app" / "build" / "outputs" / "apk" / "debug" / "app-debug.apk"
            aab = output / "app" / "build" / "outputs" / "bundle" / "release" / "app-release.aab"
            assert apk.is_file() and apk.stat().st_size > 0
            assert aab.is_file() and aab.stat().st_size > 0
            with zipfile.ZipFile(apk) as z:
                assert z.testzip() is None
                assert "classes.dex" in z.namelist()
            with zipfile.ZipFile(aab) as z:
                assert z.testzip() is None


run_case("Smoke Local", "com.castel.smokelocal", "Uploaded HTML", b"<!doctype html><html><body><h1>Smoke local</h1></body></html>", "smoke.html", build=True)

zip_buffer = io.BytesIO()
with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("site/index.html", "<!doctype html><html><body><h1>Smoke ZIP</h1></body></html>")
    z.writestr("site/app.js", "document.body.dataset.smoke='zip';")
run_case("Smoke ZIP", "com.castel.smokezip", "Uploaded HTML/ZIP", zip_buffer.getvalue(), "smoke.zip", build=True)
run_case("Smoke Website", "com.castel.smokeweb", "HTTPS website", build=True)
print("Generator tests passed: HTML generation + APK/AAB build, nested ZIP extraction, and HTTPS website mode.")


def option_case():
    """Every factory switch must change the generated app (regression guard)."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        output = tmp / "generated"
        manifest.write_text(json.dumps({
            "appName": "Options Check", "packageName": "com.castel.optionscheck",
            "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "http://plain.example.com/",
            "externalLinks": False, "zoom": True, "fullscreen": True, "backNavigation": False,
            "pullToRefresh": True, "keepAwake": True, "allowCamera": True, "allowLocation": True,
            "themeColor": "#FFFFFF", "splashBackground": "#123456", "splashMode": "art", "splashMinMs": 1200,
            "internalHosts": ["accounts.example.com", "not a host"], "userAgentSuffix": "Check/1",
            "updateAlerts": True, "playUpdates": False, "updateFeedUrl": "https://example.com/app/update.json",
            "updateCheckHours": 500, "pageNotifications": True, "brandBadge": True,
            "appLinks": False, "ratePrompt": True,
            "contactButton": {"type": "whatsapp", "value": "+63 917 123 4567", "label": "Chat with us"},
        }), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        text = next((output / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
        for expected in (
            "ALLOW_EXTERNAL_LINKS = false;", "ENABLE_ZOOM = true;", "FULLSCREEN = true;", "BACK_NAVIGATION = false;",
            "PULL_TO_REFRESH = true;", "KEEP_AWAKE = true;", "ALLOW_CAMERA = true;", "ALLOW_LOCATION = true;",
            "THEME_COLOR = 0xFFFFFFFF;", "SPLASH_COLOR = 0xFF123456;", "SPLASH_MIN_MS = 1200;",
            # No splash file supplied, so the app must fall back to the icon splash.
            'SPLASH_MODE = "icon";',
            'INTERNAL_HOSTS = {"accounts.example.com"};', 'USER_AGENT_SUFFIX = "Check/1";',
            'START_URL = "http://plain.example.com/";',
            "UPDATE_ALERTS = true;", "PLAY_UPDATES = false;", 'UPDATE_FEED_URL = "https://example.com/app/update.json";',
            "UPDATE_CHECK_HOURS = 168;", "PAGE_NOTIFICATIONS = true;", "SPLASH_BADGE = true;",
            "APP_LINKS = false;", "RATE_PROMPT = true;", 'CONTACT_TYPE = "whatsapp";',
            'CONTACT_VALUE = "+63 917 123 4567";', 'CONTACT_LABEL = "Chat with us";',
        ):
            assert expected in text, f"generated MainActivity is missing: {expected}"
        manifest_xml = (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        assert "android.permission.CAMERA" in manifest_xml
        assert "android.permission.ACCESS_FINE_LOCATION" in manifest_xml
        assert 'android:usesCleartextTraffic="true"' in manifest_xml
        assert "OPTIONAL_PERMISSIONS" not in manifest_xml
        colors = (output / "app" / "src" / "main" / "res" / "values" / "colors.xml").read_text(encoding="utf-8")
        assert "#123456" in colors and "#FFFFFF" in colors
        assert (output / "app" / "src" / "main" / "res" / "values-v31" / "styles.xml").is_file()
        night = (output / "app" / "src" / "main" / "res" / "values-night" / "styles.xml").read_text(encoding="utf-8")
        assert "Theme.Material.NoActionBar" in night and "Theme.Material.Light" not in night


option_case()
print("Generator option checks passed")


def zoom_case():
    """Zoom off locks every page's viewport at 1x; zoom on leaves pages untouched."""
    page = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>Hi</body></html>'
    other = "<html><head><META NAME=viewport CONTENT='width=device-width,maximum-scale=5'></head><body>2</body></html>"
    bare = "<html><head><title>No viewport</title></head><body>3</body></html>"
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("index.html", page)
        z.writestr("pages/two.html", other)
        z.writestr("pages/three.htm", bare)
    for zoom in (False, True):
        with tempfile.TemporaryDirectory() as td:
            tmp = Path(td)
            manifest = tmp / "manifest.json"
            output = tmp / "generated"
            source = tmp / "site.zip"
            source.write_bytes(buf.getvalue())
            manifest.write_text(json.dumps({
                "appName": "Zoom Check", "packageName": "com.castel.zoomcheck", "versionName": "1.0.0", "versionCode": 1,
                "sourceType": "Uploaded HTML/ZIP", "sourceFileName": "site.zip", "zoom": zoom,
            }), encoding="utf-8")
            env = os.environ.copy()
            env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE=str(source), ICON_FILE="", SPLASH_FILE="")
            subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
            assets = output / "app" / "src" / "main" / "assets" / "www"
            if not assets.is_dir():
                assets = next(p.parent for p in (output / "app" / "src" / "main" / "assets").rglob("index.html"))
            index = (assets / "index.html").read_text(encoding="utf-8")
            two = (assets / "pages" / "two.html").read_text(encoding="utf-8")
            three = (assets / "pages" / "three.htm").read_text(encoding="utf-8")
            main = next((output / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
            if zoom:
                assert "ENABLE_ZOOM = true;" in main
                assert index == page and two == other, "zoom on must not touch pages"
            else:
                assert "ENABLE_ZOOM = false;" in main
                assert 'content="width=device-width,viewport-fit=cover,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no"' in index, index
                assert "maximum-scale=5" not in two and "user-scalable=no" in two, two
                assert three == bare, "pages without a viewport tag keep their layout"


zoom_case()
print("Generator zoom checks passed")


def local_domain_case():
    """HTML apps can serve their files under the website address an earlier version used."""
    for source, expected in ((("Uploaded HTML/ZIP", "index.html"), "create.instapped.com"), (("HTTPS website", ""), "appassets.androidplatform.net")):
        with tempfile.TemporaryDirectory() as td:
            tmp = Path(td)
            manifest, output, src = tmp / "manifest.json", tmp / "generated", tmp / "index.html"
            src.write_text("<!doctype html><title>x</title>", encoding="utf-8")
            m = {"appName": "Domain Check", "packageName": "com.castel.domaincheck", "versionName": "1.0.0", "versionCode": 1,
                 "sourceType": source[0], "sourceFileName": source[1], "localDomain": "create.instapped.com"}
            if source[0] == "HTTPS website":
                m["sourceUrl"] = "https://create.instapped.com/"
            manifest.write_text(json.dumps(m), encoding="utf-8")
            env = os.environ.copy()
            env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE=str(src) if source[1] else "", ICON_FILE="", SPLASH_FILE="")
            subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
            main = next((output / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
            assert f'LOCAL_HOST = "{expected}";' in main, (source, expected)
            assert ".setDomain(LOCAL_HOST)" in main
            if source[0] != "HTTPS website":
                assert 'START_URL = "https://create.instapped.com/";' in main


local_domain_case()
print("Generator local address checks passed")


def billing_case():
    """The playBilling option compiles Google Play Billing into the app (Play edition of the factory)."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        output = tmp / "generated"
        manifest.write_text(json.dumps({
            "appName": "instApped", "packageName": "com.castel.billingcheck", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://create.instapped.com/",
            "userAgentSuffix": "instApped-Play/billing", "playBilling": True,
        }), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        java_root = output / "app" / "src" / "main" / "java"
        main = next(java_root.rglob("MainActivity.java")).read_text(encoding="utf-8")
        billing = next(java_root.rglob("PlayBilling.java")).read_text(encoding="utf-8")
        assert "PLAY_BILLING = true;" in main and 'USER_AGENT_SUFFIX = "instApped-Play/billing";' in main
        assert "package com.castel.billingcheck;" in billing
        assert "implementation 'com.android.billingclient:billing:8.0.0'" in (output / "app" / "build.gradle").read_text(encoding="utf-8")
        assert not (output / "optional").exists()
        if os.environ.get("BILLING_BUILD", "1") != "0":
            subprocess.run(["gradle", "-p", str(output), "lintDebug", "assembleDebug", "--no-daemon", "--stacktrace"], cwd=ROOT, check=True)
            apk = output / "app" / "build" / "outputs" / "apk" / "debug" / "app-debug.apk"
            with zipfile.ZipFile(apk) as z:
                assert any(n.startswith("classes") for n in z.namelist())
            merged = [m.read_text(encoding="utf-8") for m in (output / "app" / "build" / "intermediates").rglob("AndroidManifest.xml") if "merged_manifest" in str(m)]
            assert merged and any("com.android.vending.BILLING" in m for m in merged), "BILLING permission missing from the merged manifest"


billing_case()
print("Generator option and Play Billing checks passed.")


def media_case():
    """A page that uses window.CastelMedia gets music support (scan, media notification, background playback)."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        output = tmp / "generated"
        source = tmp / "player.html"
        source.write_text("<!doctype html><html><body><h1>Smoke player</h1><script>if (window.CastelMedia) CastelMedia.scan('x');</script></body></html>", encoding="utf-8")
        manifest.write_text(json.dumps({
            "appName": "Media Check", "packageName": "com.castel.mediacheck", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "Uploaded HTML", "sourceFileName": "player.html",
        }), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE=str(source), ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        java_root = output / "app" / "src" / "main" / "java"
        main = next(java_root.rglob("MainActivity.java")).read_text(encoding="utf-8")
        assert "MEDIA_PLAYER = true;" in main
        for name in ("MediaBridge.java", "MediaPlaybackService.java", "NativeAudio.java"):
            assert "package com.castel.mediacheck;" in next(java_root.rglob(name)).read_text(encoding="utf-8")
        assert (output / "app" / "src" / "main" / "res" / "drawable" / "castel_media_note.xml").is_file()
        assert "androidx.media:media:" in (output / "app" / "build.gradle").read_text(encoding="utf-8")
        manifest_xml = (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        for expected in ("READ_MEDIA_AUDIO", "FOREGROUND_SERVICE_MEDIA_PLAYBACK", 'android:maxSdkVersion="32"', ".MediaPlaybackService", 'foregroundServiceType="mediaPlayback"'):
            assert expected in manifest_xml, f"manifest is missing {expected}"
        assert not (output / "optional").exists()
        # mediaPlayer:false wins over auto-detection.
        manifest.write_text(json.dumps({
            "appName": "Media Off", "packageName": "com.castel.mediaoff", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "Uploaded HTML", "sourceFileName": "player.html", "mediaPlayer": False,
        }), encoding="utf-8")
        off = tmp / "off"
        env["BUILD_OUTPUT"] = str(off)
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        assert "MEDIA_PLAYER = false;" in next((off / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
        # Website apps get it from the factory's Music player switch.
        manifest.write_text(json.dumps({
            "appName": "Web Music", "packageName": "com.castel.webmusic", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://music.example.com/", "mediaPlayer": True,
        }), encoding="utf-8")
        web = tmp / "web"
        env.update(BUILD_OUTPUT=str(web), SOURCE_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        assert "MEDIA_PLAYER = true;" in next((web / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
        assert list((web / "app" / "src").rglob("MediaPlaybackService.java"))
        assert "FOREGROUND_SERVICE_MEDIA_PLAYBACK" in (web / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        # Website apps without the switch stay as they were.
        manifest.write_text(json.dumps({
            "appName": "Web Plain", "packageName": "com.castel.webplain", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://music.example.com/",
        }), encoding="utf-8")
        plain = tmp / "plain"
        env.update(BUILD_OUTPUT=str(plain))
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        assert "MEDIA_PLAYER = false;" in next((plain / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
        if os.environ.get("MEDIA_BUILD", "1") != "0":
            subprocess.run(["gradle", "-p", str(output), "lintDebug", "assembleDebug", "--no-daemon", "--stacktrace"], cwd=ROOT, check=True)
            apk = output / "app" / "build" / "outputs" / "apk" / "debug" / "app-debug.apk"
            with zipfile.ZipFile(apk) as z:
                assert any(n.startswith("classes") for n in z.namelist())


media_case()
print("Music support checks passed.")


def files_case():
    """A page (or a ZIP) that uses window.CastelFiles gets library folders; nothing else changes and no permission is added."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        source = tmp / "site.zip"
        with zipfile.ZipFile(source, "w") as z:
            z.writestr("index.html", "<!doctype html><html><body><h1>Library</h1><script src=\"app.js\"></script></body></html>")
            z.writestr("app.js", "if (window.CastelFiles) CastelFiles.ensure('Lib/pics');")
        manifest.write_text(json.dumps({
            "appName": "Files Check", "packageName": "com.castel.filescheck", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "Uploaded ZIP", "sourceFileName": "site.zip",
        }), encoding="utf-8")
        output = tmp / "generated"
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE=str(source), ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        java_root = output / "app" / "src" / "main" / "java"
        assert "LOCAL_FILES = true;" in next(java_root.rglob("MainActivity.java")).read_text(encoding="utf-8")
        assert "package com.castel.filescheck;" in next(java_root.rglob("LocalFiles.java")).read_text(encoding="utf-8")
        manifest_xml = (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        assert "MANAGE_EXTERNAL_STORAGE" not in manifest_xml and "READ_MEDIA_AUDIO" not in manifest_xml
        assert not (output / "optional").exists()
        # localFiles:false wins over auto-detection.
        manifest.write_text(json.dumps({
            "appName": "Files Off", "packageName": "com.castel.filesoff", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "Uploaded ZIP", "sourceFileName": "site.zip", "localFiles": False,
        }), encoding="utf-8")
        off = tmp / "off"
        env["BUILD_OUTPUT"] = str(off)
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        assert "LOCAL_FILES = false;" in next((off / "app" / "src" / "main" / "java").rglob("MainActivity.java")).read_text(encoding="utf-8")
        assert not list((off / "app" / "src").rglob("LocalFiles.java"))


files_case()
print("Library folder checks passed.")


def trust_case():
    """deviceTrust compiles the one-per-phone trial bridge (Android ID hash + Play Integrity) into the Play app."""
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        output = tmp / "generated"
        manifest = tmp / "manifest.json"
        manifest.write_text(json.dumps({
            "appName": "instApped", "packageName": "com.castel.trustcheck", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://create.instapped.com/",
            "userAgentSuffix": "instApped-Play/lite", "deviceTrust": True, "orientation": "fullUser", "brandBadge": True,
        }), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        java_root = output / "app" / "src" / "main" / "java"
        main = next(java_root.rglob("MainActivity.java")).read_text(encoding="utf-8")
        trust = next(java_root.rglob("DeviceTrust.java")).read_text(encoding="utf-8")
        assert "DEVICE_TRUST = true;" in main
        assert "WATERMARK = true;" in main, "free-plan watermark is on"
        assert "package com.castel.trustcheck;" in trust
        assert "com.google.android.play:integrity:" in (output / "app" / "build.gradle").read_text(encoding="utf-8")
        assert 'android:screenOrientation="fullUser"' in (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
        assert not (output / "optional").exists()
        if os.environ.get("TRUST_BUILD", "1") != "0":
            subprocess.run(["gradle", "-p", str(output), "lintDebug", "assembleDebug", "--no-daemon", "--stacktrace"], cwd=ROOT, check=True)
            apk = output / "app" / "build" / "outputs" / "apk" / "debug" / "app-debug.apk"
            with zipfile.ZipFile(apk) as z:
                assert any(n.startswith("classes") for n in z.namelist())

    # Off by default: no bridge, no dependency.
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        output = tmp / "generated"
        manifest = tmp / "manifest.json"
        manifest.write_text(json.dumps({"appName": "Plain", "packageName": "com.castel.plaintrust", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://example.com/"}), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
        subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
        assert not list((output / "app" / "src").rglob("DeviceTrust.java"))
        assert "WATERMARK = false;" in next((output / "app" / "src").rglob("MainActivity.java")).read_text(encoding="utf-8")
        assert "integrity" not in (output / "app" / "build.gradle").read_text(encoding="utf-8")


trust_case()
print("Device trust checks passed.")


def deep_link_case():
    """The instApped app's hand-off link (instapped://open?handoff=CODE) is added only when asked for."""
    for scheme, expect in (("instapped", True), ("", False)):
        with tempfile.TemporaryDirectory() as td:
            tmp = Path(td)
            output = tmp / "generated"
            manifest = tmp / "manifest.json"
            cfg = {"appName": "Hand-off", "packageName": "com.castel.handoff", "versionName": "1.0.0", "versionCode": 1,
                   "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://example.com/"}
            if scheme:
                cfg["deepLinkScheme"] = scheme
            manifest.write_text(json.dumps(cfg), encoding="utf-8")
            env = os.environ.copy()
            env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(output), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
            subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env, check=True)
            xml = (output / "app" / "src" / "main" / "AndroidManifest.xml").read_text(encoding="utf-8")
            main = next((output / "app" / "src").rglob("MainActivity.java")).read_text(encoding="utf-8")
            assert ('android:scheme="instapped" android:host="open"' in xml) == expect
            assert ('android:launchMode="singleTask"' in xml) == expect
            assert ('DEEP_LINK_SCHEME = "instapped";' in main) == expect
            assert expect or 'DEEP_LINK_SCHEME = "";' in main
    # Schemes that would take over web links or other apps are refused.
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        manifest = tmp / "manifest.json"
        manifest.write_text(json.dumps({"appName": "Bad", "packageName": "com.castel.bad", "versionName": "1.0.0", "versionCode": 1,
            "sourceType": "HTTPS website", "sourceMode": "website", "sourceUrl": "https://example.com/", "deepLinkScheme": "https"}), encoding="utf-8")
        env = os.environ.copy()
        env.update(BUILD_MANIFEST=str(manifest), BUILD_OUTPUT=str(tmp / "g"), SOURCE_FILE="", ICON_FILE="", SPLASH_FILE="")
        assert subprocess.run(["python3", str(GENERATOR)], cwd=ROOT, env=env).returncode != 0


deep_link_case()
print("Deep link checks passed.")
