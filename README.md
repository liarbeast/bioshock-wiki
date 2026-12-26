# bioshock-wiki

Styling for the [BioShock Wiki](https://bioshock.miraheze.org), which runs on Miraheze with the Citizen skin.

| File | Wiki page |
| --- | --- |
| `css/Citizen.css` | [MediaWiki:Citizen.css](https://bioshock.miraheze.org/wiki/MediaWiki:Citizen.css) |

## Making changes

1. Change the file here, in a pull request. Each push copies it to the bot owner's personal styling page, `User:<name>/citizen.css`, so only they see it.
2. Test it on the wiki while logged in.
3. Merge the pull request into `main`. The CSS is then copied to the public page, and the personal page is emptied.

The copying is done by `.github/workflows/publish-css.yml` and `scripts/publish.py`. It needs two repository secrets, made with a [bot password](https://bioshock.miraheze.org/wiki/Special:BotPasswords): `WIKI_BOT_USER` (such as `Name@github`) and `WIKI_BOT_PASSWORD`. Without them, nothing is copied.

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

Main buttons are yellow pills with dark text, and secondary buttons are outlined pills. The colours are the `--bw-button` lines at the top of `Citizen.css`. The outline is dark in light mode, because yellow is too faint on a light background.
