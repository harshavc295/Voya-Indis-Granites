/* ═══════════════════════════════════════════════════════════════════
   Voya Indis Co. — voya-partials.js  v1.0
   Runtime injection of shared nav / mobile menu / footer / WhatsApp
   float button — same pattern as voya-catalog.js.

   Each page keeps small placeholder elements:
     <div id="voya-nav"></div>        (only on the 10 "inner" pages —
                                        index.html keeps its own nav,
                                        which has different scroll/
                                        transparency behaviour tied to
                                        its full-bleed hero image)
     <div id="voya-footer"></div>     (every page)
     <div id="voya-wa-float"></div>   (every page)

   Active nav-link highlighting is driven by a data attribute on <body>:
     <body data-nav-active="products">   -> highlights the Products link
     <body data-nav-active="about">      -> highlights About
     <body data-nav-active="gallery">    -> highlights Gallery
   (omit the attribute — e.g. on index.html — for no highlighting)

   Adding this file to a page with none of the above placeholders is a
   harmless no-op (each injector checks its target exists first).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var WA_HREF =
    'https://wa.me/916305543139?text=Hi%20Voya%20Indis%2C%20I%20am%20' +
    'interested%20in%20your%20granite%20products.%20Please%20share%20' +
    'more%20details.';

  var NAV_HTML =
    '<nav aria-label="Primary navigation">' +
      '<a href="index.html" class="logo-wrap"><img src="images/Background/logo.webp" class="nav-logo" alt="Voya Indis Co."/></a>' +
      '<ul>' +
        '<li><a href="index.html" data-nav="home">Home</a></li>' +
        '<li><a href="about.html" data-nav="about">About</a></li>' +
        '<li class="nav-dropdown">' +
          '<a href="index.html#products" class="nav-dropdown-toggle" data-nav="products">Products <span class="nav-arrow"></span></a>' +
          '<div class="nav-dropdown-menu">' +
            '<a href="paving-stones.html">Paving Stones</a>' +
            '<a href="kerbs-borders.html">Kerbs &amp; Borders</a>' +
            '<a href="granite-slabs-tiles.html">Granite Slabs &amp; Tiles</a>' +
          '</div>' +
        '</li>' +
        '<li><a href="index.html#services">Services</a></li>' +
        '<li><a href="gallery.html" data-nav="gallery">Gallery</a></li>' +
        '<li><a href="Voya-Indis-Brochure.pdf" download="Voya-Indis-Brochure.pdf" class="nav-brochure"><svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Brochure</a></li>' +
        '<li><a href="index.html#contact" class="nav-cta">Enquire Now</a></li>' +
      '</ul>' +
      '<button type="button" class="nav-hamburger" id="navHamburger" aria-label="Toggle menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
    '</nav>' +
    '<div class="nav-mobile-menu" id="navMobileMenu">' +
      '<a href="index.html" data-nav="home">Home</a>' +
      '<a href="about.html" data-nav="about">About Us</a>' +
      '<a href="paving-stones.html">Paving Stones</a>' +
      '<a href="kerbs-borders.html">Kerbs &amp; Borders</a>' +
      '<a href="granite-slabs-tiles.html">Granite Slabs &amp; Tiles</a>' +
      '<a href="index.html#services">Services</a>' +
      '<a href="gallery.html" data-nav="gallery">Gallery</a>' +
      '<a href="Voya-Indis-Brochure.pdf" download="Voya-Indis-Brochure.pdf">Download Brochure</a>' +
      '<a href="index.html#contact" class="nav-cta">Enquire Now</a>' +
    '</div>';

  var WA_HTML =
    '<a href="' + WA_HREF + '" target="_blank" rel="noopener noreferrer" class="wa-float" aria-label="Chat with us on WhatsApp">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" width="28" height="28"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>' +
      '<span class="wa-tooltip">Chat with us</span>' +
    '</a>';

  var FOOTER_HTML =
    '<footer class="vf3">' +
      '<div class="vf3-bg"></div><div class="vf3-vignette"></div><div class="vf3-topline"></div>' +
      '<div class="vf3-main"><div class="vf3-grid">' +
        '<div class="vf3-brand">' +
          '<img src="images/Background/logo.webp" class="vf3-logo" alt="Voya Indis Co." loading="lazy" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'block\';"/>' +
          '<span class="vf3-wordmark-fb">Voya Indis &amp; Co.</span>' +
          '<div class="vf3-tagrow"><span class="vf3-tagline-rule"></span><span class="vf3-tagline">Granite Exports</span><span class="vf3-tagline-rule"></span></div>' +
          '<p class="vf3-desc">Premium granite export company based in Anantapur, Andhra Pradesh — supplying the world\'s finest natural stone to buyers across Europe, the Middle East and the USA.</p>' +
          '<span class="vf3-addr-label"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg> Head Office</span>' +
          '<p class="vf3-addr">Door No. 2-498, 4th Road,<br>Anantapur, Andhra Pradesh,<br>India — 515001</p>' +
        '</div>' +
        '<div class="vf3-divider"></div>' +
        '<div class="vf3-col"><span class="vf3-col-head">Company</span><ul><li><a href="about.html">About Us</a></li><li><a href="gallery.html">Photo Gallery</a></li><li><a href="index.html#services">Our Services</a></li><li><a href="index.html#contact">Get in Touch</a></li></ul></div>' +
        '<div class="vf3-divider"></div>' +
        '<div class="vf3-col"><span class="vf3-col-head">Products</span><ul><li><a href="paving-stones.html">Paving Stones</a></li><li><a href="cobblestones.html">Cobblestones</a></li><li><a href="kerbs-borders.html">Kerbs &amp; Borders</a></li><li><a href="graniteslabs.html">Granite Slabs</a></li><li><a href="granite-slabs-tiles.html">Granite Tiles</a></li></ul></div>' +
        '<div class="vf3-divider"></div>' +
        '<div class="vf3-col">' +
          '<span class="vf3-col-head">Contact</span>' +
          '<div class="vf3-citem"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;color:#c9a55a"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg><a href="mailto:voyaindisgranites@gmail.com" target="_blank" rel="noopener noreferrer">voyaindisgranites@gmail.com</a></div>' +
          '<div class="vf3-citem"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;color:#c9a55a"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.41a2 2 0 0 1 1.95-2.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.96a16 16 0 0 0 6.29 6.29l1.8-1.8a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg><a href="tel:+918971591295">+91 89715 91295</a></div>' +
          '<div class="vf3-citem"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;color:#c9a55a"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.41a2 2 0 0 1 1.95-2.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.96a16 16 0 0 0 6.29 6.29l1.8-1.8a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg><a href="tel:+916305543139">+91 63055 43139</a></div>' +
          '<a href="' + WA_HREF + '" target="_blank" rel="noopener noreferrer" class="vf3-wa-btn"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true" style="flex-shrink:0"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg> WhatsApp Us</a>' +
          '<span class="vf3-follow-label">Connect With Us</span>' +
          '<div class="vf3-socials">' +
            '<a href="https://www.linkedin.com/company/voyaindis-granites/" class="vf3-soc" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg></a>' +
            '<a href="https://www.instagram.com/voyaindis_granites/" class="vf3-soc" aria-label="Instagram" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></a>' +
            '<a href="https://www.facebook.com/Voyaindis-Granites" class="vf3-soc" aria-label="Facebook" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>' +
            '<a href="https://x.com/voyaindis" class="vf3-soc" aria-label="Twitter / X" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>' +
            '<a href="mailto:voyaindisgranites@gmail.com" class="vf3-soc" aria-label="Send Email" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></a>' +
          '</div>' +
        '</div>' +
      '</div></div>' +
      '<div class="vf3-bottom">' +
        '<div class="vf3-bcell"><p class="vf3-copy">© <b>Voya Indis Co.</b> All rights reserved.</p></div>' +
        '<div class="vf3-sep"></div>' +
        '<div class="vf3-bcell"><div class="vf3-global"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> Global Granite Exporters</div></div>' +
        '<div class="vf3-sep"></div>' +
        '<div class="vf3-bcell"><a href="#" class="vf3-totop" onclick="window.scrollTo({top:0,behavior:\'smooth\'});return false;" aria-label="Back to top"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg> Back to Top</a></div>' +
      '</div>' +
    '</footer>';

  function injectNav() {
    var target = document.getElementById('voya-nav');
    if (!target) return;
    target.outerHTML = NAV_HTML;

    var btn = document.getElementById('navHamburger');
    var menu = document.getElementById('navMobileMenu');
    if (btn && menu) {
      btn.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        btn.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open);
      });
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          menu.classList.remove('open');
          btn.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('click', function (e) {
        if (!menu.contains(e.target) && !btn.contains(e.target)) {
          menu.classList.remove('open');
          btn.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    var activeKey = document.body.getAttribute('data-nav-active');
    if (activeKey) {
      document.querySelectorAll('[data-nav="' + activeKey + '"]').forEach(function (a) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      });
    }
  }

  function injectFooter() {
    var target = document.getElementById('voya-footer');
    if (!target) return;
    target.outerHTML = FOOTER_HTML;
  }

  function injectWaFloat() {
    var target = document.getElementById('voya-wa-float');
    if (!target) return;
    target.outerHTML = WA_HTML;
  }

  function run() {
    injectNav();
    injectFooter();
    injectWaFloat();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
}());
