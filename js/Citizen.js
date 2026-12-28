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
