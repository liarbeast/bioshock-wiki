# bioshock-wiki

Styling for the [BioShock Wiki](https://bioshock.miraheze.org), which runs on Miraheze with the Citizen skin.

| File | Wiki page |
| --- | --- |
| `css/Citizen.css` | [MediaWiki:Citizen.css](https://bioshock.miraheze.org/wiki/MediaWiki:Citizen.css) |

## Making changes

1. Change the file here, in a pull request.
2. Merge it into `main`.
3. Copy the whole file to its wiki page and save.

This repository is the master copy. Don't edit the CSS on the wiki directly, because the next update will overwrite it.

## Fonts

Headings use Josefin Sans and body text uses Urbanist, both served by Google Fonts. The font files are listed as `@font-face` rules at the end of `Citizen.css`. Don't replace them with an `@import` line: the wiki joins its CSS pages into one stylesheet, and `@import` only works at the very top of it.
