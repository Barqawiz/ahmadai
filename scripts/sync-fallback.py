#!/usr/bin/env python3
"""Syncs ./content/**/*.md and *.json into ./js/content-fallback.js for offline file:// preview.
On GitHub Pages or any HTTP server, js/app.js fetches ./content/ files directly at runtime.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT_DIR = os.path.join(ROOT, "content")
OUT_FILE = os.path.join(ROOT, "js", "content-fallback.js")

bundle = {}
for dirpath, _, filenames in os.walk(CONTENT_DIR):
    for fname in sorted(filenames):
        if fname.endswith((".md", ".json")):
            full = os.path.join(dirpath, fname)
            rel = "./" + os.path.relpath(full, ROOT).replace(os.sep, "/")
            with open(full, "r", encoding="utf-8") as f:
                bundle[rel] = f.read()

with open(OUT_FILE, "w", encoding="utf-8") as out:
    out.write("// Auto-generated from ./content/ for local file:// preview fallback.\n")
    out.write("// On GitHub Pages (HTTP/HTTPS), ./content/ files are fetched live.\n")
    out.write("window.__CONTENT_FALLBACK__ = ")
    json.dump(bundle, out, ensure_ascii=False, indent=2)
    out.write(";\n")

print(f"Synced {len(bundle)} content files into {OUT_FILE}")
