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

	/* The list of missing images on the Community Portal. An empty
	   <div class="bw-missing-images" data-count="8"></div> gets a random pick of
	   images that articles use but the wiki doesn't have, with their caption or
	   description. Each one links to its page, which has the old description and a
	   link to upload it, and to its place in the article. */
	mw.hook( 'wikipage.content' ).add( function ( $content ) {
		const list = $content.find( '.bw-missing-images:empty' ).get( 0 );
		if ( !list ) {
			return;
		}
		const count = Number( list.dataset.count ) || 8;

		function shuffle( items ) {
			for ( let i = items.length - 1; i > 0; i-- ) {
				const j = Math.floor( Math.random() * ( i + 1 ) );
				[ items[ i ], items[ j ] ] = [ items[ j ], items[ i ] ];
			}
			return items;
		}

		function link( href, text ) {
			const a = document.createElement( 'a' );
			a.href = href;
			a.textContent = text;
			return a;
		}

		// MediaWiki keeps this category. It gives at most 500 articles at a time, in
		// alphabetical order. Starting at a random letter, towards the far end, gives
		// every article a chance.
		async function getArticles( api ) {
			const letter = Math.floor( Math.random() * 26 );
			const query = {
				action: 'query',
				formatversion: 2,
				list: 'categorymembers',
				cmtitle: 'Category:Pages with broken file links',
				cmnamespace: 0,
				cmprop: 'title',
				cmlimit: 500
			};
			let data = await api.get( query );
			if ( data.continue ) {
				data = await api.get( Object.assign( query, {
					cmstartsortkeyprefix: String.fromCharCode( 65 + letter ),
					cmdir: letter < 13 ? 'ascending' : 'descending'
				} ) );
			}
			return shuffle( data.query.categorymembers.map( ( page ) => page.title ) );
		}

		// Articles with the images they miss: [ { article, files } ]
		async function getMissing( api, titles ) {
			const used = await api.get( {
				action: 'query',
				formatversion: 2,
				prop: 'images',
				imlimit: 'max',
				titles: titles.slice( 0, 2 * count )
			} );
			const perArticle = shuffle( used.query.pages.map( ( page ) => ( {
				title: page.title,
				files: shuffle( ( page.images || [] ).map( ( file ) => file.title )
					.filter( ( file ) => /\.(png|jpe?g|gif|svg|webp)$/i.test( file ) ) )
			} ) ) );
			// 50 files at a time. The page of a missing image often does exist, with its
			// description from Fandom, so look at the image: without one, the repository
			// is empty. Looking on Wikimedia Commons too would take ten times as long.
			const files = [ ...new Set( perArticle.flatMap( ( page ) => page.files ) ) ];
			const groups = [];
			for ( let i = 0; i < files.length; i += 50 ) {
				groups.push( files.slice( i, i + 50 ) );
			}
			const answers = await Promise.all( groups.map( ( group ) => api.get( {
				action: 'query',
				formatversion: 2,
				prop: 'imageinfo',
				iilocalonly: true,
				titles: group
			} ) ) );
			const missing = new Set( answers.flatMap( ( data ) => data.query.pages )
				.filter( ( page ) => page.imagerepository === '' )
				.map( ( page ) => page.title ) );
			return perArticle.map( ( { title, files } ) => ( {
				article: title,
				files: files.filter( ( file ) => missing.has( file ) )
			} ) ).filter( ( page ) => page.files.length );
		}

		// One missing image that shows in the article, with its caption there. None if
		// they are all on Wikimedia Commons or hidden.
		async function getImage( api, { article, files } ) {
			const data = await api.get( {
				action: 'parse',
				formatversion: 2,
				page: article,
				prop: 'text',
				disablelimitreport: true
			} );
			const page = new DOMParser().parseFromString( data.parse.text, 'text/html' );
			const file = files.find( ( name ) => findMissing( page, name ) );
			if ( !file ) {
				return null;
			}
			const image = findMissing( page, file );
			const box = image.closest( 'figure, .gallerybox, .pi-image' );
			const caption = box && box.querySelector( 'figcaption, .gallerytext, .pi-caption' );
			const text = ( caption || image ).textContent.trim();
			// The file name or the article's title again says nothing new
			const letters = ( string ) => string.replace( /[^\p{L}\p{N}]/gu, '' ).toLowerCase();
			const repeats = [ file, article ].some( ( name ) => letters( name ) === letters( text ) );
			return { file, article, text: repeats ? '' : text };
		}

		// The description on the image's own page, as plain text. Skips notes about
		// folders and files inside the game.
		function readDescription( wikitext ) {
			const field = wikitext.match( /\|\s*description\s*=\s*([^\n]+)/i );
			const summary = wikitext.match( /==\s*(?:Summary|Description)\s*==\s*([^\n]+)/i );
			const text = ( ( field || summary || [] )[ 1 ] || '' )
				.replace( /\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1' )
				.replace( /\{\{.*|<[^>]*>|'{2,}/g, '' )
				.trim();
			return /\s\S+\s/.test( text ) && !/^[=|[]|\.\w{3,4}$|\bfolder$/.test( text ) ? text : '';
		}

		async function fill( api ) {
			const articles = await getArticles( api );
			const pages = articles.length ? await getMissing( api, articles ) : [];
			// A few more than needed, because some have nothing to show
			const found = await Promise.all( pages.slice( 0, count + 4 ).map( ( page ) => getImage( api, page ) ) );
			const images = [ ...new Map( found.filter( Boolean ).map( ( image ) => [ image.file, image ] ) ).values() ]
				.slice( 0, count );

			const unexplained = images.filter( ( image ) => !image.text );
			if ( unexplained.length ) {
				const data = await api.get( {
					action: 'query',
					formatversion: 2,
					prop: 'revisions',
					rvprop: 'content',
					rvslots: 'main',
					titles: unexplained.map( ( image ) => image.file )
				} );
				data.query.pages.filter( ( page ) => page.revisions ).forEach( ( page ) => {
					unexplained.find( ( image ) => image.file === page.title ).text =
						readDescription( page.revisions[ 0 ].slots.main.content );
				} );
			}

			const ul = document.createElement( 'ul' );
			images.forEach( ( { file, article, text } ) => {
				const name = file.slice( file.indexOf( ':' ) + 1 );
				const page = link( mw.util.getUrl( file ), name );
				page.className = 'new';
				const place = link( mw.util.getUrl( article ) + '#' + marker + encodeURIComponent( name ), article );
				const li = document.createElement( 'li' );
				li.append( page, ' in ', place );
				if ( text ) {
					const small = document.createElement( 'div' );
					small.className = 'bw-missing-images__text';
					small.textContent = text;
					li.append( small );
				}
				ul.append( li );
			} );
			list.replaceChildren( images.length ? ul : 'Nothing at the moment.' );
		}

		// If the wiki doesn't answer, the link to the whole category is still there
		mw.loader.using( [ 'mediawiki.api', 'mediawiki.util' ] ).then( function () {
			fill( new mw.Api() ).catch( ( error ) => mw.log.warn( error ) );
		} );
	} );
}() );
