#!/usr/bin/env python3
"""Builds an iOS app from an instApped build manifest. Runs on macOS with Xcode.

  build.py --manifest manifest.json [--source source.bin] [--icon icon.bin] [--splash splash.bin] --out DIR

Writes DIR/<App name>.ipa (for iPhone and iPad, not signed: Apple only lets an app be installed
after it is signed with the owner's own Apple account) and DIR/simulator/App.app for the test run.
"""
import argparse, io, json, plistlib, re, shutil, subprocess, sys, zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[2]
MIN_IOS = "15.0"
MAX_UNPACKED = 400 * 1024 * 1024
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def run(*cmd):
    done = subprocess.run([str(c) for c in cmd], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if done.returncode:
        sys.exit(f"{cmd[0]} {cmd[1] if len(cmd) > 1 else ''} failed:\n{done.stdout[-4000:]}")
    return done.stdout


def unpack(source, www, name):
    """Puts the uploaded HTML or ZIP in www, with index.html at the top."""
    data = Path(source).read_bytes()
    www.mkdir(parents=True)
    if data[:2] != b"PK":
        (www / "index.html").write_bytes(data)
        return
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        files = [i for i in z.infolist() if not i.is_dir() and not re.search(r"(^|/)(__MACOSX/|\.DS_Store$|Thumbs\.db$)", i.filename)]
        if sum(i.file_size for i in files) > MAX_UNPACKED:
            sys.exit("The ZIP is too large once unpacked.")
        pages = sorted((i.filename for i in files if re.search(r"\.html?$", i.filename, re.I)), key=lambda n: (n.count("/"), n.lower() != "index.html" and not n.lower().endswith("/index.html"), n))
        if not pages:
            sys.exit("The ZIP has no HTML page.")
        index = next((p for p in pages if PurePosixPath(p).name.lower() == "index.html"), pages[0])
        base = str(PurePosixPath(index).parent)
        base = "" if base == "." else base + "/"
        for i in files:
            if (i.external_attr >> 16) & 0o170000 == 0o120000 or not i.filename.startswith(base):
                continue
            rel = PurePosixPath(i.filename[len(base):])
            if rel.is_absolute() or ".." in rel.parts or "\\" in i.filename:
                sys.exit("The ZIP has a file path that isn't allowed: " + i.filename[:120])
            dest = www / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(z.read(i))
        first = www / index[len(base):]
        if first.name != "index.html" or first.parent != www:
            shutil.copy(first, www / "index.html")


def bundle_id(package):
    """Apple allows letters, digits, hyphens and dots."""
    return re.sub(r"[^A-Za-z0-9.-]", "-", package)


def info_plist(m, platform):
    orient = {"portrait": ["Portrait"], "landscape": ["LandscapeLeft", "LandscapeRight"]}.get(m.get("orientation"), ["Portrait", "LandscapeLeft", "LandscapeRight"])
    names = ["UIInterfaceOrientation" + o for o in orient]
    pad = names if m.get("orientation") in ("portrait", "landscape") else names + ["UIInterfaceOrientationPortraitUpsideDown"]
    p = {
        "CFBundleName": m["appName"], "CFBundleDisplayName": m["appName"], "CFBundleExecutable": "App",
        "CFBundleIdentifier": bundle_id(m["packageName"]), "CFBundlePackageType": "APPL", "CFBundleInfoDictionaryVersion": "6.0",
        "CFBundleShortVersionString": m["versionName"], "CFBundleVersion": str(m["versionCode"]), "CFBundleDevelopmentRegion": "en",
        "CFBundleSupportedPlatforms": [platform], "MinimumOSVersion": MIN_IOS, "LSRequiresIPhoneOS": True, "UIDeviceFamily": [1, 2],
        "UILaunchScreen": {"UIColorName": "LaunchBackground"}, "UIRequiresFullScreen": pad == names,
        "UISupportedInterfaceOrientations": names, "UISupportedInterfaceOrientations~ipad": pad,
        "ITSAppUsesNonExemptEncryption": False,
        "UIApplicationSceneManifest": {"UIApplicationSupportsMultipleScenes": False, "UISceneConfigurations": {
            "UIWindowSceneSessionRoleApplication": [{"UISceneConfigurationName": "Main", "UISceneDelegateClassName": "SceneDelegate"}]}},
    }
    if m.get("allowCleartext") or str(m.get("sourceUrl") or "").startswith("http://"):
        p["NSAppTransportSecurity"] = {"NSAllowsArbitraryLoadsInWebContent": True}
    name = m["appName"]
    if m.get("allowCamera"):
        p["NSCameraUsageDescription"] = f"{name} uses the camera when you take a photo, scan or start a video call."
    if m.get("allowMicrophone"):
        p["NSMicrophoneUsageDescription"] = f"{name} uses the microphone when you record or make a call."
    if m.get("allowLocation"):
        p["NSLocationWhenInUseUsageDescription"] = f"{name} uses your location to show what's near you."
    return p


def colour(v, d="#080B14"):
    return v if isinstance(v, str) and HEX.match(v) else d


def assets(m, icon, work):
    """An asset catalogue with the app icon and the launch background colour."""
    cat = work / "Assets.xcassets"
    made = {"info": {"author": "xcode", "version": 1}}
    (cat / "AppIcon.appiconset").mkdir(parents=True)
    (cat / "LaunchBackground.colorset").mkdir()
    (cat / "Contents.json").write_text(json.dumps(made))
    src = work / "icon-src"
    if icon and Path(icon).stat().st_size:
        shutil.copy(icon, src)
    else:
        shutil.copy(ROOT / "site/assets/instapped-icon-256.png", src)
    png = cat / "AppIcon.appiconset/icon.png"
    # Apple needs an opaque 1024 px square; going through JPEG drops transparency.
    run("sips", "-s", "format", "png", "-z", "1024", "1024", src, "--out", work / "icon.png")
    run("sips", "-s", "format", "jpeg", "-s", "formatOptions", "100", work / "icon.png", "--out", work / "icon.jpg")
    run("sips", "-s", "format", "png", work / "icon.jpg", "--out", png)
    (cat / "AppIcon.appiconset/Contents.json").write_text(json.dumps({**made, "images": [{"filename": "icon.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"}]}))
    n = colour(m.get("splashBackground"))[1:]
    comp = {k: "0x" + n[i:i + 2].upper() for k, i in (("red", 0), ("green", 2), ("blue", 4))}
    (cat / "LaunchBackground.colorset/Contents.json").write_text(json.dumps({**made, "colors": [{"idiom": "universal", "color": {"color-space": "srgb", "components": {**comp, "alpha": "1.000"}}}]}))
    return cat


def build(m, args, work, simulator):
    sdk = "iphonesimulator" if simulator else "iphoneos"
    app = work / ("simulator" if simulator else "device/Payload") / (re.sub(r"[^A-Za-z0-9]", "", m["appName"]) or "App")
    app = app.with_name(app.name + ".app")
    app.mkdir(parents=True)
    target = f"arm64-apple-ios{MIN_IOS}" + ("-simulator" if simulator else "")
    run("xcrun", "-sdk", sdk, "swiftc", "-O", "-parse-as-library", "-swift-version", "5", "-target", target, ROOT / "ios-template/App.swift", "-o", app / "App")
    plist = info_plist(m, "iPhoneSimulator" if simulator else "iPhoneOS")
    sdk_version = run("xcrun", "-sdk", sdk, "--show-sdk-version").strip()
    plist.update({"DTPlatformName": sdk, "DTPlatformVersion": sdk_version, "DTSDKName": sdk + sdk_version})
    partial = work / f"{sdk}.plist"
    run("xcrun", "actool", work / "Assets.xcassets", "--compile", app, "--platform", sdk, "--minimum-deployment-target", MIN_IOS, "--target-device", "iphone", "--target-device", "ipad", "--app-icon", "AppIcon", "--output-partial-info-plist", partial)
    plist.update(plistlib.loads(partial.read_bytes()))
    (app / "Info.plist").write_bytes(plistlib.dumps(plist, fmt=plistlib.FMT_BINARY))
    (app / "PkgInfo").write_text("APPL????")
    shutil.copy(work / "icon.png", app / "launch-icon.png")
    art = bool(m.get("splashMode") == "art" and args.splash and Path(args.splash).stat().st_size)
    if art:
        run("sips", "-s", "format", "png", "-Z", "2400", args.splash, "--out", app / "splash.png")
    website = m.get("sourceMode") == "website"
    if not website:
        shutil.copytree(work / "www", app / "www")
    config = {
        "startUrl": m["sourceUrl"] if website else None, "hosts": m.get("internalHosts") or [],
        "externalLinks": bool(m.get("externalLinks")), "zoom": bool(m.get("zoom")), "fullscreen": bool(m.get("fullscreen")),
        "back": bool(m.get("backNavigation")), "refresh": bool(m.get("pullToRefresh")), "awake": bool(m.get("keepAwake")), "badge": bool(m.get("brandBadge")),
        "theme": colour(m.get("themeColor")), "splashBackground": colour(m.get("splashBackground")), "splashMs": int(m.get("splashMinMs") or 0),
        "splashArt": art, "splashFit": m.get("splashFit") or "cover", "userAgent": m.get("userAgentSuffix") or "",
        "version": m["versionName"], "code": int(m["versionCode"]),
    }
    (app / "instapped.json").write_text(json.dumps(config))
    return app


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--manifest", required=True); a.add_argument("--source"); a.add_argument("--icon"); a.add_argument("--splash"); a.add_argument("--out", required=True)
    args = a.parse_args()
    m = json.loads(Path(args.manifest).read_text())
    out = Path(args.out).resolve()
    if out.exists():
        sys.exit("The output folder already exists.")
    work = out / "work"
    work.mkdir(parents=True)
    if m.get("sourceMode") != "website":
        if not args.source:
            sys.exit("The HTML or ZIP is missing.")
        unpack(args.source, work / "www", m.get("sourceFileName") or "")
    assets(m, args.icon, work)
    device = build(m, args, work, False)
    shutil.copytree(build(m, args, work, True), out / "simulator/App.app")
    name = re.sub(r"^[ ._-]+|[ ._-]+$", "", re.sub(r"[^A-Za-z0-9._ -]", "_", m["appName"])) or "app"
    ipa = out / f"{name}.ipa"
    with zipfile.ZipFile(ipa, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(device.rglob("*")):
            if f.is_file():
                i = zipfile.ZipInfo.from_file(f, str(PurePosixPath("Payload") / device.name / f.relative_to(device).as_posix()))
                i.compress_type = zipfile.ZIP_DEFLATED
                i.external_attr = (0o100755 if f.name == "App" and f.parent == device else 0o100644) << 16
                z.writestr(i, f.read_bytes())
    shutil.rmtree(work)
    print(ipa)


if __name__ == "__main__":
    main()
