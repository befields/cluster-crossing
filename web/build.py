#!/usr/bin/env python3
"""Packs the browser game into ONE self-contained file: app/index.html.

Bundles web/src (plus the vendored three.js) with esbuild and inlines the code and
the Red Hat fonts (SIL Open Font License) into web/template.html.
Usage: python3 web/build.py [path/to/esbuild]
"""
import base64
import os
import shutil
import subprocess
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parent
APP = WEB.parent
FONTS = [
    ("RH Display", 700, "RedHatDisplay-Bold.otf"),
    ("RH Display", 900, "RedHatDisplay-Black.otf"),
    ("RH Text", 500, "RedHatText-Medium.otf"),
    ("RH Mono", 700, "RedHatMono-Bold.otf"),
]


def find_esbuild():
    if len(sys.argv) > 1:
        return sys.argv[1]
    for cand in [os.environ.get("ESBUILD"), shutil.which("esbuild"),
                 str(WEB / "node_modules/.bin/esbuild")]:
        if cand and Path(cand).exists():
            return cand
    sys.exit("esbuild not found; pass its path as the first argument")


def main():
    out_js = WEB / "dist" / "game.js"
    out_js.parent.mkdir(exist_ok=True)
    subprocess.run([find_esbuild(), str(WEB / "src/main.js"), "--bundle", "--minify", "--format=iife",
                    "--target=es2020", "--alias:three=" + str(WEB / "vendor/three/build/three.module.js"),
                    "--outfile=" + str(out_js), "--legal-comments=none", "--log-level=warning"], check=True)
    css = []
    for family, weight, file in FONTS:
        data = base64.b64encode((WEB / "fonts" / file).read_bytes()).decode()
        css.append("@font-face{font-family:'%s';font-weight:%d;src:url(data:font/otf;base64,%s) format('opentype');}" % (family, weight, data))
    html = (WEB / "template.html").read_text()
    js = out_js.read_text().replace("</script", "<\\/script")
    html = html.replace("/*FONTS*/", "\n".join(css)).replace("/*GAME*/", js)
    (APP / "index.html").write_text(html)
    print("wrote", APP / "index.html", round(len(html) / 1024), "KB")


if __name__ == "__main__":
    main()
