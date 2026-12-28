"""Checks wiki-files.json, and that no file has its own colours (see docs/styling.md)."""
import json
import re
from pathlib import Path

# Used once, so not in the list for the update button (see docs/fandom-code.md)
ONCE = {"templates/Level maps.wikitext", "templates/HelpCaption.wikitext"}

listed = json.loads(Path("wiki-files.json").read_text())
files = [str(p) for folder in ("templates", "home", "modules") for p in sorted(Path(folder).iterdir())]
problems = [f"{name}: in wiki-files.json, but the file doesn't exist" for name in listed if not Path(name).is_file()]
problems += [f"{name}: not in wiki-files.json" for name in files if name not in listed and name not in ONCE]

pages = list(listed.values())
problems += [f"{page}: more than once in wiki-files.json" for page in sorted({p for p in pages if pages.count(p) > 1})]

# A colour code after a colon or an equals sign, so that links to #sections are fine
colour = re.compile(r"[:=]\s*[\"']?#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(", re.I)
for name in files:
    for number, line in enumerate(Path(name).read_text().splitlines(), 1):
        if colour.search(line):
            problems.append(f"{name}, line {number}: use a shared colour from css/Citizen.css instead of a colour code")

print("\n".join(problems) or f"{len(listed)} files are fine.")
raise SystemExit(bool(problems))
