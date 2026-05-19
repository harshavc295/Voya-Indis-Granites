/* ═══════════════════════════════════════════════════════════════════
   Voya Indis Co. — voya-lightbox.js
   Shared file: include (defer) on every page that has a gallery.
   Replaces the inline VOYA-FIX-START…VOYA-FIX-END <script> block.
   Works for both .auto-gallery-grid pages and gallery.html
   (gallery.html has its own filter/lightbox logic; skip if present).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* gallery.html manages its own lightbox — bail out */
  if (document.getElementById('galleryGrid')) return;

  var lb    = document.getElementById('voyaLB');
  var img   = document.getElementById('voyaLBImg');
  var ctr   = document.getElementById('voyaLBCounter');
  var strip = document.getElementById('voyaLBThumbs');
  if (!lb || !img) return;

  var imgs = [], cur = 0;

  /* ── Inject lightbox HTML if it isn't already in the page ──────── */
  if (!lb) {
    var html = [
      '<div id="voyaLB" class="voya-lb" role="dialog" aria-modal="true" aria-label="Image viewer">',
      '  <div class="voya-lb-counter" id="voyaLBCounter"></div>',
      '  <button class="voya-lb-close" id="voyaLBClose" aria-label="Close">&#x2715;</button>',
      '  <button class="voya-lb-prev"  id="voyaLBPrev"  aria-label="Previous image">&#8249;</button>',
      '  <div class="voya-lb-img-wrap"><img id="voyaLBImg" src="" alt=""/></div>',
      '  <button class="voya-lb-next"  id="voyaLBNext"  aria-label="Next image">&#8250;</button>',
      '  <div class="voya-lb-thumbs"   id="voyaLBThumbs"></div>',
      '</div>'
    ].join('');
    document.body.insertAdjacentHTML('beforeend', html);
    lb    = document.getElementById('voyaLB');
    img   = document.getElementById('voyaLBImg');
    ctr   = document.getElementById('voyaLBCounter');
    strip = document.getElementById('voyaLBThumbs');
  }

  /* ── Collect images and wire click handlers ─────────────────────── */
  function gather() {
    imgs = Array.from(document.querySelectorAll('.auto-gallery-grid img'));
    imgs.forEach(function (im, i) {
      im.parentElement.style.cursor = 'zoom-in';
      im.parentElement.addEventListener('click', function () { openLB(i); });
    });
    buildThumbs();
  }

  function buildThumbs() {
    strip.innerHTML = '';
    imgs.forEach(function (im, i) {
      var t = document.createElement('img');
      t.src = im.src;
      t.alt = im.alt || '';
      t.className = 'voya-lb-thumb';
      t.addEventListener('click', function (e) { e.stopPropagation(); go(i); });
      strip.appendChild(t);
    });
  }

  function openLB(i) {
    cur = i;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    show();
  }
  function closeLB() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
  }
  function go(i)  { cur = i; show(); }
  function prev() { cur = (cur - 1 + imgs.length) % imgs.length; show(); }
  function next() { cur = (cur + 1) % imgs.length; show(); }

  function show() {
    img.classList.add('voya-fade');
    setTimeout(function () {
      img.src = imgs[cur].src;
      img.alt = imgs[cur].alt || '';
      img.classList.remove('voya-fade');
    }, 185);
    if (ctr) ctr.textContent = (cur + 1) + ' / ' + imgs.length;
    var ts = strip.querySelectorAll('.voya-lb-thumb');
    ts.forEach(function (t, i) { t.classList.toggle('active', i === cur); });
    if (ts[cur]) ts[cur].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  function onKey(e) {
    if      (e.key === 'Escape')     closeLB();
    else if (e.key === 'ArrowLeft')  prev();
    else if (e.key === 'ArrowRight') next();
  }

  lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });

  var closeBtn = document.getElementById('voyaLBClose');
  var prevBtn  = document.getElementById('voyaLBPrev');
  var nextBtn  = document.getElementById('voyaLBNext');
  if (closeBtn) closeBtn.addEventListener('click', closeLB);
  if (prevBtn)  prevBtn.addEventListener('click',  function (e) { e.stopPropagation(); prev(); });
  if (nextBtn)  nextBtn.addEventListener('click',  function (e) { e.stopPropagation(); next(); });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', gather);
  } else {
    gather();
  }
})();
