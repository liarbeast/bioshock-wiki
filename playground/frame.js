// Runs inside each sample page: takes the CSS and the light/dark choice from the playground
addEventListener( 'message', ( e ) => {
	if ( e.source !== parent || !e.data || typeof e.data.css !== 'string' ) {
		return;
	}
	document.getElementById( 'site-css' ).textContent = e.data.css;
	const c = document.documentElement.classList;
	c.toggle( 'skin-theme-clientpref-night', e.data.dark );
	c.toggle( 'skin-theme-clientpref-day', !e.data.dark );
} );
document.addEventListener( 'click', ( e ) => {
	const a = e.target.closest( 'a' );
	if ( !a ) {
		return;
	}
	e.preventDefault();
	const id = a.getAttribute( 'href' ).slice( 1 );
	const target = id && document.getElementById( id );
	if ( target ) {
		target.scrollIntoView();
	}
} );
document.addEventListener( 'submit', ( e ) => e.preventDefault() );
// Close an open menu when clicking elsewhere, as the skin does
document.addEventListener( 'click', ( e ) => {
	document.querySelectorAll( 'details.citizen-dropdown-details[open]' ).forEach( ( d ) => {
		if ( !d.parentElement.contains( e.target ) ) {
			d.open = false;
		}
	} );
} );
parent.postMessage( { ready: true }, '*' );
