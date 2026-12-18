#!/usr/bin/env python3
"""Baut den Planer aus den Einzelteilen.

  python3 build.py        -> index.html für das Claude-Artefakt
  python3 build.py app    -> docs/ mit der eigenen App (Firebase, Gemini, Google Kalender), so wie GitHub Pages sie ausliefert
"""
import hashlib, json, pathlib, shutil, subprocess, sys

root = pathlib.Path(__file__).parent
src = root / "src"
APP = len(sys.argv) > 1 and sys.argv[1] == "app"
shell = (src / "shell.html").read_text(encoding="utf-8")
css = (src / "style.css").read_text(encoding="utf-8")
parts = sorted(src.glob("*.js"))
js = "\n".join(p.read_text(encoding="utf-8") for p in parts)
flags = f"const APP = {'true' if APP else 'false'}; const KI = '{'Gemini' if APP else 'Claude'}';\n"
js = "(function () {\n" + flags + js + "\n})();"
assert "</script" not in js.lower(), "Skript darf kein </script enthalten"
out = shell.replace("/*__CSS__*/", css).replace("/*__JS__*/", js)

if not APP:
    (root / "index.html").write_text(out, encoding="utf-8")
    print("index.html:", len(out.encode("utf-8")), "Bytes,", out.count("\n"), "Zeilen")
    sys.exit(0)

# ---------- eigene App ----------
app = root / "app"; dist = root / "docs"
if dist.exists():
    keep = dist / "firebase-config.json"
    cfg = keep.read_bytes() if keep.exists() else None
    shutil.rmtree(dist)
else:
    cfg = None
dist.mkdir()
subprocess.run([str(app / "node_modules/.bin/esbuild"), str(app / "shim.js"), "--bundle", "--minify", "--format=iife",
                "--target=es2020,safari15", "--legal-comments=none", f"--outfile={dist / 'shim.js'}"], check=True, cwd=app)
headx = ('<link rel="manifest" href="manifest.webmanifest">\n'
         '<link rel="apple-touch-icon" href="icon-180.png">\n'
         '<link rel="icon" href="icon-192.png">\n'
         '<meta name="apple-mobile-web-app-capable" content="yes">\n'
         '<meta name="mobile-web-app-capable" content="yes">\n'
         '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
         '<meta name="apple-mobile-web-app-title" content="Zuhause">\n'
         '<script src="shim.js"></script>\n')
assert "</head>" in out
out = out.replace("</head>", headx + "</head>", 1)
(dist / "index.html").write_text(out, encoding="utf-8")
for f in (app / "static").iterdir():
    if f.is_file():
        shutil.copy(f, dist / f.name)
    elif f.is_dir():   # z. B. vendor/ mit dem Barcode-Leser – wird erst bei Bedarf geladen, nicht vorab gecacht
        shutil.copytree(f, dist / f.name)
if cfg is not None:
    (dist / "firebase-config.json").write_bytes(cfg)
# Service Worker mit Fingerabdruck aller Dateien, damit Änderungen als neue Version erkannt werden
files = sorted(p.name for p in dist.iterdir() if p.is_file() and p.name not in ("sw.js", "firebase-config.json"))
h = hashlib.sha256()
for n in files:
    h.update(n.encode()); h.update((dist / n).read_bytes())
ver = h.hexdigest()[:12]
sw = (app / "sw.template.js").read_text(encoding="utf-8").replace("__VERSION__", ver).replace("__FILES__", json.dumps(["./"] + files))
(dist / "sw.js").write_text(sw, encoding="utf-8")
print("docs/:", ", ".join(files), "| Version", ver)
