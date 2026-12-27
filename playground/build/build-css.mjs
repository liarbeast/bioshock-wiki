// Compiles the styles that Citizen, MediaWiki and PortableInfobox send to a wiki page into one file.
// Run it through build.sh, which downloads the sources first.
import fs from 'node:fs';
import path from 'node:path';
import less from 'less';

const here = import.meta.dirname;
const citizen = here + '/.sources/citizen';
const core = here + '/.sources/mediawiki/resources';
const infobox = here + '/.sources/portableinfobox/resources';

// The names MediaWiki gives its own Less files when it compiles a skin
const alias = here + '/.sources/alias';
fs.mkdirSync( alias + '/mediawiki.skin.codex-design-tokens', { recursive: true } );
fs.mkdirSync( alias + '/mediawiki.skin.codex', { recursive: true } );
fs.copyFileSync( core + '/src/mediawiki.less/mediawiki.mixins.less', alias + '/mediawiki.mixins' );
fs.copyFileSync( core + '/lib/codex-design-tokens/theme-wikimedia-ui.less', alias + '/mediawiki.skin.codex-design-tokens/theme-wikimedia-ui.less' );
fs.cpSync( core + '/lib/codex/mixins', alias + '/mediawiki.skin.codex/mixins', { recursive: true } );
const importPaths = [ citizen + '/resources/mediawiki.less', alias, core + '/src/mediawiki.less' ];

const stylesIn = ( dir ) => fs.readdirSync( dir )
	.filter( ( name ) => /\.(less|css)$/.test( name ) && !name.includes( 'print' ) )
	.map( ( name ) => dir + '/' + name );

const files = [
	core + '/src/mediawiki.skinning/normalize.less',
	core + '/src/mediawiki.skinning/i18n-ordered-lists.less',
	core + '/src/mediawiki.skinning/i18n-headings.less',
	citizen + '/resources/skins.citizen.tokens/tokens.less',
	core + '/lib/codex/codex.style.css',
	citizen + '/resources/skins.citizen.styles/skin.less',
	citizen + '/resources/skins.citizen.codex.styles/CdxButton.less',
	citizen + '/resources/skins.citizen.codex.styles/CdxCheckbox.less',
	citizen + '/resources/skins.citizen.codex.styles/CdxMessage.less',
	infobox + '/PortableInfobox.less',
	citizen + '/skinStyles/extensions/PortableInfobox/ext.PortableInfobox.styles.less',
	citizen + '/skinStyles/extensions/Cite/ext.cite.styles.less',
	...stylesIn( core + '/src/mediawiki.page.gallery.styles' ),
	...stylesIn( core + '/src/mediawiki.notification' ),
	citizen + '/skinStyles/mediawiki/mediawiki.page.gallery.styles.less',
	citizen + '/skinStyles/mediawiki/mediawiki.notification.less'
];

const svgUrl = ( svg ) => `url("data:image/svg+xml,${ encodeURIComponent( svg.trim() ) }")`;

// Puts the skin's own small icons inside the CSS, so it stays one file
function inlineImages( css, file ) {
	return css.replace( /url\(\s*(['"]?)([^'")]+)\1\s*\)/g, ( whole, quote, url ) => {
		url = url.trim();
		if ( /^(data:|https?:|#)/.test( url ) ) {
			return whole;
		}
		const dir = path.dirname( file );
		const found = [ path.resolve( dir, url ), path.resolve( dir, url.replace( 'components/', '' ) ) ].find( ( f ) => fs.existsSync( f ) );
		return found && found.endsWith( '.svg' ) ? svgUrl( fs.readFileSync( found, 'utf8' ) ) : 'url("")';
	} );
}

let out = `/*
 * Compiled from Citizen, MediaWiki, Codex and PortableInfobox by playground/build/build.sh.
 * Don't edit this file: the wiki's own design is in css/Citizen.css.
 * Licensed under the GNU General Public License, see playground/LICENSE.
 */
`;
for ( const file of files ) {
	let css = fs.readFileSync( file, 'utf8' );
	if ( file.endsWith( '.less' ) ) {
		( { css } = await less.render( css, {
			filename: file,
			paths: [ path.dirname( file ), ...importPaths ],
			rewriteUrls: 'all',
			math: 'parens-division',
			// PortableInfobox fills this in from the wiki's settings
			globalVars: { 'responsibly-open-collapsed': '~"all"' }
		} ) );
	}
	// The wiki's design brings its own fonts, so the skin's are left out
	out += `/* ${ path.basename( file ) } */\n` + inlineImages( css, file ).replace( /@font-face\s*\{[^}]*\}/g, '' ) + '\n';
}

// Icons used on the sample pages
const icons = JSON.parse( fs.readFileSync( here + '/node_modules/@wikimedia/codex-icons/dist/codex-icons.json', 'utf8' ) );
for ( const name of [
	'article', 'articles', 'arrowUp', 'bell', 'collapse', 'configure', 'die', 'edit', 'ellipsis', 'help', 'history', 'home',
	'image', 'info', 'link', 'listBullet', 'menu', 'move', 'printer', 'recentChanges', 'search', 'settings', 'share',
	'specialPages', 'speechBubble', 'star', 'upload', 'userAvatar'
] ) {
	const icon = icons[ 'cdxIcon' + name[ 0 ].toUpperCase() + name.slice( 1 ) ];
	let shape = typeof icon === 'string' ? icon : icon.ltr || icon.default || Object.values( icon ).find( ( v ) => typeof v === 'string' );
	if ( typeof shape === 'object' ) {
		shape = shape.path;
	}
	if ( !shape.startsWith( '<' ) ) {
		shape = `<path d="${ shape }"/>`;
	}
	const url = svgUrl( `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20">${ shape }</svg>` );
	out += `.mw-ui-icon-wikimedia-${ name }:before { -webkit-mask-image: ${ url }; mask-image: ${ url }; }\n`;
}
fs.writeFileSync( here + '/../skin.css', out.replace( /[ \t]+$/gm, '' ) );
console.log( 'Wrote playground/skin.css' );
