/* ═══════════════════════════════════════════════════════════════════
   Voya Indis Co. — voya-catalog.js  v5.0
   Auto-discovery + Pagination + Lightbox
   Zero hardcoded image arrays — sequential probing via new Image()
   Works on:
     • Product pages  (#productGallery with data-folder / data-basename)
     • gallery.html   (#galleryGrid with filter tabs)
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Config ──────────────────────────────────────────────────────── */
  var PER_PAGE = 12;

  /* Product folder registry — order determines gallery.html display order */
  var PRODUCT_FOLDERS = [
    { key: 'cobblestones', folder: 'cobblestones', basename: 'cobblestones', label: 'Cobblestones'  },
    { key: 'pavingslabs',  folder: 'pavingslabs',  basename: 'pavingslabs',  label: 'Paving Slabs'  },
    { key: 'kerbstones',   folder: 'kerbstones',   basename: 'kerbstones',   label: 'Kerbstones'    },
    { key: 'palisades',    folder: 'palisades',    basename: 'palisades',    label: 'Palisades'     },
    { key: 'graniteslabs', folder: 'graniteslabs', basename: 'graniteslabs', label: 'Granite Slabs' }
  ];

  /* Our Story folder — different naming convention (image1.webp, image2.webp …) */
  var STORY = { key: 'ourstory', folder: 'our-story', basename: 'image', sep: '', label: 'Our Story' };

  /* ── SVG icons ───────────────────────────────────────────────────── */
  var IC = {
    prev:  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="voya-pg-arrow-prev" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    next:  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="voya-pg-arrow-next" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    first: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/></svg>'
  };

  /* ════════════════════════════════════════════════════════════════════
     AUTO-DISCOVERY
     Probes  images/{folder}/{basename}{sep}{n}.webp  (n = 1, 2, 3 …)
     Fires callback(foundSrcs[]) when the first missing image is hit.
     sep = '-'  for product folders  → cobblestones-1.webp
     sep = ''   for our-story folder → image1.webp
     Never includes *-main.webp (those are excluded by the naming rule).
     ════════════════════════════════════════════════════════════════════ */
  function discover(folder, basename, sep, callback) {
    var base  = 'images/' + folder + '/' + basename + (sep === undefined ? '-' : sep);
    var found = [];

    (function probe(n) {
      var im  = new Image();
      var src = base + n + '.webp';
      im.onload  = function () { found.push(src); probe(n + 1); };
      im.onerror = function () { callback(found); };
      im.src = src;
    }(1));
  }

  /* ════════════════════════════════════════════════════════════════════
     PAGINATION WIDGET
     ════════════════════════════════════════════════════════════════════ */
  function makePager() {
    var el = document.createElement('div');
    el.className = 'voya-pagination';
    el.setAttribute('role', 'navigation');
    el.setAttribute('aria-label', 'Gallery pagination');
    el.innerHTML =
      '<button class="voya-pg-first" aria-label="First page">' + IC.first + '\u00a0Page\u00a01</button>' +
      '<div class="voya-pg-divider"></div>' +
      '<button class="voya-pg-btn voya-pg-prev" aria-label="Previous page">' + IC.prev + ' Previous</button>' +
      '<div class="voya-pg-counter" aria-live="polite"></div>' +
      '<button class="voya-pg-btn voya-pg-next" aria-label="Next page">Next ' + IC.next + '</button>';
    return el;
  }

  function syncPager(pager, cur, total) {
    pager.querySelector('.voya-pg-first').disabled = cur === 1;
    pager.querySelector('.voya-pg-prev').disabled  = cur === 1;
    pager.querySelector('.voya-pg-next').disabled  = cur === total;
    pager.querySelector('.voya-pg-counter').innerHTML =
      'Page\u00a0<b>' + cur + '</b>\u00a0of\u00a0<b>' + total + '</b>';
    pager.style.display = total <= 1 ? 'none' : 'flex';
  }

  function scrollToEl(el) {
    var top = el.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  /* ════════════════════════════════════════════════════════════════════
     LIGHTBOX
     getSrcs() — function returning the current visible image array
                 (changes when the gallery page turns or filter changes)
     ════════════════════════════════════════════════════════════════════ */
  function ensureLBHTML() {
    if (document.getElementById('voyaLB')) return;
    document.body.insertAdjacentHTML('beforeend',
      '<div id="voyaLB" class="voya-lb" role="dialog" aria-modal="true" aria-label="Image viewer">' +
        '<div class="voya-lb-counter" id="voyaLBCounter"></div>' +
        '<button class="voya-lb-close" id="voyaLBClose" aria-label="Close">&#x2715;</button>' +
        '<button class="voya-lb-prev"  id="voyaLBPrev"  aria-label="Previous">&#8249;</button>' +
        '<div class="voya-lb-img-wrap"><img id="voyaLBImg" src="" alt=""/></div>' +
        '<button class="voya-lb-next"  id="voyaLBNext"  aria-label="Next">&#8250;</button>' +
        '<div class="voya-lb-thumbs"   id="voyaLBThumbs"></div>' +
      '</div>');
  }

  function makeLightbox(getSrcs) {
    ensureLBHTML();
    var lb    = document.getElementById('voyaLB');
    var lbImg = document.getElementById('voyaLBImg');
    var ctr   = document.getElementById('voyaLBCounter');
    var strip = document.getElementById('voyaLBThumbs');
    var cur   = 0;

    function buildThumbs(srcs) {
      strip.innerHTML = '';
      srcs.forEach(function (src, i) {
        var t = document.createElement('img');
        t.src = src;
        t.className = 'voya-lb-thumb';
        t.addEventListener('click', function (e) { e.stopPropagation(); go(i); });
        strip.appendChild(t);
      });
    }

    function show() {
      var srcs = getSrcs();
      lbImg.classList.add('voya-fade');
      setTimeout(function () { lbImg.src = srcs[cur]; lbImg.classList.remove('voya-fade'); }, 185);
      if (ctr) ctr.textContent = (cur + 1) + ' / ' + srcs.length;
      var ts = strip.querySelectorAll('.voya-lb-thumb');
      ts.forEach(function (t, i) { t.classList.toggle('active', i === cur); });
      if (ts[cur]) ts[cur].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }

    function go(i) { cur = i; show(); }

    function open(idx) {
      cur = idx;
      buildThumbs(getSrcs());
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', onKey);
      show();
    }

    function close() {
      lb.classList.remove('open');
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
      var srcs = getSrcs();
      if (e.key === 'Escape')          close();
      else if (e.key === 'ArrowLeft')  { cur = (cur - 1 + srcs.length) % srcs.length; show(); }
      else if (e.key === 'ArrowRight') { cur = (cur + 1) % srcs.length; show(); }
    }

    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });

    document.getElementById('voyaLBClose').addEventListener('click', close);
    document.getElementById('voyaLBPrev').addEventListener('click', function (e) {
      e.stopPropagation();
      var s = getSrcs(); cur = (cur - 1 + s.length) % s.length; show();
    });
    document.getElementById('voyaLBNext').addEventListener('click', function (e) {
      e.stopPropagation();
      var s = getSrcs(); cur = (cur + 1) % s.length; show();
    });

    return { open: open };
  }

  /* ════════════════════════════════════════════════════════════════════
     PRODUCT PAGE
     Looks for: <div id="productGallery"
                     data-folder="cobblestones"
                     data-basename="cobblestones">
     Auto-discovers images, renders grid, adds pagination + lightbox.
     Adding a new numbered image to the folder → appears automatically.
     ════════════════════════════════════════════════════════════════════ */
  function initProduct() {
    var grid = document.getElementById('productGallery');
    if (!grid) return;

    var folder   = grid.getAttribute('data-folder')   || '';
    var basename = grid.getAttribute('data-basename') || folder;
    if (!folder) return;

    /* Loading state */
    grid.innerHTML =
      '<div style="grid-column:1/-1;padding:52px;text-align:center;' +
      'color:var(--muted,#8a8078);font-size:0.78rem;letter-spacing:0.14em">' +
      'Loading gallery\u2026</div>';

    discover(folder, basename, '-', function (srcs) {
      grid.innerHTML = '';
      if (!srcs.length) return;

      /* Render all items (pagination will hide/show) */
      srcs.forEach(function (src, i) {
        var wrap = document.createElement('div');
        var img  = document.createElement('img');
        img.src     = src;
        img.alt     = basename.replace(/-/g, ' ') + ' ' + (i + 1);
        img.loading = i < 8 ? 'eager' : 'lazy';
        wrap.appendChild(img);
        grid.appendChild(wrap);
      });

      var items      = Array.from(grid.querySelectorAll(':scope > div'));
      var curPage    = 1;
      var totalPages = Math.ceil(srcs.length / PER_PAGE);

      /* Insert pager + info inside a stone-background wrapper so there
         is no white stripe between the gallery section and specs section */
      var galSection = grid.closest('.gallery-section') || grid.closest('section') || grid.parentElement;
      var pgWrap = document.createElement('div');
      pgWrap.className = 'voya-product-pg-wrap';
      var pager = makePager();
      var info  = document.createElement('p');
      info.className = 'voya-pg-info';
      pgWrap.appendChild(pager);
      pgWrap.appendChild(info);
      galSection.insertAdjacentElement('afterend', pgWrap);

      function renderPage(page) {
        curPage = page;
        var start = (page - 1) * PER_PAGE;
        var end   = start + PER_PAGE;
        items.forEach(function (it, i) {
          it.classList.toggle('catalog-hidden', i < start || i >= end);
        });
        syncPager(pager, page, totalPages);
        var s = start + 1;
        var e = Math.min(end, srcs.length);
        info.textContent = 'Showing ' + s + '\u2013' + e + ' of ' + srcs.length + ' photos';
        info.style.display = totalPages <= 1 ? 'none' : '';
      }

      pager.querySelector('.voya-pg-first').addEventListener('click', function () { renderPage(1); scrollToEl(grid); });
      pager.querySelector('.voya-pg-prev').addEventListener('click', function () {
        if (curPage > 1) { renderPage(curPage - 1); scrollToEl(grid); }
      });
      pager.querySelector('.voya-pg-next').addEventListener('click', function () {
        if (curPage < totalPages) { renderPage(curPage + 1); scrollToEl(grid); }
      });

      /* Keyboard pagination (only when lightbox is closed) */
      document.addEventListener('keydown', function (e) {
        if (document.querySelector('.voya-lb.open')) return;
        if (e.key === 'ArrowRight' && curPage < totalPages) { renderPage(curPage + 1); scrollToEl(grid); }
        if (e.key === 'ArrowLeft'  && curPage > 1)          { renderPage(curPage - 1); scrollToEl(grid); }
      });

      renderPage(1);

      /* Lightbox — always operates over the FULL srcs array,
         so navigation works across page boundaries */
      var lb = makeLightbox(function () { return srcs; });
      items.forEach(function (wrap, i) {
        wrap.style.cursor = 'zoom-in';
        wrap.addEventListener('click', function () { lb.open(i); });
      });
    });
  }

  /* ════════════════════════════════════════════════════════════════════
     GALLERY PAGE
     Discovers all product folders + our-story in parallel,
     then renders with filter tabs and per-page lightbox.
     ════════════════════════════════════════════════════════════════════ */
  function initGallery() {
    var galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    /* Bank: key → [{src, category, label}] */
    var bank      = {};
    var remaining = PRODUCT_FOLDERS.length + 1; /* +1 for story */

    function oneDone() {
      remaining--;
      if (remaining === 0) onAllReady();
    }

    PRODUCT_FOLDERS.forEach(function (cfg) {
      discover(cfg.folder, cfg.basename, '-', function (srcs) {
        bank[cfg.key] = srcs.map(function (s) {
          return { src: s, category: cfg.key, label: cfg.label };
        });
        oneDone();
      });
    });

    discover(STORY.folder, STORY.basename, STORY.sep, function (srcs) {
      bank[STORY.key] = srcs.map(function (s) {
        return { src: s, category: STORY.key, label: STORY.label };
      });
      oneDone();
    });

    /* ── State ───────────────────────────────────────────────────── */
    var allItems = [];   /* all discovered items in display order */
    var visible  = [];   /* currently filtered subset */
    var lbSrcs   = [];   /* images on the current rendered page */
    var curPage  = 1;
    var totalPg  = 1;

    /* Insert pager + info after the gallery section */
    var section = galleryGrid.closest('section') || galleryGrid.parentElement;
    var pager   = makePager();
    var info    = document.createElement('p');
    info.className = 'voya-pg-info';
    section.insertAdjacentElement('afterend', pager);
    pager.insertAdjacentElement('afterend', info);
    pager.style.display = 'none';

    pager.querySelector('.voya-pg-first').addEventListener('click', function () { goPage(1); scrollToEl(galleryGrid); });
    pager.querySelector('.voya-pg-prev').addEventListener('click', function () {
      if (curPage > 1) { goPage(curPage - 1); scrollToEl(galleryGrid); }
    });
    pager.querySelector('.voya-pg-next').addEventListener('click', function () {
      if (curPage < totalPg) { goPage(curPage + 1); scrollToEl(galleryGrid); }
    });

    /* Lightbox — over current page images */
    var lb = makeLightbox(function () { return lbSrcs; });

    /* ── Render current page ─────────────────────────────────────── */
    function renderPage() {
      var emptyEl = document.getElementById('galleryEmpty');

      /* Wipe grid (keep #galleryEmpty as last child) */
      galleryGrid.innerHTML = '';
      if (emptyEl) galleryGrid.appendChild(emptyEl);

      if (visible.length === 0) {
        if (emptyEl) emptyEl.classList.add('visible');
        pager.style.display = 'none';
        info.style.display  = 'none';
        return;
      }
      if (emptyEl) emptyEl.classList.remove('visible');

      var start     = (curPage - 1) * PER_PAGE;
      var pageItems = visible.slice(start, start + PER_PAGE);
      lbSrcs = pageItems.map(function (it) { return it.src; });

      pageItems.forEach(function (it, idx) {
        var wrap = document.createElement('div');
        wrap.className = 'gallery-item';
        wrap.setAttribute('data-category', it.category);
        wrap.style.cursor = 'zoom-in';

        var img = document.createElement('img');
        img.src     = it.src;
        img.alt     = it.label + ' \u2014 Voya Indis';
        img.loading = idx < 8 ? 'eager' : 'lazy';

        var ov = document.createElement('div');
        ov.className = 'gallery-item-overlay';
        ov.innerHTML = '<span class="gallery-item-label">' + it.label + '</span>';

        wrap.appendChild(img);
        wrap.appendChild(ov);
        galleryGrid.appendChild(wrap);
        wrap.addEventListener('click', function () { lb.open(idx); });
      });

      syncPager(pager, curPage, totalPg);
      var s = start + 1;
      var e = Math.min(start + PER_PAGE, visible.length);
      info.textContent = 'Showing ' + s + '\u2013' + e + ' of ' + visible.length + ' photos';
      info.style.display = totalPg <= 1 ? 'none' : '';
    }

    /* ── Apply filter ────────────────────────────────────────────── */
    function applyFilter(filter) {
      visible = filter === 'all'
        ? allItems.slice()
        : allItems.filter(function (it) { return it.category === filter; });
      totalPg = Math.max(1, Math.ceil(visible.length / PER_PAGE));
      curPage = 1;
      renderPage();
    }

    function goPage(pg) { curPage = pg; renderPage(); }

    /* ── Wire filter buttons ─────────────────────────────────────── */
    document.querySelectorAll('.filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        applyFilter(btn.getAttribute('data-filter'));
      });
    });

    /* ── Called when all discoveries complete ────────────────────── */
    function onAllReady() {
      /* Build ordered allItems */
      allItems = [];
      PRODUCT_FOLDERS.forEach(function (cfg) {
        (bank[cfg.key] || []).forEach(function (it) { allItems.push(it); });
      });
      (bank[STORY.key] || []).forEach(function (it) { allItems.push(it); });

      var storyCount = (bank[STORY.key] || []).length;

      /* Update filter button counts */
      var counts = { all: allItems.length };
      PRODUCT_FOLDERS.forEach(function (cfg) { counts[cfg.key] = (bank[cfg.key] || []).length; });
      counts[STORY.key] = storyCount;

      document.querySelectorAll('.filter-btn').forEach(function (btn) {
        var filter  = btn.getAttribute('data-filter');
        var countEl = btn.querySelector('.filter-count');
        if (countEl && counts[filter] !== undefined) {
          countEl.textContent = counts[filter];
        }
      });

      /* Show Our Story tab only if images exist */
      var storyBtn = document.querySelector('.filter-btn[data-filter="ourstory"]');
      if (storyBtn) storyBtn.style.display = storyCount > 0 ? '' : 'none';

      /* Update hero count line */
      var heroCount = document.getElementById('heroCount');
      if (heroCount) {
        var cats = PRODUCT_FOLDERS.length + (storyCount > 0 ? 1 : 0);
        heroCount.textContent =
          allItems.length + ' photos across ' + cats + ' product categories';
      }

      /* Initial render */
      applyFilter('all');
    }
  }

  /* ── Entry point ─────────────────────────────────────────────────── */
  function run() {
    if (document.getElementById('galleryGrid')) {
      initGallery();
    } else {
      initProduct();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }

}());
