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

/* Lists of articles that need work, for the Community Portal. An empty
   <div class="bw-worklist" data-category="Article stubs"></div> gets a random
   pick of the articles in that category, 5 or the number in data-count. With
   data-show="missing-images" it lists images those articles use but the wiki
   doesn't have, with a link to upload each one. */
mw.hook( 'wikipage.content' ).add( function ( $content ) {
	const lists = $content.find( '.bw-worklist:empty' ).get();
	if ( !lists.length ) {
		return;
	}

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

	// The wiki gives at most 500 pages at a time, in alphabetical order. Starting
	// at a random letter, towards the far end, gives every article a chance.
	async function articles( api, category ) {
		const letter = Math.floor( Math.random() * 26 );
		const query = {
			action: 'query',
			formatversion: 2,
			list: 'categorymembers',
			cmtitle: 'Category:' + category,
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

	// At most one image per article: [ file, article ]
	async function missingImages( api, titles, count ) {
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
		const files = shuffle( [ ...new Set( perArticle.flatMap( ( page ) => page.files ) ) ] );
		const missing = new Set();
		let picked = new Map();
		// 50 files at a time takes about two seconds, so stop when there are enough
		for ( let i = 0; i < files.length && picked.size < count; i += 50 ) {
			const data = await api.get( {
				action: 'query',
				formatversion: 2,
				prop: 'imageinfo',
				titles: files.slice( i, i + 50 )
			} );
			// The page of a missing image often does exist, with the description from
			// Fandom. The repository is only empty when there is no image, here or
			// on Wikimedia Commons.
			data.query.pages.filter( ( page ) => page.imagerepository === '' )
				.forEach( ( page ) => missing.add( page.title ) );
			picked = new Map();
			perArticle.forEach( ( page ) => {
				const file = page.files.find( ( name ) => missing.has( name ) && !picked.has( name ) );
				if ( file ) {
					picked.set( file, page.title );
				}
			} );
		}
		return [ ...picked ].slice( 0, count );
	}

	async function fill( api, list ) {
		const count = Number( list.dataset.count ) || 5;
		const titles = await articles( api, list.dataset.category );
		let rows;
		if ( list.dataset.show === 'missing-images' && titles.length ) {
			rows = ( await missingImages( api, titles, count ) ).map( ( [ file, article ] ) => {
				const name = file.slice( file.indexOf( ':' ) + 1 );
				const upload = link( mw.util.getUrl( 'Special:Upload', { wpDestFile: name } ), name );
				upload.className = 'new';
				return [ upload, ' in ', link( mw.util.getUrl( article ), article ) ];
			} );
		} else {
			rows = titles.slice( 0, count ).map( ( title ) => [ link( mw.util.getUrl( title ), title ) ] );
		}
		const ul = document.createElement( 'ul' );
		rows.forEach( ( row ) => {
			const li = document.createElement( 'li' );
			li.append( ...row );
			ul.append( li );
		} );
		list.replaceChildren( rows.length ? ul : 'Nothing at the moment.' );
	}

	// If the wiki doesn't answer, the link to the whole category is still there
	mw.loader.using( [ 'mediawiki.api', 'mediawiki.util' ] ).then( function () {
		const api = new mw.Api();
		lists.forEach( ( list ) => fill( api, list ).catch( ( error ) => mw.log.warn( error ) ) );
	} );
} );
