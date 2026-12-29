# bioshock-wiki

Styling for the [BioShock Wiki](https://bioshock.miraheze.org), which runs on Miraheze with the Citizen skin.

| Folder | What is in it |
| --- | --- |
| `css/`, `js/` | The styling and scripts for every page |
| `templates/` | Templates. `Name.wikitext` is Template:Name and `Name doc.wikitext` is its help page, Template:Name/doc |
| `home/`, `modules/` | The homepage and the Community Portal |
| `articles/` | Articles that were rewritten once. The wiki has the current versions |
| `pages/` | Sample pages, to see a change before it is live |
| `docs/` | The guides below |

`wiki-files.json` lists which file belongs to which wiki page.

- **[Styling guide](docs/styling.md):** the shared colours and building blocks, and how to change or add one.
- **[Code from Fandom](docs/fandom-code.md):** the searches that replace code from extensions this wiki doesn't use. Run them again after another import.

## Making changes

1. Edit `css/Citizen.css` in a code editor and save.
2. Open a page from the `pages` folder in a browser to see the result. Reload it after each change.
3. Commit the file and push it to `main`, or open a pull request.
4. Once it is on `main`, wait about a minute. Then choose **Update from GitHub** in your user menu on the wiki, check the list and press **Update**.

The pages are `home.html` (the homepage), `article.html`, `elements.html` (every element) and `menus.html` (menus and popups). The small round button in the bottom right corner switches between dark and light mode.

Miraheze's Cloudflare check blocks automatic uploads from GitHub's servers, so the wiki fetches the files itself, when you press the button.

## The update button

`js/update-button.js` adds **Update from GitHub** to your user menu. It compares the files on `main` with the wiki, lists the pages that differ, and saves the ticked ones under your account. Nothing changes until you press **Update**, and old versions stay in each page's history. Styling and scripts need interface administrator rights.

- **Setting it up:** paste the whole file into your own `Special:MyPage/common.js` on the wiki and save. If that page already holds other lines, such as the one that loads jswikibot, keep them above the button's code. When `js/update-button.js` itself changes, replace only the button's code, from `/* "Update from GitHub" button` to the end.
- **Comments in the page history:** each page's comment says what changed, and you can edit it in the window before you press **Update**. The comments are the titles of the commits and pull requests since the version on the wiki, so write those titles for readers of the wiki: what changed on the page, without mentioning GitHub. If one pull request changed a file in several commits, its title is used. `.github/list-changes.py` collects them.
- **Adding a page:** put the file in the repository and add a line with the file and its wiki page to `wiki-files.json`. The two temporary templates and `articles/` are used once. Take their lines out once they are on the wiki, or the button will offer to undo later edits to those articles.
- **Public repository:** the wiki only lets scripts read GitHub through jsDelivr, which serves public repositories. jsDelivr keeps old copies of `main` for hours, so `.github/workflows/number-version.yml` gives every change to `main` its own tag (`wiki-1`, `wiki-2` and so on), and the button reads the newest one. Don't delete these tags.

This repository is the master copy. Don't edit the CSS on the wiki directly, because the next update will overwrite it.

## The sample pages

The pages use the wiki software's own styling (`pages/skin.css`, from Citizen 3.24.0 and MediaWiki 1.47.1) with `css/Citizen.css` on top. They need no server, only an internet connection for the fonts and the header image. The text and pictures are stand-ins. `pages/sample.css` arranges the samples and `pages/switch.js` is the dark mode button. Neither is part of the wiki.

`pages/` contains code from Citizen, MediaWiki, Codex and PortableInfobox, under the GNU General Public License in `pages/LICENSE`.
