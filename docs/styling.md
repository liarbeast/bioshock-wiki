# Styling guide

How the wiki's look is built, and how to change it. Follow [Making changes](../README.md#making-changes) to put a change live.

## Three layers

1. **Shared settings:** the colours, fonts and sizes in the `:root` block at the top of `css/Citizen.css`. Changing one changes it everywhere.
2. **Building blocks:** classes in `css/Citizen.css`, such as `.bw-card`. They only use the shared settings.
3. **Templates:** one base template makes the HTML for each block. The other templates only fill it in.

So change something in the highest layer that fits. For a new gold, change a setting. For more space inside all cards, change `.bw-card`. For an extra row on Tonics, change `Template:Tonicinfo`.

## Rules

- **No loose colours.** Templates, articles and building blocks use the shared settings, never a colour code. A check on GitHub refuses colour codes in `templates/` and `home/`.
- **No styling in articles.** Use a template, or `class="wikitable"` for a table.
- **Reuse before adding.** Add a block only if none of the ones below fits.
- **Native first.** Use what MediaWiki can do by itself before adding an extension.
- **The repository is the master copy.** The next update overwrites changes made on the wiki to the pages in `wiki-files.json`.

## Shared settings

| Setting | What it is for |
| --- | --- |
| `--color-surface-0` to `--color-surface-4` | Backgrounds: 0 is the page, 1 is boxes, the rest are stronger highlights |
| `--color-emphasized`, `--color-base`, `--color-subtle` | Strong, normal and quiet text |
| `--border-color-base` | Lines and borders |
| `--bw-link`, `--bw-link-hover`, `--bw-link-active` | Links and small accents |
| `--bw-button` and the lines below it | Buttons and selected text |
| `--color-warning`, `--background-color-warning-subtle`, `--border-color-warning` | Warnings |
| `--bw-font-heading`, `--font-family-citizen-base`, `--bw-font-quote` | Fonts |
| `--bw-scoop-large`, `--bw-scoop`, `--bw-scoop-medium`, `--bw-scoop-small` | The size of the scooped corners |
| `--space-xs` to `--space-lg` | Space. These come from the Citizen skin |

The wiki is dark only. The dark colours are in the block below `:root`, and there are two copies of them: change both.

## Building blocks

| Block | Class | Base template | Used by |
| --- | --- | --- | --- |
| Infobox | `.portable-infobox` | `<infobox>` in the template itself | Audio Diary, Audio Diary 2, Voxophone, Kinetoscope, Listen, and the templates in Category:Infobox templates |
| Link box | `.pi-theme-list` | `Overview` | Audio, Characters, Item, Policy |
| Item card | `.bw-card` | `Card`, with `Card row` | Tonicinfo, Plasmidinfo, Gearinfo, Vigorinfo, Ammo, Upgrades, Weapon Upgrades |
| Notice | `.bw-notice` | `Mbox` | Fact Cleanup, Disambig, Under Construction, Copyrightbox, UsedFile and all other notices |
| Warning | `.bw-notice--warning` | `Mbox` with `type=warning` | Spoilers, No license |
| Navigation box | `.navbox` | `Navheading`, with `Navboxrow` | All navigation boxes, including the radio messages |
| Map key | `.bw-key` | None | MapKeyBio1, MapKeyBio2 |
| Panel | `.bw-panel` | None | The homepage, the Community Portal, template help, and the basis of cards and map keys |
| Tile, grid, divider | `.bw-tile`, `.bw-grid`, `.bw-divider` | None | The homepage, and the grid on the Community Portal |
| List of missing images | `.bw-missing-images` | None, `js/Citizen.js` fills it | The Community Portal and `Project:Missing images` |
| Text with its own line breaks | `.bw-lines` | None | Letters, lyrics and credits |
| Sound player | `.bw-audio` | None, `js/Citizen.js` makes it | Every sound file in an article |

`pages/elements.html` shows most of them.

## How to

**Change a colour, font or corner size.** Edit the setting at the top of `css/Citizen.css`.

**Change how a block looks.** Edit its class in `css/Citizen.css`. The comment above each rule says what it is for.

**Change what a block contains.** Edit its base template, for example `templates/Card.wikitext`.

**Add a template that uses a block**

1. Copy the file of a template that is close, such as `templates/Tonicinfo.wikitext`, and its `doc` file.
2. Change the rows or settings in both.
3. Add a line for each file to `wiki-files.json`.

**Add a building block**

1. Write its class in `css/Citizen.css`, starting with `bw-`. Use the shared settings, and say what it is for in a comment above it.
2. For scooped corners, add the class to the list at "Scooped corners" in the same file.
3. If more than one template will use it, make a base template that contains the HTML.
4. Add an example to `pages/elements.html` and a row to the table above.

**Remove a template.** Take its lines out of `wiki-files.json` and delete its files here, then delete the page on the wiki. The button doesn't delete pages.

## Where CSS goes

- **Used on more than one page:** `css/Citizen.css`. It loads everywhere.
- **Used by one page or template only:** its own stylesheet, a `styles.css` subpage in the Template namespace, loaded with `<templatestyles src="Name/styles.css" />` (the TemplateStyles extension). It only loads where it is used. TemplateStyles refuses very new CSS and accepts variables only for colours, so scooped corners and anything else that needs our other variables come from `Citizen.css`.

## Template documentation

Every template has a `/doc` page that explains it. `Template:Documentation` shows that page below the template. The settings are written as TemplateData, a list between `<templatedata>` tags. The wiki turns that list into a table, and the visual editor turns it into a form with a label for each setting. The most used templates that people fill in have this; copy one of them to start another.

## Details per part

### Fonts

Headings use Josefin Sans and body text uses Figtree and quotes use Lora Italic, all served by Google Fonts. The font files are listed as `@font-face` rules at the end of `Citizen.css`. Don't replace them with an `@import` line: the wiki joins its CSS pages into one stylesheet, and `@import` only works at the very top of it.

### Dark only

The wiki has no light theme. `MediaWiki:Citizen-preferences.json` on the wiki hides the choice and makes dark the default. `Citizen.css` also makes every page dark by itself, because older cached pages and browsers that remember an earlier choice can still ask for the light theme. Set each colour once, in the `:root` block at the top.

### Header image and background

These layers are all set in the `:root` block at the top of `css/Citizen.css`:

- **Header image:** `File:Site-header.jpg` on the wiki. It is 360 to 760px high, depending on the window width, stays on screen and fades out downwards. A black layer covers it: 60% (`--bw-header-shade`) at the top of the page, 75% after 120px of scrolling (`--bw-header-scrolled`).
- **Light rays and film grain:** four soft rays at the top (`--bw-ray` sets their colour and brightness). Each ray slowly fades in and out, and breathes while it shows (`--bw-ray-breath` sets how far it dims: 1 is not at all, 0 is completely). There is also a fine grain over the header image (`--bw-grain-opacity`). Both are drawn in CSS and are off in the skin's performance mode.
- **Background colour:** `--bw-background-hue`. Lightness and strength are set just below it.
- **Pattern:** none yet. The layer is ready: upload the image to the wiki and set `--bw-pattern-image` to its address. Use a seamless tile with black lines on a transparent background. `--bw-pattern-filter` turns it white.

The file addresses depend on the exact file names. To change an image, upload a new version under the same name.

### File names on the wiki

Files used by the site design start with `Site-`, such as `Site-header.jpg`, `Site-pattern.svg` and `Site-logo.svg`. Add `[[Category:Site design]]` to their file pages. Renaming one breaks its address in the CSS, so update the CSS at the same time.

### Text

Text colours share one tint, `--bw-text-hue`. The lines below it set the lightness of strong, normal and quiet text.

### Buttons

There are three kinds, all with the small curved-in corners of the popups:

- **Primary**: soft gold with dark text, and a thin line just inside the edge.
- **Secondary**: a gold outline.
- **Tertiary**: gold text in a thin grey outline. Only in pages and dialogs; the skin's menus, tabs and table of contents use the same kind of button and stay plain.

The colours, the height and the space beside the text are the `--bw-button` lines at the top of `Citizen.css`. Normal buttons use `--bw-scoop-small` for their corners and large ones `--bw-scoop-medium`. The inner line is drawn as a background, because some buttons in the editor are input fields, which can't have a `::before`.

Buttons have a subtle emboss, as if light falls on them from above: a soft gradient, and on primary buttons also a thin light edge along the top. Pressed primary buttons are darker at the top, and buttons that can't be used stay flat. Its strength is set by `--bw-button-sheen`, `--bw-button-sheen-pressed`, `--bw-button-sheen-outlined` and `--bw-button-edge` at the top of `Citizen.css`.

The two edit buttons at the top of a page form one shape, with curved-in corners only on the outside. Other boxes can be joined the same way: `--bw-corner-left: 0px` or `--bw-corner-right: 0px` makes that side straight.

Small buttons, buttons that are only an icon, and buttons joined to a field or to each other keep the skin's own shape. The list of these exceptions is in `Citizen.css` in two places that must stay the same: "All buttons with a text" and "Scooped corners".

### Image viewer

Clicking a picture opens it on a black background, with a bar at the bottom. "More details" is an outlined button while that bar is closed and a gold one when it is open. The icons before the licence and location links have the link colour.

### Edit icons

Section headings only show the pencil (visual editor), not the source editor's [[ ]] icon. To edit the source, switch inside the visual editor or use the button at the top of the page. Pages without the visual editor, such as templates and talk pages, keep their source link.

### Links

Links are the button gold, set by the `--bw-link` lines. Links to pages that don't exist yet stay red.

### Selected text

Selected text is dark on the button gold.

### Popups

Menus, search, dialogs and notices have the page's background colour and small curved-in ("scooped") corners, sized by `--bw-scoop`, or `--bw-scoop-small` for lists under a field and help bubbles. They are all drawn by one rule, "Scooped corners" in `Citizen.css`. To give something else the same corners, add it to the list there. Browsers that don't support the CSS property `corner-shape` get the same corners from a mask.

Page previews (`.mwe-popups`, from the Popups extension) are the popups with a picture and the first lines, shown when you point at a link in an article. They look like the other popups, with a thin border, scooped corners and no shadow, but their background is "surface 1", one shade lighter than the page, so they stand out from the text around them. An arrow points at the link, because an article has many links close together. Box and arrow are cut out in one piece with the CSS function `shape()`, so a picture at the top runs on into the arrow. That is why previews are not in the "Scooped corners" list. Browsers without `shape()` show the extension's own box and arrow. The article's name is in the heading colour.

### Top bar

On wide screens, the bar with the article's title appears once you scroll past the title. It forms one shape with the sidebar: the line between them is hidden while the bar shows, and the article gets a scooped corner there (`--bw-scoop-large`). The skin slides the bar in and out, and the corner moves along with it. At the top of an article the sidebar keeps its full line.

The skin's line between the logo and the buttons of the sidebar is hidden.

### Infoboxes

Infoboxes and picture galleries use the skin's "surface 1" colour, with a thin border. Infoboxes also have stepped lines beside the section titles and the same scooped corners as popups. The rule is needed because the PortableInfobox extension otherwise uses a fixed near-black.

A picture at the very top of an infobox gets the same 14px of room above it as it has on each side. If you change the infobox width (`--pi-width`), change that number too.

### Quotes

Every `<blockquote>` gets a thin line with an open diamond halfway on its left, in the normal border colour. That covers `Template:Quote`, and `Template:Caption` in item cards. The line follows the height of the quote and stays clear of a picture on the left. Only quotes have the diamond; other lines stay plain, or stepped beside a title.

### Notices and spoiler warnings

Both are slim bars with an icon (`.bw-notice`), modelled on the Star Citizen Wiki, with the same scooped corners as popups and infoboxes. `Template:Mbox` is the bar behind all article notices, such as "needs sources" and "stub". The old `image`, `quote`, `character` and colour settings are ignored, so the notices that still pass them keep working.

`Template:Spoilers` is the orange version (`type=warning`). `Template:SpoilersInfinite` redirects to it. It uses the skin's warning colours, which are set to orange with the text and background colours at the top of `Citizen.css` (`--color-warning`, `--background-color-warning-subtle` and `--border-color-warning`). The skin's own warnings, such as those in the editor, use the same three.

The copyright notices on file pages use the same bar, through `Template:Copyrightbox`. The text for material from the games is only in `Template:BioShock Image`; `2K Audio` and `2K Video` reuse it. `Flickr4` credits photographers under a Creative Commons licence, and `Photobucket` reuses it.

### Discussion pages

The DiscussionTools extension makes the Reply buttons, the form for new topics and the "Start a discussion" text on empty pages. `Citizen.css` only gives topic titles the heading font and hides the extension's drawing. `Template:TalkPage` is a notice for discussion pages that need a reminder of what they are for.

### Item cards

`Template:Card` has the picture, title and text from the game, and `Template:Card row` makes each row. A row without a value isn't shown, and a missing picture leaves no empty space. The rows stand against each other with HTML comments (`<!--` and `-->`), because an empty line between them would become an empty paragraph. A card is as wide as the article, and gets narrower by itself next to an info box or picture on the right.

### Navigation boxes

The boxes with links to related articles, at the end of an article, are modelled on Tolkien Gateway: slim bars that start closed. `Template:Navheading` makes the bar and `Template:Navboxrow`, which is still Fandom's, makes the rows, so a change to `Navheading` or to `.navbox` in `Citizen.css` changes all of them. For a box without row labels, pass the links as `text`, as in `Template:Vigors`. `type = expanded` makes a box start open. The first setting, the template's name, was for the old v·d·e links and is ignored. The boxes slide open and closed in 250 milliseconds with CSS only, except for visitors who prefer reduced motion. That needs the title and the links in separate `<div>`s, because table rows can't change height gradually.

### Audio players

`[[File:Name.ogg]]` shows a player in the article. MediaWiki makes a link to the file page from it, and `js/Citizen.js` puts the browser's own player in its place, so no extension is needed. The file's own page gets a player too. A link with its own text, `[[:File:Name.ogg|text]]`, stays a link. So does every link in a browser without JavaScript or Ogg Vorbis support (Safari before 18.4). If the TimedMediaHandler extension is ever turned on, empty `MediaWiki:Citizen.js` first.

### Homepage

`home/Homepage.wikitext` is modelled on Tolkien Gateway's homepage. It is made of building blocks from `Citizen.css` that work on any page:

- `.bw-panel`: a block with the infobox's colour, border and corners. `.bw-panel--row` puts text on the left and buttons (`.bw-buttons`) on the right.
- `.bw-tile`: a link on top of a picture. `.bw-tile--large` is the version for articles, with a title and text. It shows no page preview on hover, because the tile already has a picture and text; `js/Citizen.js` takes care of that.
- `.bw-grid`: equal columns that wrap on small screens, narrower with `.bw-grid--small`.
- `.bw-divider`: a centred title between the same stepped lines as in infoboxes.

The two featured articles are picked at random by `modules/Homepage featured.lua`, with a new pick every day. They come from two different topics out of the six tiles at the top. The module picks from the articles that the overview pages link to, such as "BioShock Characters", so a new article can appear once it is on such a list and in the matching category. The picture and the text come from the article itself, and it needs a wide picture and an introduction. `templates/Homepage featured.wikitext` holds the settings.

### Community Portal

`home/Community Portal.wikitext` is `Project:Community Portal`, inspired by Tolkien Gateway's. The "We need your help!" block on the homepage links to it. It has an introduction and one panel about missing images, and nothing on it has to be kept up by hand:

- **The list** is an empty `<div class="bw-missing-images" data-count="8"></div>`. On every visit `js/Citizen.js` compares the images that pages use with the images the wiki has, and shows a random pick of the missing ones, from one part of the alphabet to keep it fast. "Show other images" shows another pick.
- **`Project:Missing images`** (`home/Missing images.wikitext`) lists all of them, with a search field. It looks like MediaWiki's own lists, such as `Special:WantedPages`: numbered, straight on the page, with "previous 50 | next 50". It uses the same `<div>` with `data-show="all"`, and `data-count` is how many it shows at first. The full list is kept in the browser for ten minutes, because it takes about a hundred small requests.
- **The links:** an image links to its own page, which has the old description and a link to the upload form with the name filled in. An article link ends in `#missing-image=Name.png`. `js/Citizen.js` then scrolls to the place where the image should be and puts an outline around it (`.bw-missing-image`).

The wiki's API skips names when it continues a list of used images (`allfileusages`), so `getNames` splits the list into smaller parts instead.

Images in "Category:Template Icons" are left out, because the game icons at the top of articles are hidden. Sounds and videos are left out too. Without JavaScript the lists stay empty.

MediaWiki's own list, `Special:WantedFiles`, is not used, because Miraheze only refreshes it now and then: on 28 December 2026 it had 9 results. Most missing images do have a page with their old description, so check for the image itself, not for its page.
