# Code from Fandom

The articles came from Fandom with code for extensions that this wiki doesn't use. They are changed to what MediaWiki can do by itself, with jswikibot. Run the replacements again after another import. Regular expressions, flags `gm`, on articles only:

1. Search:

   ```
   <imagemap>\s*((?:File|Image):[^\n<]*?)\|?\s*(\n[\s\S]*?)?<\/imagemap>
   ```

   Replace with:

   ```
   [[$1]]
   ```

2. Search:

   ```
   (\{\{\s*[Cc]aption\s*\|)\s*<poem>\s*([\s\S]*?)\s*<\/poem>
   ```

   Replace with:

   ```
   $1$2
   ```

3. Search:

   ```
   <poem([^>]*)>(?=[\s\S]*?(\n))\n?([\s\S]*?)\n?<\/poem>
   ```

   Replace with:

   ```
   <div class="bw-lines"$1>$2$3$2</div>
   ```

4. Search:

   ```
   (<div align="?center"?[^>]*>'''''This map is interactive[\s\S]*?<\/div>\s*)?<tabview[^>]*>[\s\S]*?<\/tabview>
   ```

   Replace with:

   ```
   {{subst:Level maps}}
   ```

5. Search:

   ```
   \{\{HelpCaption(?=\s*[|}])
   ```

   Replace with:

   ```
   {{subst:HelpCaption
   ```

6. Search:

   ```
   <section (begin|end)=[^>]*\/>\n?
   ```

   Replace with nothing.

Numbers 4 and 5 need two temporary templates (`templates/Level maps.wikitext` and `templates/HelpCaption.wikitext`, deleted from the wiki again after use), which copy the maps and help captions into the articles when they are saved. They only know the articles that were on the wiki on 2026-12-28. `<tabber>` has no search and replace: the 12 articles with tabs, and three others, are in `articles/`.

`.bw-lines` is the class for text that keeps its own line breaks.
