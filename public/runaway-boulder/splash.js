/* The studio card, over the loading screen. Load it first. RBSplash.done resolves when it has had its moment, or at a tap.
   Set window.RB_NO_SPLASH = 1 before it to leave it out (tests). */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches, go, over = false;
  window.RBSplash = { done: new Promise(function (r) { go = r; }), skip: end };
  if (window.RB_NO_SPLASH) return go();
  var css = '#rbsplash{position:fixed;inset:0;z-index:95;background:#120b0a;display:grid;place-content:center;justify-items:center;transition:opacity .45s;cursor:pointer;-webkit-user-select:none;user-select:none}' +
    '#rbsplash.off{opacity:0;pointer-events:none}#rbsplash img{display:block;width:min(66vw,96vh,620px)}' +
    (calm ? '' : '@keyframes rbsA{from{opacity:0;transform:scale(.965)}}#rbsplash img{animation:rbsA .8s ease-out both}');
  var s = document.createElement('style'), e = document.createElement('div'); s.textContent = css;
  e.id = 'rbsplash'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'Shimstock Studios');
  function end() { if (over) return; over = true; e.classList.add('off'); go(); setTimeout(function () { e.remove(); s.remove(); }, 500); }
  document.documentElement.append(s, e);
  e.addEventListener('pointerdown', end);
  // the time counts from when the logo is really on screen; a logo that never comes doesn't hold the game up
  var img = new Image(), t = setTimeout(end, 4000); img.alt = '';
  img.onload = function () { if (over) return; e.append(img); clearTimeout(t); setTimeout(end, 2400); };
  img.onerror = end; img.src = (window.RB_META_ART || 'art/') + 'logo_shimstock.webp';
})();
