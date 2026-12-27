# bioshock-wiki

Styling for the [BioShock Wiki](https://bioshock.miraheze.org), which runs on Miraheze with the Citizen skin.

| File | Wiki page |
| --- | --- |
| `css/Citizen.css` | [MediaWiki:Citizen.css](https://bioshock.miraheze.org/wiki/MediaWiki:Citizen.css) |

## Making changes

Try things out in the [design playground](https://liarbeast.github.io/bioshock-wiki/) first. It shows sample wiki pages styled with the `css/Citizen.css` from this repository.

1. Open the playground. Use the controls, or edit the CSS directly. The sample page changes as you go, and nobody else sees it.
2. Choose **Copy CSS**, then **Edit on GitHub**. Replace the whole file with what you copied, and propose the change. If you can't edit this repository, GitHub makes a copy (a fork) for you and opens a pull request from there.
3. To show others your version before it's merged, send them `https://liarbeast.github.io/bioshock-wiki/playground/?from=<your GitHub name>:<branch>`.
4. After the pull request is merged into `main`, someone with interface administrator rights copies the whole file to its wiki page and saves it.

You can also edit `css/Citizen.css` on GitHub directly. The playground shows an edit on `main` about a minute after it's saved, and a branch opened with `?from=` within about five minutes.

The copying is done by hand, because Miraheze's Cloudflare check blocks automatic uploads from GitHub's servers.

This repository is the master copy. Don't edit the CSS on the wiki directly, because the next update will overwrite it.

## The playground on your own computer

Run this in the repository folder, then open <http://localhost:8000/>. Edit `css/Citizen.css` in any code editor, save, and return to the browser tab to see the change.

```
python3 -m http.server
```

The playground needs no build step. The sample pages are the `.html` files in `playground/`, so add elements there if one is missing. `playground/skin.css` is the wiki software's own styling, compiled for Citizen 3.24.0 and MediaWiki 1.47.1. When the wiki moves to a newer version, update the versions in `playground/build/build.sh` and run it.

It's a close copy of the wiki, not the wiki itself: pages made by extensions or scripts, such as the editor, aren't included. The text and pictures are stand-ins.

`playground/` contains code from Citizen, MediaWiki, Codex and PortableInfobox, under the GNU General Public License in `playground/LICENSE`.

## Fonts

Headings use Josefin Sans and body text uses Figtree, both served by Google Fonts. The font files are listed as `@font-face` rules at the end of `Citizen.css`. Don't replace them with an `@import` line: the wiki joins its CSS pages into one stylesheet, and `@import` only works at the very top of it.

## Header image and background

Three layers, all set in the `:root` block at the top of `css/Citizen.css`:

- **Header image:** `File:Site-header.jpg` on the wiki. It fills a strip 200 to 320px high, depending on the window width, and fades out downwards. It is much fainter in light mode so dark text stays readable.
- **Background colour:** `--bw-background-hue`. Lightness and strength for dark mode are set just below it.
- **Pattern:** none yet. The layer is ready: upload the image to the wiki and set `--bw-pattern-image` to its address. Use a seamless tile with black lines on a transparent background. Dark mode inverts it to white.

The file addresses depend on the exact file names. To change an image, upload a new version under the same name.

## File names on the wiki

Files used by the site design start with `Site-`, such as `Site-header.jpg`, `Site-pattern.svg` and `Site-logo.svg`. Add `[[Category:Site design]]` to their file pages. Renaming one breaks its address in the CSS, so update the CSS at the same time.

## Buttons

Main buttons are soft gold with dark text, and secondary buttons are outlined. Their corners are the Citizen skin's own. The colours are the `--bw-button` lines at the top of `Citizen.css`. The outline is dark in light mode, because gold is too faint on a light background.

## Links

Links are the button gold in dark mode and a darker gold in light mode, set by the `--bw-link` lines. Links to pages that don't exist yet stay red.

## Selected text

Selected text is dark on the button gold in both modes.

## Popups

Menus, search, dialogs and notices have the page's background colour and small curved-in ("scooped") corners, sized by `--bw-scoop`, or `--bw-scoop-small` for lists under a field and help bubbles. Browsers that don't support the CSS property `corner-shape` get the same corners from a mask.

## Infoboxes

Infoboxes use the skin's "surface 2" colour in both modes, with a thin border and the same scooped corners as popups. The rule is needed because the PortableInfobox extension otherwise uses a fixed near-black in dark mode.
