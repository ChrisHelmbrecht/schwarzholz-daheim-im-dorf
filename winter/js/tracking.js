/* Winter-Landingpage Feriendorf Schwarzholz
   1) Cookie-Einwilligung + Meta-Pixel (lädt NUR nach Zustimmung, TTDSG § 25 / DSGVO)
   2) Messung im myWinTOP-Buchungsmodul. Das Modul läuft per JavaScript direkt auf
      dieser Seite (kein iFrame), daher sehen wir jeden Schritt bis zur abgeschickten Anfrage:
        Suchen            -> Search
        Details           -> ViewContent
        Anfragen / Buchen -> InitiateCheckout
        Anfrage gesendet  -> Lead
   3) Herkunftsvermerk: An jede Anfrage wird ein kurzer Hinweis angehängt, dass sie über
      diese Landingpage kam (plus utm_campaign). So sieht das Feriendorf die Herkunft auch
      ohne Cookie-Zustimmung. */
(function () {
  var PIXEL_ID = '2443000162837323';
  var KEY = 'sh_consent_v1';
  var CAMPAIGN = 'Winterkampagne 2026/27';

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // UTM-Parameter für den Herkunftsvermerk merken
  var utm = {};
  try {
    var q = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k); });
    if (Object.keys(utm).length) sessionStorage.setItem('sh_utm', JSON.stringify(utm));
    else utm = JSON.parse(sessionStorage.getItem('sh_utm') || '{}');
  } catch (e) {}

  function track(ev, params, custom) {
    if (!window.fbq) return;
    if (custom) fbq('trackCustom', ev, params || {});
    else fbq('track', ev, params || {});
  }

  function loadPixel() {
    if (window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
    fbq('track', 'ViewContent', { content_name: CAMPAIGN + ' – Landingpage' });
  }

  // Klicks auf CTA, Telefon, E-Mail, Hauptseite
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a');
    if (!a) return;
    if (a.href.indexOf('tel:') === 0) track('Contact', { content_name: 'Telefon' });
    else if (a.href.indexOf('mailto:') === 0) track('Contact', { content_name: 'E-Mail' });
    else if (a.getAttribute('data-cta')) track('CTA_Buchen', { position: a.getAttribute('data-cta') }, true);
    else if (a.hostname && a.hostname.indexOf('feriendorf-schwarzholz.de') > -1) track('Hauptseite', { url: a.pathname }, true);
  });

  // ---- myWinTOP-Modul instrumentieren ----
  var leadSent = false;
  function wrap(name, before) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__sh) return false;
    var w = function () { try { before.apply(this, arguments); } catch (e) {} return orig.apply(this, arguments); };
    w.__sh = true;
    window[name] = w;
    return true;
  }
  function instrument() {
    wrap('haussuchedirekt', function () {
      var a = document.getElementById('hausanreise'), b = document.getElementById('hausabreise');
      track('Search', { search_string: (a && a.value) + ' bis ' + (b && b.value) });
    });
    wrap('zimmerdetails', function () { track('ViewContent', { content_name: 'Wohnungsdetails' }); });
    wrap('anfrage', function (katid, katbez) {
      leadSent = false;
      track('InitiateCheckout', { content_name: katbez || 'Anfrage', content_category: 'Anfrage' });
    });
    wrap('buchen', function () { track('InitiateCheckout', { content_name: 'Onlinebuchung', content_category: 'Buchung' }); });
    wrap('anfrageHausSubmit', function () {
      var f = document.getElementById('mywintop-anfrage-bemerkung');
      if (f && f.value.indexOf('[Winter-Landingpage') === -1) {
        var tag = '[Winter-Landingpage feriendorfschwarzholz.de' + (utm.utm_campaign ? ', ' + utm.utm_campaign : '') + (utm.utm_source ? ', ' + utm.utm_source : '') + ']';
        f.value = (f.value ? f.value + '\n\n' : '') + tag;
      }
    });
  }
  // Falls das Modul seine Funktionen neu lädt: vor jedem Klick erneut einhängen
  document.addEventListener('click', instrument, true);
  var tries = 0;
  (function poll() {
    instrument();
    if (typeof window.anfrageHausSubmit === 'function' && window.anfrageHausSubmit.__sh) return;
    if (++tries < 150) setTimeout(poll, 200);
  })();

  // ---- Wohnungsliste nach Sternen sortieren (5 Sterne zuerst) ----
  // Das Modul liefert je Wohnung ein Paar: .hausdetail-kategorie-grid + .mywintop-zimmer-details.
  // Wir sortieren die Paare absteigend nach Sternen, innerhalb gleicher Sterne bleibt die Original-Reihenfolge.
  function starsOf(el) { var h = el.querySelector('h3') || el; var m = h.textContent.match(/(\d)\s*Sterne/); return m ? +m[1] : 0; }
  function sortList() {
    var z = document.getElementById('ggvzzimmerbereich');
    if (!z) return;
    var kids = Array.prototype.slice.call(z.children), pairs = [];
    for (var i = 0; i < kids.length; i++) {
      if (!kids[i].classList.contains('hausdetail-kategorie-grid')) continue;
      var p = [kids[i]];
      if (kids[i + 1] && kids[i + 1].classList.contains('mywintop-zimmer-details')) { p.push(kids[i + 1]); i++; }
      pairs.push({ p: p, s: starsOf(p[0]), o: pairs.length });
    }
    var sorted = pairs.slice().sort(function (a, b) { return b.s - a.s || a.o - b.o; });
    var already = sorted.every(function (x, i) { return x === pairs[i]; });
    if (already) return;
    sorted.forEach(function (x) { x.p.forEach(function (e) { z.appendChild(e); }); });
  }
  var sortTimer;
  function watchList() {
    var root = document.getElementById('mywintop-ausgabe-basis');
    if (!root || !window.MutationObserver) return;
    new MutationObserver(function () { clearTimeout(sortTimer); sortTimer = setTimeout(sortList, 120); })
      .observe(root, { childList: true, subtree: true });
    sortList();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchList);
  else watchList();

  // Das Modul bestätigt eine erfolgreiche Anfrage per alert("vielen Dank für ihre Anfrage").
  // Wir fangen genau diese Meldung ab, zählen sie als Lead und zeigen einen eigenen Dialog.
  var origAlert = window.alert;
  window.alert = function (msg) {
    if (typeof msg === 'string' && /vielen dank f(ü|ue)r ihre anfrage/i.test(msg)) {
      if (!leadSent) {
        leadSent = true;
        track('Lead', { content_name: CAMPAIGN + ' – Anfrage' });
      }
      var t = document.getElementById('thanks');
      if (t) { t.hidden = false; return; }
    }
    return origAlert.apply(window, arguments);
  };

  // ---- Cookie-Banner ----
  function hideBanner() { var b = document.getElementById('consent'); if (b) b.remove(); }
  function showBanner() {
    if (document.getElementById('consent')) return;
    var d = document.createElement('div');
    d.id = 'consent';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookie-Einstellungen');
    d.innerHTML =
      '<div class="consent-in">' +
        '<p><strong>Deine Privatsphäre</strong><br>Wir möchten mit dem Meta-Pixel messen, ob unsere Anzeigen auf Facebook und Instagram Menschen zu dieser Seite führen und ob sie hier eine Anfrage stellen. ' +
        'Dabei werden Daten an Meta (Facebook) übermittelt, auch in die USA. Das geschieht nur, wenn du zustimmst. ' +
        'Mehr in der <a href="https://www.feriendorf-schwarzholz.de/datenschutz" target="_blank" rel="noopener">Datenschutzerklärung</a>.</p>' +
        '<div class="consent-btns">' +
          '<button type="button" class="btn outline" data-c="necessary">Nur notwendige</button>' +
          '<button type="button" class="btn" data-c="all">Zustimmen</button>' +
        '</div>' +
      '</div>';
    d.addEventListener('click', function (ev) {
      var c = ev.target.getAttribute && ev.target.getAttribute('data-c');
      if (!c) return;
      set(c);
      hideBanner();
      if (c === 'all') loadPixel();
    });
    document.body.appendChild(d);
  }
  window.openConsent = function () { showBanner(); return false; };

  function init() {
    var c = get();
    if (c === 'all') loadPixel();
    else if (!c) showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
