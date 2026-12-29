/* "Update from GitHub" button, for your own User:<name>/common.js on the wiki.

   Compares the files in the GitHub repository with the wiki, shows what is
   different, and saves the pages you tick under your own account. Which file
   belongs to which page is listed in wiki-files.json in the repository.

   It also offers the new introductions in intros/intros.json and the short
   descriptions in intros/descriptions.json. Those replace one paragraph or add
   one line, and leave the rest of the article alone.

   Each page gets a comment in its history that says what changed. It comes from
   changes.json, which .github/list-changes.py makes from the titles of the commits
   and pull requests, and you can change it before you press Update.

   The repository has to be public: the wiki only allows scripts to read GitHub
   through cdn.jsdelivr.net, which serves public repositories only. */
( function () {
	'use strict';

	const repository = 'https://cdn.jsdelivr.net/gh/liarbeast/bioshock-wiki@';
	const longestComment = 500;

	let version;

	async function versionExists( number ) {
		const response = await fetch( `${ repository }wiki-${ number }/wiki-files.json`, { cache: 'no-store' } );
		if ( !response.ok && response.status !== 404 ) {
			throw new Error( `GitHub's files could not be read (${ response.status }).` );
		}
		return response.ok;
	}

	// Every change to main gets a tag: wiki-1, wiki-2 and so on. The newest is found
	// by doubling the number until it doesn't exist, then halving the gap. Reading
	// main itself is not an option, because jsDelivr keeps old copies of it for hours.
	async function findNewestVersion() {
		let newest = 0;
		let missing = 1;
		while ( await versionExists( missing ) ) {
			newest = missing;
			missing *= 2;
		}
		while ( missing - newest > 1 ) {
			const middle = Math.floor( ( newest + missing ) / 2 );
			if ( await versionExists( middle ) ) {
				newest = middle;
			} else {
				missing = middle;
			}
		}
		if ( !newest ) {
			throw new Error( 'No version was found on GitHub.' );
		}
		return newest;
	}

	// The browser would otherwise reuse an answer it got earlier
	async function download( file ) {
		const path = file.split( '/' ).map( encodeURIComponent ).join( '/' );
		const response = await fetch( `${ repository }wiki-${ version }/${ path }`, { cache: 'no-store' } );
		if ( !response.ok ) {
			throw new Error( `GitHub's copy of ${ file } could not be read (${ response.status }).` );
		}
		return response.text();
	}

	// The same clean-up that MediaWiki does when it saves a page
	function clean( text ) {
		return text.replace( /\r\n?/g, '\n' ).normalize( 'NFC' ).trimEnd();
	}

	async function fingerprint( text ) {
		const hash = await crypto.subtle.digest( 'SHA-256', new TextEncoder().encode( text ) );
		return Array.from( new Uint8Array( hash ), ( byte ) => byte.toString( 16 ).padStart( 2, '0' ) ).join( '' ).slice( 0, 16 );
	}

	// What changed since the version on the wiki, newest first
	async function describe( history, revision ) {
		if ( !revision ) {
			return { comment: history[ history.length - 1 ].text };
		}
		const current = await fingerprint( clean( revision.slots.main.content ) );
		const last = history.findIndex( ( { before } ) => before === current );
		// Not a version from GitHub, for example because someone edited the page
		if ( last === -1 ) {
			return { comment: history[ 0 ].text, unsure: true };
		}
		const texts = [ ...new Set( history.slice( 0, last + 1 ).map( ( { text } ) => text ) ) ];
		const ending = '; and earlier changes';
		let comment = texts.join( '; ' );
		while ( comment.length > longestComment && texts.length > 1 ) {
			texts.pop();
			comment = texts.join( '; ' ) + ending;
		}
		return { comment };
	}

	// The article with one paragraph replaced, or unchanged if the old paragraph
	// isn't there: it was replaced before, or someone edited it on the wiki
	async function replaceParagraph( content, { starts, length, sha256, text } ) {
		for ( let at = content.indexOf( starts ); at !== -1; at = content.indexOf( starts, at + 1 ) ) {
			if ( await fingerprint( content.slice( at, at + length ) ) === sha256 ) {
				return content.slice( 0, at ) + text + content.slice( at + length );
			}
		}
		return content;
	}

	// Only for articles without a description, so it never undoes a later edit
	function addDescription( content, description ) {
		return !description || /\{\{\s*SHORTDESC\s*:/i.test( content ) ?
			content :
			`{{SHORTDESC:${ description }}}\n${ content }`;
	}

	async function findArticleChanges( api ) {
		const [ paragraphs, descriptions ] = ( await Promise.all( [
			download( 'intros/intros.json' ),
			download( 'intros/descriptions.json' )
		] ) ).map( ( text ) => JSON.parse( text ) );
		const titles = [ ...new Set( [ ...paragraphs.map( ( { page } ) => page ), ...Object.keys( descriptions ) ] ) ];
		const changes = [];
		for ( let i = 0; i < titles.length; i += 50 ) {
			const result = await api.post( {
				action: 'query',
				prop: 'revisions',
				rvprop: 'ids|timestamp|user|content',
				rvslots: 'main',
				titles: titles.slice( i, i + 50 ),
				formatversion: 2
			} );
			for ( const page of result.query.pages ) {
				const revision = page.revisions && page.revisions[ 0 ];
				if ( !revision ) {
					continue;
				}
				const old = revision.slots.main.content;
				let text = old;
				for ( const paragraph of paragraphs.filter( ( p ) => p.page === page.title ) ) {
					text = await replaceParagraph( text, paragraph );
				}
				const parts = text === old ? [] : [ 'introduction' ];
				const described = addDescription( text, descriptions[ page.title ] );
				if ( described !== text ) {
					parts.push( 'description' );
				}
				if ( parts.length ) {
					const comment = {
						introduction: 'Rewrite the introduction',
						description: 'Add a short description',
						'introduction and description': 'Rewrite the introduction and add a short description'
					}[ parts.join( ' and ' ) ];
					changes.push( { title: page.title, text: described, revision, parts, comment } );
				}
			}
		}
		return changes.sort( ( a, b ) => titles.indexOf( a.title ) - titles.indexOf( b.title ) );
	}

	// Whole files first. A page that is also a file gets its other changes next time
	async function findAllChanges( api ) {
		version = await findNewestVersion();
		const [ files, articles ] = await Promise.all( [ findChanges( api ), findArticleChanges( api ) ] );
		const titles = new Set( files.map( ( change ) => change.title ) );
		return [ ...files, ...articles.filter( ( change ) => !titles.has( change.title ) ) ];
	}

	// Every page whose text on the wiki differs from the file on GitHub
	async function findChanges( api ) {
		const [ files, histories ] = await Promise.all( [
			download( 'wiki-files.json' ).then( ( text ) => Object.entries( JSON.parse( text ) ) ),
			download( 'changes.json' ).then( ( text ) => JSON.parse( text ) )
		] );
		const texts = await Promise.all( files.map( ( [ file ] ) => download( file ) ) );
		const result = await api.post( {
			action: 'query',
			prop: 'revisions',
			rvprop: 'ids|timestamp|user|content',
			rvslots: 'main',
			titles: files.map( ( [ , title ] ) => title ),
			formatversion: 2
		} );
		const pages = new Map( result.query.pages.map( ( page ) => [ page.title, page ] ) );
		const normalized = new Map( ( result.query.normalized || [] ).map( ( n ) => [ n.from, n.to ] ) );

		const changes = files.map( ( [ file, title ], i ) => {
			const page = pages.get( normalized.get( title ) || title );
			if ( !page || page.invalid ) {
				throw new Error( `The wiki doesn't accept the page name "${ title }".` );
			}
			const revision = page.revisions && page.revisions[ 0 ];
			// An empty download is a mistake, never an update
			const text = clean( texts[ i ] );
			if ( !text ) {
				throw new Error( `${ file } is empty on GitHub.` );
			}
			return { file, title: page.title, text, revision };
		} ).filter( ( { text, revision } ) => !revision || clean( revision.slots.main.content ) !== text );
		return Promise.all( changes.map( async ( change ) => (
			{ ...change, ...await describe( histories[ change.file ], change.revision ) }
		) ) );
	}

	function save( api, change, comment ) {
		const params = {
			action: 'edit',
			title: change.title,
			text: change.text,
			summary: comment,
			assertuser: mw.config.get( 'wgUserName' ),
			formatversion: 2
		};
		// Refuse to save if the page was changed since it was compared
		if ( change.revision ) {
			params.baserevid = change.revision.revid;
			params.nocreate = true;
		} else {
			params.createonly = true;
		}
		return api.postWithEditToken( params ).then( ( result ) => {
			if ( result.edit.result !== 'Success' ) {
				throw new Error( 'The wiki refused the edit.' );
			}
		} );
	}

	// mw.Api rejects with ( code, details ), and await only keeps the code
	function errorText( error ) {
		const known = {
			http: 'The wiki could not be reached.',
			editconflict: 'Someone changed this page in the meantime. Open the update window again.',
			assertnameduserfailed: 'You are no longer signed in.',
			assertuserfailed: 'You are no longer signed in.',
			sitecssprotected: 'Your account needs interface administrator rights for this page.',
			sitejsprotected: 'Your account needs interface administrator rights for this page.'
		};
		return error instanceof Error ? error.message : known[ error ] || `The wiki answered "${ error }".`;
	}

	async function showDifference( api, change, $target ) {
		const result = await api.post( {
			action: 'compare',
			fromrev: change.revision.revid,
			toslots: 'main',
			'totext-main': change.text,
			'tocontentmodel-main': change.revision.slots.main.contentmodel,
			prop: 'diff',
			formatversion: 2
		} );
		// The table rows come from the wiki itself, already escaped
		$target.empty().append(
			$( '<table>' ).addClass( 'diff' ).append(
				'<colgroup><col class="diff-marker"><col class="diff-content"><col class="diff-marker"><col class="diff-content"></colgroup>',
				$( '<tbody>' ).html( result.compare.body )
			)
		);
	}

	function openWindow() {
		const api = new mw.Api();
		let rows = [];

		function UpdateDialog() {
			UpdateDialog.super.call( this, { size: 'larger' } );
		}
		OO.inheritClass( UpdateDialog, OO.ui.ProcessDialog );
		UpdateDialog.static.name = 'updateFromGitHub';
		UpdateDialog.static.title = 'Update from GitHub';
		UpdateDialog.static.actions = [
			{ action: 'save', label: 'Update', flags: [ 'primary', 'progressive' ], modes: 'choose' },
			{ label: 'Close', flags: [ 'safe', 'close' ], modes: [ 'choose', 'done' ] }
		];

		UpdateDialog.prototype.initialize = function () {
			UpdateDialog.super.prototype.initialize.call( this );
			this.panel = new OO.ui.PanelLayout( { padded: true, expanded: false } );
			this.$body.append( this.panel.$element );
		};

		UpdateDialog.prototype.getBodyHeight = function () {
			return 480;
		};

		UpdateDialog.prototype.getSetupProcess = function ( data ) {
			return UpdateDialog.super.prototype.getSetupProcess.call( this, data ).next( () => {
				this.actions.setMode( 'done' );
				this.panel.$element.text( 'Comparing GitHub with the wiki…' );
			} );
		};

		UpdateDialog.prototype.getReadyProcess = function ( data ) {
			return UpdateDialog.super.prototype.getReadyProcess.call( this, data ).next( () => {
				findAllChanges( api ).then(
					( changes ) => this.showChanges( changes ),
					( error ) => this.panel.$element.text( errorText( error ) )
				);
			} );
		};

		UpdateDialog.prototype.showChanges = function ( changes ) {
			if ( !changes.length ) {
				this.panel.$element.text( `The wiki is up to date with version ${ version } on GitHub. If you just changed something there, try again in a minute.` );
				return;
			}
			rows = changes.map( ( change ) => {
				const checkbox = new OO.ui.CheckboxInputWidget( { selected: true } );
				const field = new OO.ui.FieldLayout( checkbox, {
					align: 'inline',
					label: change.parts ? `${ change.title } (new ${ change.parts.join( ' and ' ) })` : change.title,
					help: change.revision ?
						`Last changed on the wiki by ${ change.revision.user || 'a hidden user' }, ${ new Date( change.revision.timestamp ).toLocaleString() }` :
						'New page',
					helpInline: true
				} );
				const comment = new OO.ui.TextInputWidget( { value: change.comment, maxLength: longestComment } );
				const commentField = new OO.ui.FieldLayout( comment, {
					align: 'top',
					label: 'Comment in the page history',
					help: change.unsure ? 'The version on the wiki didn\'t come from GitHub, so check that the comment is right.' : '',
					helpInline: true
				} );
				const $row = $( '<div>' ).css( 'margin-bottom', '1em' ).append( field.$element, commentField.$element );
				if ( change.revision ) {
					const $difference = $( '<div>' ).css( 'overflow-x', 'auto' );
					const $details = $( '<details>' ).append( $( '<summary>' ).text( 'Show the difference' ), $difference );
					$details.one( 'toggle', () => {
						$difference.text( 'Loading…' );
						showDifference( api, change, $difference )
							.catch( ( error ) => $difference.text( errorText( error ) ) );
					} );
					$row.append( $details );
				}
				checkbox.on( 'change', () => this.updateSaveButton() );
				return { change, checkbox, comment, field, $row };
			} );
			this.panel.$element.empty().append(
				$( '<p>' ).text( `These pages differ from version ${ version } on GitHub. The ticked ones get GitHub\'s version. Old versions stay in each page's history.` ),
				rows.map( ( row ) => row.$row )
			);
			this.actions.setMode( 'choose' );
			this.updateSaveButton();
		};

		UpdateDialog.prototype.updateSaveButton = function () {
			this.actions.setAbilities( { save: rows.some( ( row ) => row.checkbox.isSelected() ) } );
		};

		// One page at a time, in the order of wiki-files.json: styling before templates
		UpdateDialog.prototype.saveChanges = async function () {
			const chosen = rows.filter( ( row ) => row.checkbox.isSelected() );
			let failed = 0;
			rows.forEach( ( row ) => {
				row.checkbox.setDisabled( true );
				row.comment.setDisabled( true );
			} );
			for ( const row of chosen ) {
				try {
					await save( api, row.change, row.comment.getValue() );
					row.field.setSuccess( [ 'Updated' ] );
				} catch ( error ) {
					failed++;
					row.field.setErrors( [ errorText( error ) ] );
				}
			}
			this.panel.$element.children( 'p' ).first().text(
				`${ chosen.length - failed } of ${ chosen.length } pages updated. New styling can take a few minutes to show.`
			);
			this.actions.setMode( 'done' );
			this.$body.scrollTop( 0 );
		};

		UpdateDialog.prototype.getActionProcess = function ( action ) {
			if ( action === 'save' ) {
				return new OO.ui.Process( () => this.saveChanges() );
			}
			return UpdateDialog.super.prototype.getActionProcess.call( this, action );
		};

		const windowManager = new OO.ui.WindowManager();
		const dialog = new UpdateDialog();
		$( document.body ).append( windowManager.$element );
		windowManager.addWindows( [ dialog ] );
		windowManager.openWindow( dialog ).closed.then( () => windowManager.destroy() );
	}

	mw.loader.using( [ 'mediawiki.util', 'mediawiki.api' ] ).then( () => $.ready ).then( () => {
		const link = mw.util.addPortletLink( 'p-personal', '#', 'Update from GitHub', 'pt-update-from-github' );
		if ( !link ) {
			return;
		}
		link.addEventListener( 'click', ( event ) => {
			event.preventDefault();
			mw.loader.using( [ 'oojs-ui-core', 'oojs-ui-windows', 'mediawiki.diff.styles' ] ).then(
				openWindow,
				() => mw.notify( 'The update window could not be loaded.', { type: 'error' } )
			);
		} );
	} );
}() );
