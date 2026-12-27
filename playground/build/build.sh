#!/bin/sh
# Rebuilds playground/skin.css from the public source code of the wiki's software.
# Only needed when the wiki moves to a newer Citizen or MediaWiki. Needs git and Node.js.
# Update the versions below to the ones listed on the wiki's Special:Version page.
set -eu
CITIZEN=v3.24.0
MEDIAWIKI=1.47.1
PORTABLE_INFOBOX=fc0eb3ade827e9c1b6c8913a7402d384c181f189

cd "$(dirname "$0")"
rm -rf .sources
mkdir .sources
git -c advice.detachedHead=false clone -q --depth 1 --branch "$CITIZEN" https://github.com/StarCitizenTools/mediawiki-skins-Citizen .sources/citizen
git -c advice.detachedHead=false clone -q --depth 1 --filter=blob:none --sparse --branch "$MEDIAWIKI" https://github.com/wikimedia/mediawiki .sources/mediawiki
git -C .sources/mediawiki sparse-checkout set resources/src resources/lib/codex resources/lib/codex-design-tokens
git clone -q https://github.com/Universal-Omega/PortableInfobox .sources/portableinfobox
git -C .sources/portableinfobox -c advice.detachedHead=false checkout -q "$PORTABLE_INFOBOX"
npm ci --silent --ignore-scripts
node build-css.mjs
