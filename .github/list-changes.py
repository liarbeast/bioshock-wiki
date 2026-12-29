"""Writes changes.json: what changed in each file for the wiki, newest change first.

The update button turns it into the comments in the wiki's page histories. "before"
is the fingerprint of the file as it was before that change, so the button can tell
which changes a page on the wiki doesn't have yet."""
import hashlib
import json
import re
import subprocess
import unicodedata
from pathlib import Path


def git(*arguments):
    return subprocess.run(["git", *arguments], check=True, capture_output=True).stdout.decode()


def fingerprint(text):
    # The same as clean() and fingerprint() in js/update-button.js
    text = unicodedata.normalize("NFC", re.sub(r"\r\n?", "\n", text)).rstrip()
    return hashlib.sha256(text.encode()).hexdigest()[:16]


changes = {file: [] for file in json.loads(Path("wiki-files.json").read_text())}

# One step per pull request, or per commit made on main itself
for line in git("log", "--first-parent", "--format=%H %P", "HEAD").splitlines():
    commit, *parents = line.split()
    if not parents:
        continue
    before = parents[0]
    title = git("log", "-1", "--format=%b", commit).strip().split("\n")[0]
    touched = git("diff", "--no-renames", "--name-status", "-z", before, commit).split("\0")
    for status, file in zip(touched[::2], touched[1::2]):
        if file not in changes or status == "D":
            continue
        commits = git("log", "--no-merges", "--reverse", "--format=%s", f"{before}..{commit}", "--", file).splitlines()
        # Several commits are steps towards one result, which the pull request's title names
        text = title if len(parents) > 1 and title and len(commits) != 1 else "; ".join(commits)
        changes[file].append({
            "text": re.sub(r" \(#\d+\)$", "", text),
            "before": None if status == "A" else fingerprint(git("show", f"{before}:{file}")),
        })

missing = [file for file, list_ in changes.items() if not list_ or not all(change["text"] for change in list_)]
if missing:
    raise SystemExit("No description of the changes in: " + ", ".join(missing))
Path("changes.json").write_text(json.dumps(changes, ensure_ascii=False, indent="\t") + "\n")
