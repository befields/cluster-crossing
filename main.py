#!/usr/bin/env python3
"""Cluster Crossing launcher.

The game itself is the single file index.html: copy it anywhere (laptop, kiosk, USB
stick) and open it in a browser. No internet needed. This launcher is a convenience:

  python3 main.py                        open the game in the default browser
  python3 main.py --screenshot out.png   draw ~120 frames in a hidden browser, save a PNG
  python3 main.py --self-test out.json   play scripted input in a hidden browser, save results
"""
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAME = HERE / "index.html"
WIDTH, HEIGHT = 1280, 720

BROWSERS = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser"]
OTHER_PATHS = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def find_browser():
    for name in BROWSERS:
        path = shutil.which(name)
        if path:
            return path
    for path in OTHER_PATHS:
        if os.path.exists(path):
            return path
    for exe in sorted((Path.home() / ".cache" / "ms-playwright").glob("chromium-*/chrome-linux*/chrome")):
        return str(exe)
    return None


def run_headless(extra, query, timeout=300):
    browser = find_browser()
    if not browser:
        sys.exit("No Chrome/Chromium/Edge browser found for headless mode.")
    profile = tempfile.mkdtemp(prefix="cluster-crossing-")
    try:
        cmd = [browser, "--headless=new", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
               "--mute-audio", "--hide-scrollbars", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
               "--ignore-gpu-blocklist", "--user-data-dir=" + profile, "--window-size=%d,%d" % (WIDTH, HEIGHT)]
        return subprocess.run(cmd + extra + [GAME.as_uri() + "?" + query], capture_output=True, text=True, timeout=timeout)
    finally:
        shutil.rmtree(profile, ignore_errors=True)


def screenshot(out):
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()
    # ~120 frames at 60 fps = 2 s of game time, plus loading slack
    run_headless(["--virtual-time-budget=4000", "--screenshot=" + str(out)], "shot=1" + os.environ.get("CC_SHOT", ""))
    if not out.exists() or out.stat().st_size == 0:
        sys.exit("Screenshot was not saved.")
    print("saved", out)


def self_test(out):
    out = Path(out).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    proc = run_headless(["--virtual-time-budget=15000", "--dump-dom"], "selftest=1")
    m = re.search(r'<pre id="selftest-result"[^>]*>(.*?)</pre>', proc.stdout, re.S)
    if m and m.group(1).strip():
        data = json.loads(html.unescape(m.group(1)))
    else:
        tail = (proc.stderr or "")[-400:]
        data = {"version": 1, "steps": [
            {"step": "move", "passed": False, "detail": "the self-test did not report"},
            {"step": "act", "passed": False, "detail": "the self-test did not report"},
            {"step": "hud", "passed": False, "detail": tail},
        ]}
    out.write_text(json.dumps(data, indent=2))
    for s in data["steps"]:
        print(("PASS " if s["passed"] else "FAIL ") + s["step"] + ": " + s["detail"])
    return 0 if all(s["passed"] for s in data["steps"]) else 1


def main(argv):
    if "--screenshot" in argv:
        screenshot(argv[argv.index("--screenshot") + 1])
        return 0
    if "--self-test" in argv:
        return self_test(argv[argv.index("--self-test") + 1])
    webbrowser.open(GAME.as_uri())
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
