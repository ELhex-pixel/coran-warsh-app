#!/usr/bin/env python3
"""Bump de version unique de l'app Coran (v100+).

Met à jour les trois endroits qui portent la version, en une seule commande,
pour ne plus jamais les désynchroniser à la main :
  - version.json            {"version":"quran-program-vNN"}
  - sw.js                   const CACHE_NAME = 'quran-program-vNN'
  - js/app-core.js          const APP_BUILD='quran-program-vNN'

Usage : python3 scripts/bump-version.py 100
        python3 scripts/bump-version.py v100
"""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
arg = sys.argv[1].strip().lstrip("vV") if len(sys.argv) > 1 else ""
if not arg.isdigit():
    sys.exit("Usage : python3 scripts/bump-version.py <numero>  (ex. 100)")
version = f"quran-program-v{int(arg)}"

targets = [
    ("version.json", r'"version"\s*:\s*"quran-program-v\d+"', f'"version":"{version}"'),
    ("sw.js", r"const CACHE_NAME = 'quran-program-v\d+'", f"const CACHE_NAME = '{version}'"),
    ("js/app-core.js", r"const APP_BUILD='quran-program-v\d+'", f"const APP_BUILD='{version}'"),
]
for name, pattern, replacement in targets:
    path = root / name
    text = path.read_text(encoding="utf-8")
    new, count = re.subn(pattern, replacement, text, count=1)
    if count != 1:
        sys.exit(f"Motif de version introuvable dans {name} — rien n'a été modifié pour ce fichier")
    path.write_text(new, encoding="utf-8")
    print(f"{name} -> {version}")
print("Pensez à ajouter l'entrée correspondante dans CHANGELOG.md et à lancer les tests (npm test).")
