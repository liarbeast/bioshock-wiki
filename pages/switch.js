// The small button that switches a sample page between dark and light mode, the
// buttons of the navigation boxes, and the loading of new CSS while the page is open. Not part of the wiki.
( () => {
	const root = document.documentElement;
	const KEY = 'bw-sample-light';
	let light = false;
	try {
		light = localStorage.getItem( KEY ) === '1';
	} catch ( e ) {}

	const button = document.createElement( 'button' );
	const show = () => {
		root.classList.toggle( 'skin-theme-clientpref-night', !light );
		root.classList.toggle( 'skin-theme-clientpref-day', light );
		button.title = button.ariaLabel = light ? 'Switch to dark mode' : 'Switch to light mode';
	};
	show();

	button.onclick = () => {
		light = !light;
		show();
		try {
			localStorage.setItem( KEY, light ? '1' : '0' );
		} catch ( e ) {}
	};

	// In a shadow root, so that Citizen.css can't change the button
	const holder = document.createElement( 'div' );
	const style = document.createElement( 'style' );
	style.textContent = `
		button { position: fixed; right: 16px; bottom: 16px; z-index: 9999; width: 36px; height: 36px; padding: 0; border: 1px solid #8888; border-radius: 50%; background: none; cursor: pointer; opacity: 0.6; }
		/* A half-filled circle */
		button::before { content: ''; display: block; box-sizing: border-box; width: 16px; height: 16px; margin: auto; border: 1.5px solid #888; border-radius: 50%; background: linear-gradient( 90deg, #888 50%, transparent 50% ); }
		button:hover, button:focus-visible { opacity: 1; }
		/* Keeps clear of the skin's bars on small screens */
		@media ( max-width: 1119px ) { button { bottom: 120px; } }
	`;
	holder.attachShadow( { mode: 'open' } ).append( style, button );
	addEventListener( 'DOMContentLoaded', () => document.body.append( holder ) );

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
