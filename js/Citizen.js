/* BioShock Wiki: script for all visitors, for the Citizen skin */

/* Audio players. MediaWiki shows a sound file as a link to its file page. This
   puts the browser's own player there instead, so [[File:Name.ogg]] plays inside
   the article. A link with its own text, [[:File:Name.ogg|text]], stays a link.
   Browsers that can't play the file keep the link too. */
mw.hook( 'wikipage.content' ).add( function ( $content ) {
	const types = {
		ogg: 'audio/ogg; codecs="vorbis"',
		oga: 'audio/ogg; codecs="vorbis"',
		opus: 'audio/ogg; codecs="opus"',
		mp3: 'audio/mpeg',
		wav: 'audio/wav',
		flac: 'audio/flac'
	};

	function addPlayer( link, file ) {
		const audio = document.createElement( 'audio' );
		const type = types[ file.split( '.' ).pop().toLowerCase() ];
		if ( !type || !audio.canPlayType( type ) ) {
			return;
		}
		audio.className = 'bw-audio';
		audio.controls = true;
		audio.preload = 'metadata';
		audio.setAttribute( 'aria-label', file.replace( /\.\w+$/, '' ) );
		audio.addEventListener( 'error', function () {
			audio.replaceWith( link );
		} );
		audio.src = mw.config.get( 'wgArticlePath' )
			.replace( '$1', 'Special:Redirect/file/' + encodeURIComponent( file ) );
		link.replaceWith( audio );
	}

	// In articles. Links to missing files stay red.
	$content.find( 'a[title^="File:"]:not( .new )' ).each( function () {
		if ( this.textContent === this.title ) {
			addPlayer( this, this.title.slice( 'File:'.length ) );
		}
	} );

	// On the file's own page, in place of the large icon
	if ( mw.config.get( 'wgCanonicalNamespace' ) === 'File' ) {
		$content.find( '#file > a' ).each( function () {
			addPlayer( this, mw.config.get( 'wgTitle' ) );
		} );
	}
} );

/* Missing images, for the list on the Community Portal. MediaWiki shows the name
   or the caption of an image that isn't on the wiki, as a red link. */
( function () {
	const marker = 'missing-image=';

	// Not the game icons at the top, which are hidden (Template:Games)
	function findMissing( page, file ) {
		return [ ...page.querySelectorAll( 'a.new' ) ]
			.find( ( a ) => a.title === file && a.querySelector( '.mw-broken-media' ) &&
				!a.closest( '[style*="display:none"], [style*="display: none"]' ) );
	}

	/* A link from that list, such as Rapture#missing-image=Name.png, scrolls to the
	   place in the article where the image should be and marks it. */
	mw.hook( 'wikipage.content' ).add( function ( $content ) {
		const hash = location.hash.slice( 1 );
		if ( !$content[ 0 ] || !hash.startsWith( marker ) ) {
			return;
		}
		let place = findMissing( $content[ 0 ], 'File:' + decodeURIComponent( hash.slice( marker.length ) ) );
		// In a closed or hidden part of the page: the nearest part that does show
		while ( place && !place.getClientRects().length ) {
			place = place.parentElement;
		}
		if ( place ) {
			place = place.closest( 'figure, .gallerybox, .pi-image' ) || place;
			place.classList.add( 'bw-missing-image' );
			place.scrollIntoView( { block: 'center' } );
		}
	} );

	/* Lists of missing images: images that articles use but the wiki doesn't have.
	   An empty <div class="bw-missing-images" data-count="8"></div> gets a random
	   pick, for the Community Portal. With data-show="all" it gets all of them, a
	   number at a time, with a search field. Each image links to its page, which has
	   the old description and a link to upload it, and to its place in an article. */
	const isImage = ( file ) => /\.(png|jpe?g|gif|svg|webp)$/i.test( file );

	// Parts of the alphabet with about as many images each
	const parts = [ '', 'B', 'Bi', 'C', 'F', 'L', 'P', 'S', 'V', '' ]
		.map( ( start, i, all ) => [ start, all[ i + 1 ] ] ).slice( 0, -1 );

	// The names in one of the wiki's lists, from one name to another. The wiki gives
	// visitors at most 500 at a time. Asking it to continue skips names in the list
	// of used images, so split the part in two until everything fits.
	async function getNames( api, list, prefix, options, from, to ) {
		const query = Object.assign( {
			action: 'query',
			formatversion: 2,
			list: list,
			[ prefix + 'limit' ]: 'max'
		}, options );
		if ( from ) {
			query[ prefix + 'from' ] = from;
		}
		if ( to ) {
			query[ prefix + 'to' ] = to;
		}
		const data = await api.get( query );
		const names = data.query[ list ].map( ( item ) => item.title );
		if ( !data.continue ) {
			return names;
		}
		const sorted = names.map( ( name ) => name.slice( name.indexOf( ':' ) + 1 ) ).sort();
		const middle = sorted[ Math.floor( sorted.length / 2 ) ];
		if ( middle === from || middle === to ) {
			return names;
		}
		return ( await Promise.all( [
			getNames( api, list, prefix, options, from, middle ),
			getNames( api, list, prefix, options, middle, to )
		] ) ).flat();
	}

	// The names of the missing images in one part of the alphabet. Most of them do
	// have a page, with their description from Fandom, so compare with the images
	// and not with the pages.
	async function getMissing( api, [ from, to ] ) {
		const [ used, present ] = await Promise.all( [
			getNames( api, 'allfileusages', 'af', { afunique: true }, from, to ),
			getNames( api, 'allimages', 'ai', { aiprop: '' }, from, to )
		] );
		const images = new Set( present );
		return [ ...new Set( used ) ].filter( ( file ) => isImage( file ) && !images.has( file ) );
	}

	// All missing images, by name. Kept for ten minutes, because it takes about a
	// hundred requests.
	async function getAllMissing( api ) {
		const key = 'bw-missing-images';
		let files = mw.storage.session.getObject( key );
		if ( !files ) {
			files = ( await Promise.all( parts.map( ( part ) => getMissing( api, part ) ) ) ).flat();
			files = [ ...new Set( files ) ].sort( new Intl.Collator( 'en', { numeric: true } ).compare );
			mw.storage.session.setObject( key, files, 600 );
		}
		return files;
	}

	// An article for each of these images, at most 50. Leaves out images that no
	// article uses, that are on Wikimedia Commons ("known"), or that are icons of
	// Template:Games, which are hidden.
	async function getRows( api, files ) {
		const articles = new Map();
		const icons = new Set();
		let next = files.length ? {} : null;
		while ( next ) {
			const data = await api.get( Object.assign( {
				action: 'query',
				formatversion: 2,
				prop: 'fileusage|categories',
				clcategories: 'Category:Template Icons',
				cllimit: 'max',
				funamespace: 0,
				fushow: '!redirect',
				fulimit: 'max',
				titles: files
			}, next ) );
			data.query.pages.forEach( ( page ) => {
				if ( page.categories ) {
					icons.add( page.title );
				}
				if ( page.fileusage && !page.known && !articles.has( page.title ) ) {
					articles.set( page.title, page.fileusage[ 0 ].title );
				}
			} );
			next = data.continue;
		}
		return files.filter( ( file ) => articles.has( file ) && !icons.has( file ) ).map( ( file ) => {
			const name = file.slice( file.indexOf( ':' ) + 1 );
			const article = articles.get( file );
			const page = document.createElement( 'a' );
			page.className = 'new';
			page.href = mw.util.getUrl( file );
			page.textContent = name;
			const place = document.createElement( 'a' );
			place.href = mw.util.getUrl( article ) + '#' + marker + encodeURIComponent( name );
			place.textContent = article;
			const li = document.createElement( 'li' );
			li.append( page, ' in ', place );
			return li;
		} );
	}

	function makeButton( text ) {
		const button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'cdx-button';
		button.textContent = text;
		return button;
	}

	// A random pick from a random part of the alphabet, and a button for another one
	async function showSome( api, box, count ) {
		const ul = document.createElement( 'ul' );
		const button = makeButton( 'Show other images' );
		async function pick() {
			button.disabled = true;
			try {
				const files = await getMissing( api, parts[ Math.floor( Math.random() * parts.length ) ] );
				const some = new Set();
				// More than needed, because getRows leaves some out
				while ( some.size < Math.min( count * 2, 50, files.length ) ) {
					some.add( files[ Math.floor( Math.random() * files.length ) ] );
				}
				ul.replaceChildren( ...( await getRows( api, [ ...some ] ) ).slice( 0, count ) );
			} finally {
				button.disabled = false;
			}
		}
		button.addEventListener( 'click', () => pick().catch( mw.log.warn ) );
		await pick();
		box.replaceChildren( ul, button );
	}

	// All of them, with a search field
	async function showAll( api, box, count ) {
		const files = await getAllMissing( api );
		const search = document.createElement( 'input' );
		search.type = 'search';
		search.className = 'cdx-text-input__input';
		search.placeholder = 'Search by image name';
		search.setAttribute( 'aria-label', search.placeholder );
		const field = document.createElement( 'div' );
		field.className = 'cdx-text-input';
		field.append( search );
		const status = document.createElement( 'p' );
		status.setAttribute( 'role', 'status' );
		const ul = document.createElement( 'ul' );
		const button = makeButton( 'Show more' );
		let matches, next, timer;

		// Add rows until there are enough new ones
		async function more() {
			const current = matches;
			button.disabled = true;
			try {
				let added = 0;
				while ( added < count && next < current.length ) {
					const rows = await getRows( api, current.slice( next, next + 50 ) );
					// Someone searched for something else in the meantime
					if ( current !== matches ) {
						return;
					}
					ul.append( ...rows );
					added += rows.length;
					next += 50;
				}
				status.textContent = ul.children.length ? '' : 'No missing images with this name.';
			} finally {
				if ( current === matches ) {
					button.disabled = false;
					// Not with hidden, which Codex's own display overrules
					button.style.display = next >= matches.length ? 'none' : '';
				}
			}
		}

		function find() {
			const words = search.value.toLowerCase().split( /[\s_]+/ ).filter( Boolean );
			matches = files.filter( ( file ) => words.every( ( word ) => file.toLowerCase().includes( word ) ) );
			next = 0;
			ul.replaceChildren();
			return more();
		}

		button.addEventListener( 'click', () => more().catch( mw.log.warn ) );
		search.addEventListener( 'input', () => {
			clearTimeout( timer );
			timer = setTimeout( () => find().catch( mw.log.warn ), 300 );
		} );
		await find();
		box.replaceChildren( field, status, ul, button );
	}

	mw.hook( 'wikipage.content' ).add( function ( $content ) {
		const box = $content.find( '.bw-missing-images:empty' ).get( 0 );
		if ( !box ) {
			return;
		}
		const show = box.dataset.show === 'all' ? showAll : showSome;
		box.textContent = 'Looking for missing images…';
		mw.loader.using( [ 'mediawiki.api', 'mediawiki.util', 'mediawiki.storage', 'codex-styles' ] ).then( function () {
			return show( new mw.Api(), box, Number( box.dataset.count ) || 8 );
		} ).catch( ( error ) => {
			mw.log.warn( error );
			box.textContent = 'The list could not be loaded. Reload the page to try again.';
		} );
	} );
}() );
