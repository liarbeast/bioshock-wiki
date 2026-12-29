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

	// Everything in one of the wiki's lists. The wiki gives at most 500 names at a
	// time, so ask for several parts of the alphabet at once.
	async function getNames( api, list, prefix, options ) {
		const starts = [ '', 'B', 'Bi', 'C', 'F', 'L', 'P', 'S', 'V' ];
		const parts = await Promise.all( starts.map( async ( start, i ) => {
			const query = Object.assign( {
				action: 'query',
				formatversion: 2,
				list: list,
				[ prefix + 'limit' ]: 'max'
			}, options );
			if ( start ) {
				query[ prefix + 'from' ] = start;
			}
			if ( starts[ i + 1 ] ) {
				query[ prefix + 'to' ] = starts[ i + 1 ];
			}
			const names = [];
			let next = {};
			while ( next ) {
				const data = await api.get( Object.assign( {}, query, next ) );
				names.push( ...data.query[ list ].map( ( item ) => item.title ) );
				next = data.continue;
			}
			return names;
		} ) );
		return new Set( parts.flat() );
	}

	// The names of all missing images. Most of them do have a page, with their
	// description from Fandom, so compare with the images and not with the pages.
	async function getMissing( api ) {
		const [ used, present, icons ] = await Promise.all( [
			getNames( api, 'allfileusages', 'af', { afunique: true } ),
			getNames( api, 'allimages', 'ai', { aiprop: '' } ),
			// The icons of Template:Games, which are hidden
			api.get( {
				action: 'query',
				formatversion: 2,
				list: 'categorymembers',
				cmtitle: 'Category:Template Icons',
				cmtype: 'file',
				cmlimit: 'max'
			} )
		] );
		icons.query.categorymembers.forEach( ( icon ) => present.add( icon.title ) );
		return [ ...used ].filter( ( file ) => isImage( file ) && !present.has( file ) );
	}

	// An article for each of these images, at most 50. Leaves out images that no
	// article uses, or that are on Wikimedia Commons ("known").
	async function getRows( api, files ) {
		const articles = new Map();
		let next = files.length ? {} : null;
		while ( next ) {
			const data = await api.get( Object.assign( {
				action: 'query',
				formatversion: 2,
				prop: 'fileusage',
				funamespace: 0,
				fushow: '!redirect',
				fulimit: 'max',
				titles: files
			}, next ) );
			data.query.pages.forEach( ( page ) => {
				if ( page.fileusage && !page.known && !articles.has( page.title ) ) {
					articles.set( page.title, page.fileusage[ 0 ].title );
				}
			} );
			next = data.continue;
		}
		return files.filter( ( file ) => articles.has( file ) ).map( ( file ) => {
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

	// A random pick, and a button for another one
	function showSome( api, box, files, count ) {
		const ul = document.createElement( 'ul' );
		const button = makeButton( 'Show other images' );
		async function pick() {
			button.disabled = true;
			const some = new Set();
			// A few more than needed, because getRows leaves some out
			while ( some.size < Math.min( count + 6, files.length ) ) {
				some.add( files[ Math.floor( Math.random() * files.length ) ] );
			}
			try {
				ul.replaceChildren( ...( await getRows( api, [ ...some ] ) ).slice( 0, count ) );
			} finally {
				button.disabled = false;
			}
		}
		button.addEventListener( 'click', pick );
		return pick().then( () => box.replaceChildren( ul, button ) );
	}

	// All of them, with a search field
	function showAll( api, box, files, count ) {
		const search = document.createElement( 'input' );
		search.type = 'search';
		search.className = 'cdx-text-input__input';
		search.placeholder = 'Search by image name';
		search.setAttribute( 'aria-label', search.placeholder );
		const field = document.createElement( 'div' );
		field.className = 'cdx-text-input';
		field.append( search );
		const total = document.createElement( 'p' );
		total.setAttribute( 'role', 'status' );
		const ul = document.createElement( 'ul' );
		const button = makeButton( 'Show more' );

		files.sort( ( a, b ) => a.localeCompare( b, 'en', { numeric: true } ) );
		let matches, shown, timer;

		async function more() {
			const current = matches;
			button.disabled = true;
			try {
				const rows = await getRows( api, current.slice( shown, shown + count ) );
				// Not if someone searched for something else in the meantime
				if ( current === matches ) {
					ul.append( ...rows );
					shown += count;
				}
			} finally {
				button.disabled = false;
				button.hidden = shown >= matches.length;
			}
		}

		function find() {
			const words = search.value.toLowerCase().split( /[\s_]+/ ).filter( Boolean );
			matches = files.filter( ( file ) => words.every( ( word ) => file.toLowerCase().includes( word ) ) );
			shown = 0;
			total.textContent = matches.length === 1 ? '1 image' : mw.language.convertNumber( matches.length ) + ' images';
			ul.replaceChildren();
			return more();
		}

		search.addEventListener( 'input', () => {
			clearTimeout( timer );
			timer = setTimeout( find, 300 );
		} );
		box.replaceChildren( field, total, ul, button );
		return find();
	}

	mw.hook( 'wikipage.content' ).add( function ( $content ) {
		const box = $content.find( '.bw-missing-images:empty' ).get( 0 );
		if ( !box ) {
			return;
		}
		const all = box.dataset.show === 'all';
		const count = Math.min( Number( box.dataset.count ) || 8, all ? 50 : 40 );
		box.textContent = 'Looking for missing images…';
		mw.loader.using( [ 'mediawiki.api', 'mediawiki.util', 'mediawiki.language', 'codex-styles' ] ).then( async function () {
			const api = new mw.Api();
			const files = await getMissing( api );
			await ( all ? showAll : showSome )( api, box, files, count );
		} ).catch( ( error ) => {
			mw.log.warn( error );
			box.textContent = 'The list could not be loaded. Reload the page to try again.';
		} );
	} );
}() );
