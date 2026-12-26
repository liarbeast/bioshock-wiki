# bioshock-wiki

Styling for the [BioShock Wiki](https://bioshock.miraheze.org), which runs on Miraheze with the Citizen skin.

| File | Wiki page |
| --- | --- |
| `css/Citizen.css` | [MediaWiki:Citizen.css](https://bioshock.miraheze.org/wiki/MediaWiki:Citizen.css) |

## Making changes

1. Change the file here, in a pull request.
2. Test it on your personal styling page, `User:<name>/citizen.css`, which only you see.
3. Merge it into `main`, then copy the whole file to its wiki page and save.

`scripts/publish.py test` or `live` does the copying, using a [bot password](https://bioshock.miraheze.org/wiki/Special:BotPasswords) in `WIKI_BOT_USER` and `WIKI_BOT_PASSWORD`. It can't run on GitHub Actions, because Miraheze's Cloudflare check blocks GitHub's servers. It has not yet been run successfully from anywhere.

This repository is the master copy. Don't edit the CSS on the wiki directly, because the next update will overwrite it.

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

Main buttons are yellow with dark text, and secondary buttons are outlined. Their corners are the Citizen skin's own. The colours are the `--bw-button` lines at the top of `Citizen.css`. The outline is dark in light mode, because yellow is too faint on a light background.

## Links

Links are the button yellow in dark mode and a dark amber in light mode, set by the `--bw-link` lines. Links to pages that don't exist yet stay red.

## Popups

Menus, search, dialogs and notices have the page's background colour and small curved-in ("scooped") corners, sized by `--bw-scoop`, or `--bw-scoop-small` for lists under a field and help bubbles. Browsers that don't support the CSS property `corner-shape` get the same corners from a mask.

## Infoboxes

Infoboxes use the skin's "surface 2" colour in both modes, with a thin border and the same scooped corners as popups. The rule is needed because the PortableInfobox extension otherwise uses a fixed near-black in dark mode.
