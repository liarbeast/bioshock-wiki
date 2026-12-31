// For the sample pages: the buttons of the navigation boxes, and the loading of new
// CSS while the page is open. Not part of the wiki.
( () => {
	// The Expand and Collapse buttons of the navigation boxes, as the wiki's script does it
	addEventListener( 'click', ( event ) => {
		const toggle = event.target.closest( '.mw-collapsible-toggle' );
		if ( toggle ) {
			const closed = toggle.parentElement.classList.toggle( 'mw-collapsed' );
			toggle.ariaExpanded = !closed;
			toggle.firstElementChild.textContent = closed ? 'Expand' : 'Collapse';
			const content = toggle.parentElement.querySelector( '.mw-collapsible-content' );
			if ( closed ) {
				content.setAttribute( 'hidden', 'onbeforematch' in document.body ? 'until-found' : 'hidden' );
			} else {
				content.removeAttribute( 'hidden' );
			}
		}
	} );

	// An opened file can't check whether Citizen.css changed. So whoever edits it for you
	// also puts a new number in version.js, and the CSS is then loaded again.
	// Without that file, reload the page yourself.
	let version;
	const look = () => new Promise( ( done, fail ) => {
		const script = document.createElement( 'script' );
		script.src = 'version.js?' + Date.now();
		script.onload = done;
		script.onerror = fail;
		document.head.append( script );
		script.remove();
	} );
	const check = async () => {
		if ( !document.hidden ) {
			await look().catch( () => {} );
			if ( window.bwVersion !== version ) {
				version = window.bwVersion;
				// The old version stays until the new one is there
				const old = document.querySelector( 'link[href*="Citizen.css"]' ), link = old.cloneNode();
				link.href = '../css/Citizen.css?' + version;
				link.onload = () => old.remove();
				old.after( link );
			}
		}
		setTimeout( check, 1000 );
	};
	look().then( () => {
		version = window.bwVersion;
		check();
	} ).catch( () => {} );
} )();
