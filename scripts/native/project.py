#!/usr/bin/env python3
"""App-project helper for build-native.yml (React Native, Expo, Flutter, Capacitor, Android Studio).

  project.py unpack  <source.zip> <dest>        unzip safely, keep only the project folder
  project.py detect  <dest>                      print fw=<framework> (and android=<0|1>)
  project.py expo    <dest> <manifest.json>      write name/package/version into app.json
  project.py identity <android-dir> <manifest.json> [icon]
                                                 set application ID, version, app name and icon
  project.py keystore <android-dir>              add the standard debug.keystore if the project expects one
  project.py outputs <dest> <fw> <out-dir>       copy the release APK and AAB to out-dir

Nothing here runs the project's code; the workflow does that in a job with no secrets.
"""
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

SKIP = re.compile(r"(^|/)(node_modules|\.git|\.gradle|\.dart_tool|Pods|__MACOSX)/|(^|/)\.DS_Store$")
MARKERS = ("package.json", "pubspec.yaml", "settings.gradle", "settings.gradle.kts")


def fail(msg):
    print(f"::error::{msg}")
    Path(os.environ.get("RUNNER_TEMP", "/tmp"), "native-failure.txt").write_text(msg, encoding="utf-8")
    sys.exit(1)


def unpack(src, dest):
    dest = Path(dest)
    dest.mkdir(parents=True, exist_ok=True)
    try:
        z = zipfile.ZipFile(src)
    except zipfile.BadZipFile:
        fail("The upload isn't a valid ZIP file. Zip your project folder again and upload it.")
    names = [i.filename.replace("\\", "/") for i in z.infolist() if not i.is_dir()]
    names = [n for n in names if not SKIP.search(n)]
    markers = sorted((n for n in names if n.rsplit("/", 1)[-1] in MARKERS), key=lambda n: n.count("/"))
    if not markers:
        fail("No React Native, Expo, Flutter, Capacitor or Android Studio project found in the ZIP. "
             "Zip the folder that holds package.json, pubspec.yaml or settings.gradle.")
    root = markers[0].rsplit("/", 1)[0] + "/" if "/" in markers[0] else ""
    total = 0
    for info in z.infolist():
        name = info.filename.replace("\\", "/")
        if info.is_dir() or SKIP.search(name) or not name.startswith(root):
            continue
        rel = name[len(root):]
        parts = Path(rel).parts
        if not rel or rel.startswith("/") or ".." in parts or ":" in rel:
            fail(f"The ZIP has an unsafe path: {name}")
        if stat.S_ISLNK(info.external_attr >> 16):
            continue  # never follow links out of the project
        total += info.file_size
        if total > 1_500_000_000:
            fail("The project unpacks to more than 1.5 GB. Leave out build folders and large media.")
        out = dest / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        with z.open(info) as r, open(out, "wb") as w:
            shutil.copyfileobj(r, w)
        if (info.external_attr >> 16) & 0o111 or out.name == "gradlew":
            out.chmod(0o755)
    print(f"Unpacked project from '{root or '/'}' ({total // 1024} KB)")


JAVA = ["17"]  # Java version the project needs (Capacitor 7+ needs 21)


def detect(dest):
    d = Path(dest)
    android = (d / "android").is_dir()
    if (d / "pubspec.yaml").exists():
        return "flutter", android
    if (d / "package.json").exists():
        try:
            pkg = json.loads((d / "package.json").read_text(encoding="utf-8"))
        except Exception:
            fail("package.json isn't valid JSON.")
        deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
        if "@capacitor/core" in deps or any((d / f"capacitor.config.{e}").exists() for e in ("json", "ts", "js")):
            ver = re.search(r"\d+", str(deps.get("@capacitor/android") or deps.get("@capacitor/core") or "7"))
            JAVA[0] = "21" if not ver or int(ver.group()) >= 7 else "17"
            return "capacitor", android
        if "expo" in deps:
            return "expo", android
        if "react-native" in deps:
            if not android:
                fail("This React Native project has no android folder. Add it back, or use Expo, which instApped can set up for you.")
            return "react-native", True
        fail("package.json doesn't use React Native, Expo or Capacitor. For a plain website, choose HTML or ZIP instead of App project.")
    if ((d / "settings.gradle").exists() or (d / "settings.gradle.kts").exists()) and (d / "app").is_dir():
        return "android", True
    fail("No React Native, Expo, Flutter, Capacitor or Android Studio project found in the ZIP.")


def load_manifest(path):
    m = json.loads(Path(path).read_text(encoding="utf-8"))
    pkg = m["packageName"]
    if not re.fullmatch(r"[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+", pkg):
        fail("Invalid package ID.")
    if not re.fullmatch(r"\d+(\.\d+){0,2}", str(m["versionName"])):
        fail("Invalid version name.")
    return m


def expo(dest, manifest):
    m = load_manifest(manifest)
    app_json = Path(dest) / "app.json"
    if not app_json.exists():
        if any((Path(dest) / f"app.config.{e}").exists() for e in ("js", "ts")):
            print("app.config.js/ts found: make sure it sets android.package; instApped sets the package ID after prebuild.")
            return
        app_json.write_text("{}", encoding="utf-8")
    data = json.loads(app_json.read_text(encoding="utf-8") or "{}")
    cfg = data.setdefault("expo", data if "name" in data and "expo" not in data else {})
    cfg["name"] = m["appName"]
    cfg.setdefault("slug", re.sub(r"[^a-z0-9-]+", "-", m["appName"].lower()).strip("-") or "app")
    cfg["version"] = m["versionName"]
    android = cfg.setdefault("android", {})
    android["package"] = m["packageName"]
    android["versionCode"] = int(m["versionCode"])
    app_json.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"app.json: {m['appName']} · {m['packageName']} · {m['versionName']} ({m['versionCode']})")


def app_gradle(android):
    for name in ("build.gradle.kts", "build.gradle"):
        p = Path(android) / "app" / name
        if p.exists():
            return p
    fail("No app/build.gradle in the Android project.")


def identity(android, manifest, icon=None):
    m = load_manifest(manifest)
    g = app_gradle(android)
    kts = g.suffix == ".kts"
    text = g.read_text(encoding="utf-8")
    q = lambda v: f'"{v}"'
    eq = " = " if kts else " "
    def setprop(text, key, value):
        pat = re.compile(rf"(^[ \t]*){key}\b[ \t]*=?[ \t]*[^\n]+", re.M)
        if pat.search(text):
            return pat.sub(lambda mm: f"{mm.group(1)}{key}{eq}{value}", text, count=1)
        dc = re.search(r"defaultConfig\s*\{", text)
        if not dc:
            fail(f"No defaultConfig block in {g.name}.")
        return text[:dc.end()] + f"\n        {key}{eq}{value}" + text[dc.end():]
    text = setprop(text, "applicationId", q(m["packageName"]))
    text = setprop(text, "versionCode", str(int(m["versionCode"])))
    text = setprop(text, "versionName", q(m["versionName"]))
    g.write_text(text, encoding="utf-8")

    am = Path(android) / "app" / "src" / "main" / "AndroidManifest.xml"
    if not am.exists():
        fail("No app/src/main/AndroidManifest.xml in the Android project.")
    xml = am.read_text(encoding="utf-8")
    app_tag = re.search(r"<application\b[^>]*>", xml, re.S)
    if not app_tag:
        fail("AndroidManifest.xml has no <application> tag.")
    tag = app_tag.group(0)
    def attr(tag, name, value):
        if re.search(rf'android:{name}\s*=\s*"[^"]*"', tag):
            return re.sub(rf'android:{name}\s*=\s*"[^"]*"', f'android:{name}="{value}"', tag, count=1)
        return tag.replace("<application", f'<application android:{name}="{value}"', 1)
    tag = attr(tag, "label", escape(m["appName"], {'"': "&quot;"}))
    if icon and Path(icon).exists() and Path(icon).stat().st_size > 0:
        magick = shutil.which("magick") or shutil.which("convert")
        if not magick:
            fail("ImageMagick is missing on the build machine, so the icon couldn't be made.")
        res = Path(android) / "app" / "src" / "main" / "res"
        sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
        for dens, px in sizes.items():
            d = res / f"mipmap-{dens}"
            d.mkdir(parents=True, exist_ok=True)
            for old in d.glob("ic_launcher*"):
                old.unlink()
            for name in ("ic_launcher.png", "ic_launcher_round.png"):
                subprocess.run([magick, str(icon), "-resize", f"{px}x{px}^", "-gravity", "center", "-extent", f"{px}x{px}", "-background", "none", str(d / name)], check=True)
        for anydpi in res.glob("mipmap-anydpi*"):
            for old in anydpi.glob("ic_launcher*.xml"):
                old.unlink()
        tag = attr(tag, "icon", "@mipmap/ic_launcher")
        tag = attr(tag, "roundIcon", "@mipmap/ic_launcher_round")
        print("Launcher icon replaced")
    xml = xml.replace(app_tag.group(0), tag, 1)
    am.write_text(xml, encoding="utf-8")
    print(f"Identity: {m['appName']} · {m['packageName']} · {m['versionName']} ({m['versionCode']})")


def keystore(android):
    app = Path(android) / "app"
    g = app_gradle(android).read_text(encoding="utf-8")
    ks = app / "debug.keystore"
    if "debug.keystore" in g and not ks.exists():
        subprocess.run(["keytool", "-genkeypair", "-v", "-keystore", str(ks), "-storepass", "android", "-alias", "androiddebugkey",
                        "-keypass", "android", "-keyalg", "RSA", "-keysize", "2048", "-validity", "10000", "-dname", "CN=Android Debug,O=Android,C=US"],
                       check=True, stdout=subprocess.DEVNULL)
        print("Added the standard debug.keystore the project expects")


def outputs(dest, fw, out):
    d, out = Path(dest), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    base = d / "build" / "app" / "outputs" if fw == "flutter" else (d if fw == "android" else d / "android") / "app" / "build" / "outputs"
    apks = sorted(base.rglob("*release*.apk"), key=lambda p: ("universal" not in p.name, len(p.name)))
    aabs = sorted(base.rglob("*release*.aab"), key=lambda p: len(p.name))
    if not apks or not aabs:
        fail("The build finished but no release APK and AAB were found.")
    shutil.copy(apks[0], out / "app-release.apk")
    shutil.copy(aabs[0], out / "app-release.aab")
    print(f"APK: {apks[0].relative_to(d)}\nAAB: {aabs[0].relative_to(d)}")


if __name__ == "__main__":
    cmd, *args = sys.argv[1:]
    if cmd == "unpack":
        unpack(*args)
    elif cmd == "detect":
        fw, android = detect(args[0])
        print(f"fw={fw}\nandroid={1 if android else 0}\njava={JAVA[0]}")
    elif cmd == "expo":
        expo(*args)
    elif cmd == "identity":
        identity(*args)
    elif cmd == "keystore":
        keystore(*args)
    elif cmd == "outputs":
        outputs(*args)
    else:
        fail(f"Unknown command {cmd}")
