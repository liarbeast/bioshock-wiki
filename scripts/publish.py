"""Copy css/Citizen.css to the wiki.

Usage: python scripts/publish.py test|live

test: saves it to the bot owner's personal page, User:<name>/citizen.css,
      which only that person sees.
live: saves it to MediaWiki:Citizen.css, which every visitor sees, and then
      empties the personal page so an old test copy doesn't hide the live one.

Reads WIKI_BOT_USER (such as "Name@github") and WIKI_BOT_PASSWORD from the
environment. Both come from Special:BotPasswords on the wiki.
"""

import http.cookiejar
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

API = "https://bioshock.miraheze.org/w/api.php"
LIVE_PAGE = "MediaWiki:Citizen.css"
CSS_FILE = pathlib.Path(__file__).parent.parent / "css" / "Citizen.css"

opener = urllib.request.build_opener(
    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
)
opener.addheaders = [("User-Agent", "wiki-css-publisher/1.0")]


def call(**params):
    """Send one API request and return the answer, or stop on an error."""
    params.update(format="json", formatversion="2")
    data = urllib.parse.urlencode(params).encode()
    try:
        with opener.open(API, data, timeout=60) as response:
            answer = json.load(response)
    except urllib.error.HTTPError as error:
        body = error.read().decode(errors="replace")[:600]
        sys.exit(f"The wiki answered HTTP {error.code} ({error.headers.get('server')}):\n{body}")
    if "error" in answer:
        sys.exit(f"The wiki refused: {answer['error']['info']}")
    return answer


def token(kind):
    return call(action="query", meta="tokens", type=kind)["query"]["tokens"][f"{kind}token"]


def save(title, text, summary, csrf):
    result = call(
        action="edit",
        title=title,
        text=text,
        summary=summary,
        token=csrf,
        bot="1",
    )["edit"]
    if result["result"] != "Success":
        sys.exit(f"Saving {title} failed: {result}")
    print(f"{title}: {'already up to date' if result.get('nochange') else 'saved'}")


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ("test", "live"):
        sys.exit(__doc__)
    target = sys.argv[1]

    site = call(action="query", meta="siteinfo")["query"]["general"]
    print(f"Connected to {site['sitename']} ({site['generator']})")

    user = os.environ.get("WIKI_BOT_USER", "").strip()
    password = os.environ.get("WIKI_BOT_PASSWORD", "").strip()
    if not user or not password:
        print("::warning::Nothing copied: WIKI_BOT_USER and WIKI_BOT_PASSWORD are not set yet.")
        return

    login = call(action="login", lgname=user, lgpassword=password, lgtoken=token("login"))["login"]
    if login["result"] != "Success":
        sys.exit(f"Login failed: {login.get('reason', login['result'])}")

    csrf = token("csrf")
    personal_page = f"User:{user.split('@')[0]}/citizen.css"
    css = CSS_FILE.read_text(encoding="utf-8")
    summary = f"Copied from GitHub, commit {os.environ.get('GITHUB_SHA', 'local')[:7]}"

    if target == "test":
        save(personal_page, css, summary, csrf)
    else:
        save(LIVE_PAGE, css, summary, csrf)
        save(personal_page, "/* Empty: the latest styling is live for everyone. */", summary, csrf)


if __name__ == "__main__":
    main()
