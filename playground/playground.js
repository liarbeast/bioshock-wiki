{
// Each control changes a value inside the wiki's real Citizen.css.
// The text sent to the sample page is the same text that "Copy CSS" gives.
// Only the test images are added for the preview.
const $ = ( id ) => document.getElementById( id );
// The light-mode values come first in Citizen.css, the dark-mode ones after this selector
const DARK = ':root.skin-theme-clientpref-night';
const FONT_FILES = '/* Font files';
function parts( css ) {
	const at = css.indexOf( DARK );
	return at < 0 ? [ css, '' ] : [ css.slice( 0, at ), css.slice( at ) ];
}
const variable = ( name ) => new RegExp( '(^[\\t ]*' + name + ':\\s*)([^;]+)(;)', 'gm' );

// Reads what the controls should show from the CSS itself, so they follow every edit
function read( css ) {
	const [ light, dark ] = parts( css );
	const value = ( name, text = css ) => ( variable( name ).exec( text ) || [] )[ 2 ];
	const number = ( v, otherwise ) => {
		const n = parseFloat( v );
		return isNaN( n ) ? otherwise : n;
	};
	const colour = ( v, otherwise ) => /^#[0-9a-f]{6}$/i.test( v || '' ) ? v.toLowerCase() : otherwise;
	const font = ( v, otherwise ) => ( v || otherwise ).split( ',' )[ 0 ].replace( /['"]/g, '' ).trim();
	const button = colour( value( '--bw-button' ), '#daba91' );
	const row = ( value( '--pi-item-spacing' ) || '' ).split( ' ' );
	return {
		bodyFont: font( value( '--font-family-citizen-base' ), 'Figtree' ), headFont: font( value( '--bw-font-heading' ), 'Josefin Sans' ),
		bodySize: 16, headScale: 100, headWeight: 600, headSpacing: 0, headCaps: false,
		button, buttonText: colour( value( '--bw-button-text' ), '#071417' ),
		linkOwn: !!colour( value( '--bw-link', dark ) ), linkDark: colour( value( '--bw-link', dark ), button ), linkLight: colour( value( '--bw-link', light ), '#7d5a2b' ),
		hue: number( value( '--bw-background-hue' ), 215 ),
		darkL: number( value( '--color-surface-0-oklch__l', dark ), 17 ), darkC: number( value( '--color-surface-0-oklch__c', dark ), 0.01 ),
		lightL: number( value( '--color-surface-0-oklch__l', light ), 96 ), lightC: number( value( '--color-surface-0-oklch__c', light ), 0.01 ),
		headerHeight: number( ( value( '--bw-header-height' ) || '' ).split( ',' ).pop(), 320 ), headerY: number( ( value( '--bw-header-position' ) || '' ).split( ' ' )[ 1 ], 50 ),
		headerDark: number( value( '--bw-header-opacity', dark ), 0.5 ), headerLight: number( value( '--bw-header-opacity', light ), 0.32 ), headerImg: '',
		patternImg: '', patternSize: number( value( '--bw-pattern-size' ), 160 ), patternOpacity: number( value( '--bw-pattern-opacity' ), 0.04 ),
		patternInvert: value( '--bw-pattern-filter', dark ) !== 'none',
		corner: ( /^\s*corner-shape:\s*(\w+);/m.exec( css ) || [ 0, 'scoop' ] )[ 1 ], scoop: number( value( '--bw-scoop' ), 10 ), scoopSmall: number( value( '--bw-scoop-small' ), 6 ),
		radius: number( value( '--border-radius-base' ), 4 ),
		boxWidth: number( value( '--pi-width' ), 300 ), boxSide: number( row[ 1 ], 16 ), boxRow: number( row[ 0 ], 12 )
	};
}

const CONTROLS = [
	[ 'Fonts', [
		[ 'headFont', 'Heading font', 'font', 'head' ], [ 'headScale', 'Heading size', 80, 160, 5, '%' ], [ 'headWeight', 'Heading weight', 300, 700, 100, '' ],
		[ 'headSpacing', 'Heading letter spacing', -0.02, 0.2, 0.01, 'em' ], [ 'headCaps', 'Headings in capitals', 'check' ],
		[ 'bodyFont', 'Body font', 'font', 'body' ], [ 'bodySize', 'Body text size', 14, 20, 0.5, 'px' ] ] ],
	[ 'Colours', [
		[ 'button', 'Buttons and accents', 'color' ], [ 'buttonText', 'Text on buttons', 'color' ],
		[ 'linkOwn', 'Separate link colour in dark mode', 'check' ], [ 'linkDark', 'Links in dark mode', 'color' ], [ 'linkLight', 'Links in light mode', 'color' ] ] ],
	[ 'Background', [
		[ 'hue', 'Tint', 0, 360, 1, '°' ], [ 'darkL', 'Brightness, dark mode', 0, 35, 1, '%' ], [ 'darkC', 'Tint strength, dark mode', 0, 0.1, 0.005, '' ],
		[ 'lightL', 'Brightness, light mode', 85, 100, 1, '%' ], [ 'lightC', 'Tint strength, light mode', 0, 0.06, 0.005, '' ] ] ],
	[ 'Header image', [
		[ 'headerImg', 'Try another image', 'file' ], [ 'headerHeight', 'Largest height', 120, 700, 10, 'px' ], [ 'headerY', 'Vertical position', 0, 100, 1, '%' ],
		[ 'headerDark', 'Visibility, dark mode', 0, 1, 0.02, '' ], [ 'headerLight', 'Visibility, light mode', 0, 1, 0.02, '' ] ] ],
	[ 'Background pattern', [
		[ 'patternImg', 'Try a pattern tile', 'file' ], [ 'patternSize', 'Tile width', 20, 800, 10, 'px' ], [ 'patternOpacity', 'Visibility', 0, 0.5, 0.01, '' ], [ 'patternInvert', 'Invert in dark mode (for black artwork)', 'check' ] ] ],
	[ 'Corners', [
		[ 'corner', 'Shape of popups and infoboxes', 'select', [ [ 'scoop', 'Scooped' ], [ 'round', 'Rounded' ], [ 'bevel', 'Cut off' ], [ 'notch', 'Stepped' ], [ 'square', 'Straight' ] ] ],
		[ 'scoop', 'Size on large popups', 0, 32, 1, 'px' ], [ 'scoopSmall', 'Size on small lists', 0, 20, 1, 'px' ], [ 'radius', 'Rounding of buttons and fields', 0, 20, 1, 'px' ] ] ],
	[ 'Infobox', [ [ 'boxWidth', 'Width', 220, 420, 10, 'px' ], [ 'boxSide', 'Side padding', 4, 32, 1, 'px' ], [ 'boxRow', 'Row padding', 2, 24, 1, 'px' ] ] ]
];
// Addresses the wiki gives to files with these names
const PATTERN_URL = { png: '6/60/Site-pattern.png', jpg: 'b/b8/Site-pattern.jpg', svg: '0/08/Site-pattern.svg' };
const KEY = 'bw-playground';
// saved: the CSS in the file. doc.base: the CSS being worked on. doc.was: the values in it.
// doc.now: the values the controls have been set to.
let saved = '', doc = null, comparing = false, ready = false, handle = null;
let view = { page: 'article', mode: 'dark', size: 'full', panel: 'controls' };
const past = [];
const start = ( css ) => {
	const was = read( css );
	return { base: css, was, now: was };
};
const edited = () => build( doc ) !== saved;

// A lighter (positive) or darker (negative) version of a colour, for hover and pressed
function shade( hex, by ) {
	return '#' + [ 1, 3, 5 ].map( ( i ) => {
		const v = parseInt( hex.slice( i, i + 2 ), 16 );
		return Math.round( by > 0 ? v + ( 255 - v ) * by : v * ( 1 + by ) ).toString( 16 ).padStart( 2, '0' );
	} ).join( '' );
}

function build( { base, was, now: s }, preview ) {
	let css = base;
	const changed = ( k ) => s[ k ] !== was[ k ];
	// Replace a variable's value: everywhere, or only in the light or dark part
	const set = ( name, value, where = 'all' ) => {
		const put = ( text ) => text.replace( variable( name ), ( m, a, b, c ) => a + value + c );
		const [ light, dark ] = parts( css );
		css = ( where === 'dark' ? light : put( light ) ) + ( where === 'light' ? dark : put( dark ) );
	};
	const extra = [];
	if ( changed( 'bodyFont' ) ) {
		set( '--font-family-citizen-base', `'${ s.bodyFont }'` );
	}
	if ( changed( 'headFont' ) ) {
		set( '--bw-font-heading', `'${ s.headFont }', sans-serif` );
	}
	if ( changed( 'bodyFont' ) || changed( 'headFont' ) ) {
		// A font outside the list keeps the rules it already has
		const files = [ ...new Set( [ s.bodyFont, s.headFont ] ) ].filter( ( f ) => fonts.css[ f ] );
		const at = css.indexOf( FONT_FILES ), old = at < 0 ? '' : css.slice( at );
		const kept = [ s.bodyFont, s.headFont ].some( ( f ) => !fonts.css[ f ] ) ? old.replace( /^\/\* Font files.*\n/, '' ).trimEnd() + '\n\n' : '';
		css = ( at < 0 ? css.trimEnd() + '\n\n' : css.slice( 0, at ) ) + '/* Font files, served by Google Fonts */\n' + kept + files.map( ( f ) => fonts.css[ f ] ).join( '\n\n' ) + '\n';
	}
	const head = [];
	if ( changed( 'headWeight' ) ) {
		head.push( `font-weight: ${ s.headWeight };` );
	}
	if ( changed( 'headSpacing' ) ) {
		head.push( `letter-spacing: ${ s.headSpacing }em;` );
	}
	if ( changed( 'headCaps' ) ) {
		head.push( 'text-transform: uppercase;' );
	}
	if ( head.length ) {
		extra.push( `.mw-body h1,\n.mw-body h2,\n.mw-body h3,\n.mw-body h4,\n.mw-body h5,\n.mw-body h6 {\n\t${ head.join( '\n\t' ) }\n}` );
	}
	if ( changed( 'headScale' ) ) {
		const f = s.headScale / 100;
		extra.push( [ [ 'h1', 1.75 ], [ 'h2', 1.5 ], [ 'h3', 1.25 ], [ 'h4', 1.125 ] ].map( ( [ h, r ] ) => `.mw-body ${ h } {\n\tfont-size: ${ +( r * f ).toFixed( 3 ) }rem;\n\tline-height: 1.25;\n}` ).join( '\n\n' ) );
	}
	if ( changed( 'bodySize' ) ) {
		extra.push( `/* Only for visitors who keep the standard text size */\n.citizen-feature-custom-font-size-clientpref-standard .citizen-body {\n\t--font-size-medium: ${ s.bodySize / 16 }rem;\n}` );
	}
	if ( changed( 'button' ) ) {
		set( '--bw-button', s.button );
		set( '--bw-button-hover', shade( s.button, 0.25 ) );
		set( '--bw-button-active', shade( s.button, -0.12 ) );
	}
	if ( changed( 'buttonText' ) ) {
		set( '--bw-button-text', s.buttonText );
	}
	if ( changed( 'linkLight' ) ) {
		const [ h, a ] = [ shade( s.linkLight, 0.12 ), shade( s.linkLight, -0.2 ) ];
		set( '--bw-link', s.linkLight, 'light' );
		set( '--bw-link-hover', h, 'light' );
		set( '--bw-link-active', a, 'light' );
		set( '--background-color-progressive', s.linkLight, 'light' );
		set( '--background-color-progressive--hover', h, 'light' );
		set( '--background-color-progressive--active', a, 'light' );
	}
	if ( was.linkOwn && !s.linkOwn ) {
		set( '--bw-link', 'var( --bw-button )', 'dark' );
		set( '--bw-link-hover', 'var( --bw-button-hover )', 'dark' );
		set( '--bw-link-active', 'var( --bw-button-active )', 'dark' );
	} else if ( s.linkOwn && ( changed( 'linkOwn' ) || changed( 'linkDark' ) ) ) {
		set( '--bw-link', s.linkDark, 'dark' );
		set( '--bw-link-hover', shade( s.linkDark, 0.25 ), 'dark' );
		set( '--bw-link-active', shade( s.linkDark, -0.12 ), 'dark' );
	}
	if ( changed( 'hue' ) ) {
		set( '--bw-background-hue', s.hue );
	}
	if ( changed( 'darkL' ) ) {
		set( '--color-surface-0-oklch__l', s.darkL + '%', 'dark' );
	}
	if ( changed( 'darkC' ) ) {
		set( '--color-surface-0-oklch__c', s.darkC, 'dark' );
	}
	// The skin's own light mode values are only written down once they are changed
	for ( const [ key, name, unit ] of [ [ 'lightL', '--color-surface-0-oklch__l', '%' ], [ 'lightC', '--color-surface-0-oklch__c', '' ] ] ) {
		if ( changed( key ) ) {
			if ( variable( name ).test( parts( css )[ 0 ] ) ) {
				set( name, s[ key ] + unit, 'light' );
			} else {
				css = css.replace( /^([\t ]*)--bw-background-hue:.*\n/m, ( m, tab ) => m + `${ tab }${ name }: ${ s[ key ] }${ unit };\n` );
			}
		}
	}
	if ( changed( 'headerHeight' ) ) {
		set( '--bw-header-height', `clamp( ${ Math.round( s.headerHeight * 0.625 ) }px, ${ +( s.headerHeight * 0.053125 ).toFixed( 2 ) }vw, ${ s.headerHeight }px )` );
	}
	if ( changed( 'headerY' ) ) {
		set( '--bw-header-position', `50% ${ s.headerY }%` );
	}
	if ( changed( 'headerLight' ) ) {
		set( '--bw-header-opacity', s.headerLight, 'light' );
	}
	if ( changed( 'headerDark' ) ) {
		set( '--bw-header-opacity', s.headerDark, 'dark' );
	}
	if ( s.patternImg ) {
		const kind = /^data:image\/(png|jpeg|svg)/.exec( s.patternImg );
		const ext = kind && kind[ 1 ] === 'jpeg' ? 'jpg' : kind && kind[ 1 ] || 'png';
		set( '--bw-pattern-image', preview ? `url( "${ s.patternImg }" )` : `url( 'https://static.wikitide.net/bioshockwiki/${ PATTERN_URL[ ext ] }' )` );
	}
	if ( changed( 'patternSize' ) ) {
		set( '--bw-pattern-size', s.patternSize + 'px auto' );
	}
	if ( changed( 'patternOpacity' ) ) {
		set( '--bw-pattern-opacity', s.patternOpacity );
	}
	if ( changed( 'patternInvert' ) ) {
		set( '--bw-pattern-filter', s.patternInvert ? 'invert( 1 )' : 'none' );
	}
	if ( changed( 'corner' ) ) {
		css = css.replace( /^(\s*corner-shape:\s*)\w+;/gm, `$1${ s.corner };` );
		// The fallback for older browsers only draws scoops
		const a = css.indexOf( '/* Browsers without corner-shape' ), b = css.indexOf( '/* Header image: fades out' );
		if ( a >= 0 && b > a ) {
			css = css.slice( 0, a ) + css.slice( b );
		}
	}
	if ( changed( 'scoop' ) ) {
		set( '--bw-scoop', s.scoop + 'px' );
	}
	if ( changed( 'scoopSmall' ) ) {
		set( '--bw-scoop-small', s.scoopSmall + 'px' );
	}
	if ( changed( 'radius' ) ) {
		if ( variable( '--border-radius-base' ).test( css ) ) {
			set( '--border-radius-base', s.radius + 'px' );
		} else {
			extra.push( `:root {\n\t--border-radius-base: ${ s.radius }px;\n}` );
		}
	}
	if ( changed( 'boxWidth' ) ) {
		set( '--pi-width', s.boxWidth + 'px' );
	}
	if ( changed( 'boxSide' ) || changed( 'boxRow' ) ) {
		set( '--pi-item-spacing', `${ s.boxRow }px ${ s.boxSide }px` );
	}
	if ( extra.length ) {
		const added = '/* Added in the design playground */\n' + extra.join( '\n\n' ) + '\n';
		css = css.includes( FONT_FILES ) ? css.replace( FONT_FILES, () => added + '\n' + FONT_FILES ) : css.trimEnd() + '\n\n' + added;
	}
	if ( preview && s.headerImg ) {
		css = css.replace( variable( '--bw-header-image' ), ( m, a, b, c ) => `${ a }url( "${ s.headerImg }" )${ c }` );
	}
	return css;
}

const say = ( t ) => {
	$( 'status' ).textContent = t;
};
function send() {
	if ( ready ) {
		// Until the file is chosen, the sample page loads css/Citizen.css itself
		$( 'frame' ).contentWindow.postMessage( { css: !doc ? null : comparing ? saved : build( doc, true ), dark: view.mode === 'dark' }, '*' );
	}
}
// Remembers unfinished work in this browser, shortly after each change and when the page closes
let timer = 0;
function store() {
	clearTimeout( timer );
	timer = 0;
	// Test images are left out: they are often too large to store
	const images = { headerImg: '', patternImg: '' };
	try {
		localStorage.setItem( KEY, JSON.stringify( { saved, base: doc.base, now: { ...doc.now, ...images } } ) );
	} catch ( e ) {}
}
function keep() {
	if ( doc ) {
		clearTimeout( timer );
		timer = setTimeout( store, 300 );
	}
}
addEventListener( 'pagehide', () => {
	if ( timer ) {
		store();
	}
} );
let lastKey = '', lastAt = 0;
// key: what is being changed, so that one drag is one undo step and not one per pixel
function change( key, next ) {
	if ( key !== lastKey || Date.now() - lastAt > 800 ) {
		past.push( doc );
	}
	lastKey = key;
	lastAt = Date.now();
	doc = next;
	comparing = false;
	refresh( key );
}
const setValue = ( key, value ) => change( key, { ...doc, now: { ...doc.now, [ key ]: value } } );
function refresh( key ) {
	marks();
	send();
	keep();
	if ( key === 'code' ) {
		fill();
	} else {
		$( 'code' ).value = build( doc );
	}
}
function marks() {
	const css = doc && view.panel === 'css';
	$( 'undo' ).disabled = !past.length;
	$( 'save' ).disabled = $( 'reset' ).disabled = $( 'compare' ).disabled = !doc || !edited();
	$( 'copy' ).hidden = $( 'reset' ).hidden = $( 'panels' ).hidden = !doc;
	$( 'save' ).hidden = !doc || !handle;
	// Without direct access to the file, choosing it again is how a newer version gets in
	$( 'open' ).hidden = doc && handle;
	$( 'open' ).className = doc ? '' : 'main';
	$( 'copy' ).className = doc && !handle ? 'main' : '';
	$( 'why' ).hidden = !!doc;
	document.body.classList.toggle( 'wide', !!css );
	$( 'controls' ).hidden = !doc || css;
	$( 'editor' ).hidden = !css;
	$( 'compare' ).setAttribute( 'aria-pressed', comparing );
	for ( const [ id, k ] of [ [ 'pages', 'page' ], [ 'modes', 'mode' ], [ 'sizes', 'size' ], [ 'panels', 'panel' ] ] ) {
		for ( const b of $( id ).children ) {
			b.setAttribute( 'aria-pressed', b.dataset.v === view[ k ] );
		}
	}
	$( 'frame' ).className = view.size;
	fit();
}
// Desktop always shows the desktop layout: in a small window the page is scaled down to fit
function fit() {
	const stage = $( 'stage' ), f = $( 'frame' ), w = stage.clientWidth - 32, h = stage.clientHeight - 32;
	const scale = view.size === 'full' ? Math.min( 1, w / 1280 ) : 1;
	f.style.cssText = scale < 1 ? `width:1280px;height:${ h / scale }px;margin:0;transform-origin:0 0;transform:scale(${ scale })` : '';
	stage.style.overflow = scale < 1 ? 'hidden' : '';
}
new ResizeObserver( fit ).observe( $( 'stage' ) );
const show = ( key, v, unit ) => key === 'patternOpacity' || key.startsWith( 'headerD' ) || key.startsWith( 'headerL' ) ? Math.round( v * 100 ) + '%' : v + unit;
function fill() {
	for ( const [ , list ] of CONTROLS ) {
		for ( const c of list ) {
			const el = $( 'c-' + c[ 0 ] ), v = doc.now[ c[ 0 ] ];
			if ( c[ 2 ] === 'font' && ![ ...el.options ].some( ( o ) => o.value === v ) ) {
				el.add( new Option( v, v ) );
			}
			if ( c[ 2 ] === 'check' ) {
				el.checked = v;
			} else if ( c[ 2 ] === 'file' ) {
				el.value = '';
			} else {
				el.value = v;
			}
			if ( c[ 2 ] === 'color' ) {
				$( 'h-' + c[ 0 ] ).value = v;
			}
			if ( typeof c[ 2 ] === 'number' ) {
				$( 'o-' + c[ 0 ] ).textContent = show( c[ 0 ], v, c[ 5 ] );
			}
		}
	}
}
function controls() {
	const el = ( tag, props = {}, ...kids ) => {
		const n = Object.assign( document.createElement( tag ), props );
		n.append( ...kids );
		return n;
	};
	CONTROLS.forEach( ( [ title, list ], i ) => {
		const box = el( 'div', { className: 'in' } );
		for ( const [ key, name, kind, ...rest ] of list ) {
			const id = 'c-' + key;
			if ( kind === 'check' ) {
				box.append( el( 'label', { className: 'k' }, el( 'input', { type: 'checkbox', id, onchange: ( e ) => setValue( key, e.target.checked ) } ), name ) );
				continue;
			}
			const f = el( 'label', { className: 'f', htmlFor: id } ), top = el( 'span', {}, name );
			f.append( top );
			if ( kind === 'font' || kind === 'select' ) {
				const options = kind === 'font' ? fonts[ rest[ 0 ] ].map( ( x ) => [ x, x ] ) : rest[ 0 ];
				f.append( el( 'select', { id, onchange: ( e ) => setValue( key, e.target.value ) }, ...options.map( ( [ value, t ] ) => el( 'option', { value }, t ) ) ) );
			} else if ( kind === 'color' ) {
				f.classList.add( 'c' );
				f.append( el( 'input', { type: 'color', id, oninput: ( e ) => {
					$( 'h-' + key ).value = e.target.value;
					setValue( key, e.target.value );
				} } ), el( 'input', { type: 'text', id: 'h-' + key, maxLength: 7, ariaLabel: name + ', colour code', oninput: ( e ) => {
					const v = e.target.value.trim().replace( /^#?/, '#' ).toLowerCase();
					if ( /^#[0-9a-f]{6}$/.test( v ) ) {
						$( id ).value = v;
						setValue( key, v );
					}
				} } ) );
			} else if ( kind === 'file' ) {
				f.append( el( 'input', { type: 'file', id, accept: 'image/png,image/jpeg,image/svg+xml', onchange: ( e ) => {
					const file = e.target.files[ 0 ];
					if ( !file ) {
						return;
					}
					const r = new FileReader();
					r.onload = () => {
						setValue( key, r.result );
						say( 'This image is only shown here. To use it for real, upload it to the wiki too.' );
					};
					r.readAsDataURL( file );
				} } ), el( 'span', { className: 'note' }, key === 'headerImg' ? 'On the wiki: a new version of Site-header.jpg.' : 'On the wiki: upload as Site-pattern.png, .jpg or .svg.' ) );
			} else {
				top.append( el( 'output', { id: 'o-' + key } ) );
				f.append( el( 'input', { type: 'range', id, min: kind, max: rest[ 0 ], step: rest[ 1 ], oninput: ( e ) => {
					$( 'o-' + key ).textContent = show( key, +e.target.value, rest[ 2 ] );
					setValue( key, +e.target.value );
				} } ) );
			}
			box.append( f );
		}
		$( 'controls' ).append( el( 'details', { open: i < 2 }, el( 'summary', {}, title ), box ) );
	} );
}

for ( const [ id, k ] of [ [ 'pages', 'page' ], [ 'modes', 'mode' ], [ 'sizes', 'size' ], [ 'panels', 'panel' ] ] ) {
	$( id ).onclick = ( e ) => {
		const v = e.target.dataset.v;
		if ( !v || v === view[ k ] ) {
			return;
		}
		view[ k ] = v;
		marks();
		keep();
		if ( k === 'page' ) {
			load();
		} else if ( k !== 'panel' ) {
			send();
		}
	};
}
function load() {
	ready = false;
	$( 'frame' ).src = view.page + '.html';
}
addEventListener( 'message', ( e ) => {
	if ( e.source === $( 'frame' ).contentWindow && e.data && e.data.ready ) {
		ready = true;
		send();
	}
} );
$( 'code' ).oninput = ( e ) => {
	const next = start( e.target.value );
	const { headerImg, patternImg } = doc.now;
	next.now = { ...next.now, headerImg, patternImg };
	change( 'code', next );
};
// Tab indents, as in a code editor. Escape first, then Tab, leaves the field.
let leaving = false;
$( 'code' ).onkeydown = ( e ) => {
	if ( e.key === 'Tab' && !e.shiftKey && !leaving ) {
		e.preventDefault();
		e.target.setRangeText( '\t', e.target.selectionStart, e.target.selectionEnd, 'end' );
		e.target.oninput( e );
	}
	leaving = e.key === 'Escape';
};
$( 'undo' ).onclick = () => {
	doc = past.pop() || doc;
	lastKey = '';
	comparing = false;
	refresh();
	fill();
};
$( 'compare' ).onclick = () => {
	comparing = !comparing;
	marks();
	send();
};
$( 'reset' ).onclick = () => {
	change( 'reset', start( saved ) );
	fill();
	say( 'This is the saved file again. Undo brings your changes back.' );
};
$( 'copy' ).onclick = async () => {
	const images = doc.now.headerImg || doc.now.patternImg ? ' Your test images also have to be uploaded to the wiki.' : '';
	try {
		await navigator.clipboard.writeText( build( doc ) );
		say( 'Copied. Replace everything in css/Citizen.css, or in MediaWiki:Citizen.css on the wiki, with it.' + images );
	} catch ( e ) {
		view.panel = 'css';
		marks();
		$( 'code' ).select();
		say( 'The browser refused to copy. Copy the selected text instead.' + images );
	}
};

// handle: Chrome and Edge give a page lasting access to a chosen file, so it can be saved and watched.
// Other browsers only hand over its text once.
function showFile( css, note ) {
	const mine = doc && edited() && build( doc ) !== css;
	saved = css;
	if ( doc ) {
		change( 'file', start( css ) );
	} else {
		doc = start( css );
		note = restore() || note;
		refresh();
	}
	fill();
	say( note + ( mine ? ' Undo brings your own changes back.' : '' ) );
}
// Brings back unfinished work from an earlier visit
function restore() {
	try {
		const old = JSON.parse( localStorage.getItem( KEY ) );
		const mine = start( old.base );
		mine.now = { ...mine.now, ...old.now };
		if ( build( mine ) === saved || build( mine ) === old.saved ) {
			return '';
		}
		if ( old.saved === saved ) {
			doc = mine;
			return 'Your unfinished changes are back. They are not in the file yet.';
		}
		past.push( mine );
		return 'Showing the newest file. Undo brings your own unfinished changes back.';
	} catch ( e ) {
		return '';
	}
}
async function openFile( file, h ) {
	if ( file.name !== 'Citizen.css' ) {
		say( `That was ${ file.name }. Choose Citizen.css in the css folder.` );
		return;
	}
	const css = await file.text();
	handle = h;
	showFile( css, h ? 'Changes stay on this page until you save them.' : 'Changes stay on this page. Copy the CSS when you are done.' );
}
$( 'open' ).onclick = async () => {
	if ( !window.showOpenFilePicker ) {
		$( 'pick' ).value = '';
		$( 'pick' ).click();
		return;
	}
	try {
		const [ h ] = await showOpenFilePicker( { types: [ { description: 'CSS', accept: { 'text/css': [ '.css' ] } } ] } );
		await openFile( await h.getFile(), h );
	} catch ( e ) {
		if ( e.name !== 'AbortError' ) {
			say( 'The file could not be opened. Try again.' );
		}
	}
};
$( 'pick' ).onchange = ( e ) => {
	if ( e.target.files[ 0 ] ) {
		openFile( e.target.files[ 0 ], null );
	}
};
// Loads the file again if it was changed somewhere else, such as in a code editor
let busy = false;
async function check() {
	if ( !handle || busy ) {
		return false;
	}
	let css;
	try {
		css = await ( await handle.getFile() ).text();
	} catch ( e ) {
		return false;
	}
	// Some editors empty a file for a moment while saving it
	if ( busy || !css || css === saved ) {
		return false;
	}
	showFile( css, 'Citizen.css was changed outside this page. Showing the new version.' );
	return true;
}
$( 'save' ).onclick = async () => {
	// Never write over a change that has not been shown yet
	if ( busy || await check() ) {
		return;
	}
	busy = true;
	const css = build( doc );
	try {
		const out = await handle.createWritable();
		await out.write( css );
		await out.close();
		saved = css;
		marks();
		keep();
		say( 'Saved in css/Citizen.css.' + ( doc.now.headerImg || doc.now.patternImg ? ' Your test images also have to be uploaded to the wiki.' : '' ) );
	} catch ( e ) {
		say( 'Not saved. Allow the browser to change the file, or use Copy CSS.' );
	}
	busy = false;
};
setInterval( () => {
	if ( !document.hidden ) {
		check();
	}
}, 1000 );
addEventListener( 'focus', () => {
	if ( !doc ) {
		send();
	}
} );

controls();
marks();
load();
}
