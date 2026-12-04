/* Cookie-Einwilligung + Meta-Pixel (Feriendorf Schwarzholz).
   Das Pixel wird NUR nach aktiver Zustimmung geladen (TTDSG § 25 / DSGVO). */
(function () {
  var PIXEL_ID = '2443000162837323';
  var KEY = 'sh_consent_v1';            // 'all' | 'necessary'

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function loadPixel() {
    if (window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
    var page = document.body.getAttribute('data-page');
    if (page === 'danke') {
      fbq('track', 'Lead', { content_name: 'Daheim im Dorf – Anfrage' });
    } else {
      fbq('track', 'ViewContent', { content_name: 'Daheim im Dorf – Landingpage' });
    }
    // Anruf- und E-Mail-Klicks als Kontakt zählen
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href^="tel:"],a[href^="mailto:"]');
      if (a && window.fbq) fbq('track', 'Contact', { content_name: a.href.indexOf('tel:') === 0 ? 'Telefon' : 'E-Mail' });
    });
  }

  function hideBanner() { var b = document.getElementById('consent'); if (b) b.remove(); }

  function showBanner() {
    if (document.getElementById('consent')) return;
    var d = document.createElement('div');
    d.id = 'consent';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookie-Einstellungen');
    d.innerHTML =
      '<div class="consent-in">' +
        '<p><strong>Ihre Privatsphäre</strong><br>Wir möchten mit dem Meta-Pixel messen, ob unsere Anzeigen auf Facebook und Instagram Menschen zu dieser Seite führen. ' +
        'Dabei werden Daten an Meta (Facebook) übermittelt, auch in die USA. Das geschieht nur, wenn Sie zustimmen. ' +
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
    else if (c !== 'necessary') showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
