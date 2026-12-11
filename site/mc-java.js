/* ============================================================
   mc-java.js -- the Minecraft section's behaviour
   ============================================================
   Split out of the seven mc-java-*.html pages' inline <script> blocks.

   The pages shared far more than they differed: an identical opening run of
   six statements (normalizer, sidebar, secondary top bar, help popup, page
   load, search) and an identical closing run (more-menu, bottom nav, active-nav
   highlighting, nav render). Those are emitted once, first and last, so every
   page keeps the head -> middle -> tail order it had inline.

   Anything in between belongs to one page, or to a couple of pages that share a
   feature. Those statements are wrapped in mcOn(...) guards, because they touch
   elements that only exist on their own page. Function and variable
   declarations are never guarded -- the markup's inline onclick="" handlers
   resolve against the global scope, so they have to stay there.
   ============================================================ */

/* Which Minecraft page is this? Set from the body class the pages carry
   (mc-home, mc-worlds, ...), which is also what mc-java.css keys its
   page-specific overrides off. */
var MC_PAGE = (function () {
  var m = document.body.className.match(/\bmc-(home|worlds|seeds|rp|mods|shaders|commands)\b/);
  return m ? m[1] : '';
})();

/* mcOn('worlds', 'rp') -- true when this page is one of the named ones. */
function mcOn() {
  for (var i = 0; i < arguments.length; i++) {
    if (arguments[i] === MC_PAGE) return true;
  }
  return false;
}


/* ===== SHARED: opening run (all seven pages) ===== */

// ── NORMALIZER ──

// ── SIDEBAR ──

document.addEventListener('DOMContentLoaded', () => {
  const header = document.querySelector('.triple-a-header');
  const list = document.getElementById('triple-a-list');
  header.classList.add('open');
  list.style.display = 'flex';
});

// ── SECONDARY TOP BAR ──
document.querySelector('.secondary-top-bar').addEventListener('click', () => {
  document.querySelector('.coc-main').scrollTo({ top: 0, behavior: 'smooth' });
});

// ── HELP POPUP ──


// ── PAGE LOAD ──
window.addEventListener("load", () => { document.documentElement.classList.add("loaded"); });

/* ===== PAGE FEATURES ===== */

/* ── HERO TAGLINE: at most two lines on phones ──
   The taglines run from ~70 to ~135 characters depending on the page, so a
   single clamp() can't hold all of them to two lines -- a size that fits
   Worlds leaves Commands tiny. This starts at the CSS size and steps down
   only as far as each page actually needs, then stops.

   Desktop is untouched: the inline size is cleared above 970px so the
   stylesheet stays in charge there. */
(function mcFitHeroTagline() {
  var el = document.querySelector('.hero-section.hero-v2 .hero-tagline');
  if (!el) return;

  var MAX_LINES = 2;
  var START = 13;    // matches the mobile rule in mc-java.css
  var FLOOR = 9.5;   // below this it stops being readable; clip instead
  var STEP = 0.25;

  function fit() {
    if (window.innerWidth > 970) { el.style.fontSize = ''; el.style.maxHeight = ''; return; }
    var size = START;
    el.style.maxHeight = '';
    el.style.fontSize = size + 'px';
    while (size > FLOOR) {
      var lh = parseFloat(getComputedStyle(el).lineHeight);
      if (!lh) break;                                   // no usable metric, leave it
      if (el.scrollHeight <= lh * MAX_LINES + 1) break; // fits
      size -= STEP;
      el.style.fontSize = size + 'px';
    }
    // Hard guarantee: even at the floor, never render more than two lines.
    var lh2 = parseFloat(getComputedStyle(el).lineHeight);
    if (lh2) el.style.maxHeight = (lh2 * MAX_LINES) + 'px';
    el.style.overflow = 'hidden';
  }

  fit();
  // Web fonts change the metrics after first paint, so measure again once
  // they land -- otherwise the fit is computed against the fallback face.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fit, 120); });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 160); });
})();



// Runs on all seven pages now, not just Discover: every mc-java-* page is a
// Java Edition page, so the live release/snapshot applies to each of them, and
// they all carry the hero's version pills since the hero-v2 rollout. The IIFE
// already bails out on its own if the pills are not in the markup.
{
  // ── HERO VERSION STRIP (official Mojang piston-meta) ──
  (function () {
    const relVersionEl = document.getElementById('hvs-release-version');
    const relUpdatedEl = document.getElementById('hvs-release-updated');
    const snapVersionEl = document.getElementById('hvs-snapshot-version');
    const snapUpdatedEl = document.getElementById('hvs-snapshot-updated');
    if (!relVersionEl) return;

    function timeAgo(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d)) return '';
      const days = Math.floor((Date.now() - d.getTime()) / 86400000);
      if (days <= 0) return 'today';
      if (days === 1) return '1 day ago';
      return days + ' days ago';
    }

    // Compact form for phones -- the same wording the sidebar's version row
    // already uses (see mcInitSidebarVersion), so the two agree on screen.
    function timeAgoShort(iso) {
      if (!iso) return '';
      const d = new Date(iso);
      if (isNaN(d)) return '';
      const days = Math.floor((Date.now() - d.getTime()) / 86400000);
      if (days <= 0) return 'today';
      if (days === 1) return '1d';
      return days + 'd';
    }

    // Both forms are rendered and CSS shows one. Choosing in JS would need a
    // resize listener to stay correct when the phone rotates, and the strings
    // are short enough that shipping both costs nothing. The values are built
    // here from a number and fixed words, so there is nothing to escape.
    function updatedMarkup(iso) {
      const long = timeAgo(iso);
      if (!long) return '';
      return '<span class="hlu-long">updated ' + long + '</span>' +
             '<span class="hlu-short">' + timeAgoShort(iso) + '</span>';
    }

    (window.pcJSON || function (u) { return fetch(u).then(function (r) { return r.json(); }); })('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')
      .then(data => {
        const releaseId = data.latest.release;
        const snapshotId = data.latest.snapshot;
        const releaseEntry = data.versions.find(v => v.id === releaseId);
        const snapshotEntry = data.versions.find(v => v.id === snapshotId);

        relVersionEl.textContent = releaseId;
        relUpdatedEl.innerHTML = releaseEntry ? updatedMarkup(releaseEntry.releaseTime) : '';
        snapVersionEl.textContent = snapshotId;
        snapUpdatedEl.innerHTML = snapshotEntry ? updatedMarkup(snapshotEntry.releaseTime) : '';
      })
      .catch(() => {
        relVersionEl.textContent = 'N/A';
        relUpdatedEl.textContent = '';
        snapVersionEl.textContent = 'N/A';
        snapUpdatedEl.textContent = '';
      });
  })();
}

// ── NEWS FEED (Mojang launcher news) ──
// This used to be half of the Minecraft Version Tracker section on
// Discover. That section is gone: the release/snapshot numbers it showed
// are already in the sidebar's own version rows, and the patch-note feed
// now lives here -- newest entry in the sidebar card, the full list in a
// modal behind "View more".
//
// It runs on every MC page rather than just Discover, so it guards on its
// own elements and no-ops where they are absent.
(function mcInitVersionFeed() {
  // Deferred to DOMContentLoaded: this script tag sits above #vtModal in the
  // markup, so querying the modal list at parse time returned null and only
  // the sidebar card ever filled in.
  function start() {
  var sbEl = document.getElementById('vt-sb-latest');
  var listEl = document.getElementById('vt-modal-list');
  if (!sbEl && !listEl) return;

  function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str == null ? '' : String(str);
    return d.innerHTML;
  }
  function stripHtml(html) {
    var t = document.createElement('div');
    t.innerHTML = html || '';
    return (t.textContent || t.innerText || '').trim();
  }

  // One row template for both places -- the sidebar narrows it with
  // .vt-sb-latest in the stylesheet rather than a second markup shape.
  // The patch-notes feed carries no date of its own -- an entry is only
  // {body, contentPath, id, image, title, type, version}. The version
  // manifest does carry releaseTime, so each entry's `version` is looked up
  // there. That resolves for every entry currently in the feed. The manifest
  // request is allowed to fail on its own: rows then render dateless rather
  // than not at all.
  var VT_MONTHS = ['Jan','Feb','Mar','Apr','May','Jun',
                   'Jul','Aug','Sep','Oct','Nov','Dec'];

  // v2/news.json entries carry their own `date` ("2026-09-05"), so unlike the
  // old patch-notes feed there is no second request to the version manifest
  // purely to discover when an entry happened.
  function logDate(iso) {
    if (!iso) return '';
    var then = new Date(iso);
    if (isNaN(then.getTime())) return '';
    var days = Math.floor((Date.now() - then.getTime()) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return days + ' days ago';
    return then.getDate() + ' ' + VT_MONTHS[then.getMonth()] +
           ' ' + then.getFullYear();
  }

  // Everything below comes from Mojang's feed, so it is treated as untrusted
  // input. escapeHtml() escapes & < > but not quotes, and these values land
  // inside href/src attributes -- so quotes and whitespace are stripped and
  // only http(s) is allowed through. Without this a crafted URL could close
  // the attribute, or a javascript: href could execute.
  function safeUrl(url, fallback) {
    var raw = String(url || '').replace(/["'\s<>]/g, '');
    return /^https?:\/\//i.test(raw) ? raw : fallback;
  }

  // This is the launcher's feed: roughly 78% of it is Bedrock, Dungeons and
  // Marketplace posts. These are Java Edition pages, so anything not tagged
  // Java is dropped rather than shown to a Java reader.
  function isJava(entry) {
    var types = entry.newsType || [];
    return types.indexOf('Java') !== -1 ||
           entry.category === 'Minecraft: Java Edition';
  }

  function rowHtml(entry, short) {
    var image = entry.newsPageImage || entry.playPageImage || null;
    var img = image && image.url
      ? safeUrl('https://launchercontent.mojang.com' + image.url, '') : '';
    var when = logDate(entry.date);
    // The old badge was the patch type ("release"/"snapshot"). News entries
    // have no type, so it distinguishes a Java Edition post from the general
    // news the Java tag also pulls in.
    var label = entry.category === 'Minecraft: Java Edition' ? 'Java' : 'News';
    var href = safeUrl(entry.readMoreLink,
                       'https://www.minecraft.net/en-us/updates');
    var open = '<a class="vt-log-row" href="' + escapeHtml(href) +
      '" target="_blank" rel="noopener noreferrer">';
    var thumb = '<div class="vt-log-thumb">' +
      (img ? '<img src="' + escapeHtml(img) + '" alt="" loading="lazy" decoding="async">' : '') +
      '</div>';
    var top = '<div class="vt-log-top">' +
      '<span class="vt-log-badge">' + escapeHtml(label) + '</span>' +
      (when ? '<span class="vt-log-date">' + escapeHtml(when) + '</span>' : '') +
      '</div>';

    // The sidebar card is a ~200px text column, so it carries the badge, the
    // date and the headline only. The blurb lives in the modal, one click away.
    if (short) {
      return open + thumb +
        '<div class="vt-log-body">' + top +
          '<div class="vt-log-headline">' + escapeHtml(entry.title || '') + '</div>' +
        '</div>' +
      '</a>';
    }

    var body = stripHtml(entry.text);
    var desc = body.length > 220 ? body.slice(0, 220) + '\u2026' : body;
    return open + thumb +
      '<div class="vt-log-body">' + top +
        '<div class="vt-log-title">' + escapeHtml(entry.title || '') + '</div>' +
        '<div class="vt-log-desc">' + escapeHtml(desc) + '</div>' +
      '</div>' +
      '<svg class="vt-log-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>' +
    '</a>';
  }

  fetch('https://launchercontent.mojang.com/v2/news.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var entries = (data.entries || []).filter(isJava).slice(0, 12);
      if (!entries.length) throw new Error('no entries');
      // Two newest in the sidebar; the rest are behind "View more".
      // data-count on the list sets how many (the Java home shows 4).
      if (sbEl) sbEl.innerHTML = entries.slice(0, +sbEl.dataset.count || 2)
        .map(function (e) { return rowHtml(e, true); }).join('');
      if (listEl) listEl.innerHTML = entries
        .map(function (e) { return rowHtml(e, false); }).join('');
    })
    .catch(function () {
      var fallback = '<a class="vt-log-row" href="https://www.minecraft.net/en-us/news" target="_blank" rel="noopener noreferrer">' +
        '<div class="vt-log-body">' +
        '<div class="vt-log-title">Read the latest on minecraft.net</div>' +
        '<div class="vt-log-desc">Official news and update announcements are published there.</div>' +
        '</div></a>';
      if (sbEl) sbEl.innerHTML = fallback;
      if (listEl) listEl.innerHTML = fallback;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

// ── VERSION FEED MODAL ──
// Reuses bnLockScroll/bnUnlockScroll (the More sheet's scroll lock) and
// pushModalState, so the phone's back gesture closes it the same way it
// closes every other modal here instead of leaving the page.
function openVtFeed() {
  var m = document.getElementById('vtModal');
  if (!m) return;
  m.classList.add('open');
  bnLockScroll();
  document.addEventListener('keydown', vtEscHandler);
  pushModalState();
}
function closeVtFeed() {
  var m = document.getElementById('vtModal');
  if (!m || !m.classList.contains('open')) return;
  m.classList.remove('open');
  bnUnlockScroll();
  document.removeEventListener('keydown', vtEscHandler);
}
function closeVtFeedOutside(e) {
  if (e.target === document.getElementById('vtModal')) closeVtFeed();
}
function vtEscHandler(e) { if (e.key === 'Escape') closeVtFeed(); }
// Its own listener rather than joining the per-page pop handlers, which
// reference elements that only exist on their own page.
window.addEventListener('popstate', function () {
  var m = document.getElementById('vtModal');
  if (m && m.classList.contains('open')) closeVtFeed();
});

// ── SCROLL ROWS ──
document.querySelectorAll('.cf-row').forEach(row => {
  row.addEventListener('scroll', () => updateArrows(row.id));
  updateArrows(row.id);
});

function updateArrows(rowId) {
  const row = document.getElementById(rowId);
  if (!row) return;
  const section = row.closest('.cf-section');
  if (!section) return;
  const leftBtn = section.querySelector('.cf-arrow:first-of-type');
  const rightBtn = section.querySelector('.cf-arrow:last-of-type');
  const atStart = row.scrollLeft <= 4;
  const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
  if (leftBtn) leftBtn.disabled = atStart;
  if (rightBtn) rightBtn.disabled = atEnd;
  // Same measurement drives the edge fade, so the two can never disagree.
  if (typeof mcUpdateRowFade === 'function') mcUpdateRowFade(row);
}

// ── COMMAND MODAL ──
let currentCmd = '', cmdFeedbackTimeout;

function openCmd(el) {
  document.getElementById('cmdModalTitle').textContent = el.dataset.name;
  document.getElementById('cmdModalSub').textContent = el.dataset.sub;
  document.getElementById('cmdModalCode').textContent = el.dataset.cmd;
  currentCmd = el.dataset.cmd;
  document.getElementById('cmdFeedback').textContent = '';
  document.getElementById('cmdModal').classList.add('open');
  pushModalState();
}

function closeCmd() { document.getElementById('cmdModal').classList.remove('open'); }

function closeCmdOutside(e) { if (e.target === document.getElementById('cmdModal')) closeCmd(); }

function copyCmd() {
  const fallback = () => {
    const el = document.createElement('textarea');
    el.value = currentCmd; el.style.position = 'fixed'; el.style.opacity = '0';
    document.body.appendChild(el); el.focus(); el.select();
    try { document.execCommand('copy'); } catch(e) {}
    document.body.removeChild(el); showCmdFeedback();
  };
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(currentCmd).then(showCmdFeedback).catch(fallback); }
  else { fallback(); }
}

function showCmdFeedback() {
  const fb = document.getElementById('cmdFeedback');
  fb.textContent = '✓ Copied to clipboard!';
  clearTimeout(cmdFeedbackTimeout);
  cmdFeedbackTimeout = setTimeout(() => fb.textContent = '', 2500);
}

// ── GALLERY LIGHTBOX (banners) ──
let lbScale = 1, lbX = 0, lbY = 0;

let pinchStartDist = 0, pinchStartScale = 1;

let isDragging = false, dragStartX = 0, dragStartY = 0, dragOriginX = 0, dragOriginY = 0;

let galCurrentCmd = '', galFeedbackTimeout;


function closeLightbox() {
  const lb = document.getElementById('gal-lightbox');
  if (!lb.classList.contains('open')) return;
  lb.classList.remove('open');
  document.getElementById('gal-lb-fixed-close').style.display = 'none';
  document.removeEventListener('keydown', lbEscHandler);
  if (history.state?.modal) history.back();
}

function lbEscHandler(e) { if (e.key === 'Escape') closeLightbox(); }

// ── BACK BUTTON CLOSES MODALS ──
function pushModalState() {
  history.pushState({ modal: true }, '');
}

function mcHomePopModalHandler() {
  // Called by browser back — just close whichever is open, no history.back()
  const galLb = document.getElementById('gal-lightbox');
  const palLb = document.getElementById('pal-lightbox');
  const cmd   = document.getElementById('cmdModal');

  if (galLb.classList.contains('open')) {
    galLb.classList.remove('open');
    document.getElementById('gal-lb-fixed-close').style.display = 'none';
    document.removeEventListener('keydown', lbEscHandler);
  } else if (palLb.classList.contains('open')) {
    palLb.classList.remove('open');
    document.getElementById('pal-lb-fixed-close').style.display = 'none';
    palScale = 1; palPanX = 0; palPanY = 0; palIsPanning = false;
    window.onmousemove = null; window.onmouseup = null;
    document.removeEventListener('keydown', palEscHandler);
  } else if (cmd.classList.contains('open')) {
    cmd.classList.remove('open');
  }
}

if (mcOn('home')) window.addEventListener('popstate', mcHomePopModalHandler);

function applyGalTransform() {
  document.getElementById('gal-lb-img').style.transform = `translate(${lbX}px, ${lbY}px) scale(${lbScale})`;
}

function galCopyCmd() {
  const fallback = () => {
    const el = document.createElement('textarea');
    el.value = galCurrentCmd; el.style.position = 'fixed'; el.style.opacity = '0';
    document.body.appendChild(el); el.focus(); el.select();
    try { document.execCommand('copy'); } catch(e) {}
    document.body.removeChild(el); showGalFeedback();
  };
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(galCurrentCmd).then(showGalFeedback).catch(fallback); }
  else { fallback(); }
}

function showGalFeedback() {
  const fb = document.getElementById('gal-lb-feedback');
  fb.textContent = '✓ Copied!';
  clearTimeout(galFeedbackTimeout);
  galFeedbackTimeout = setTimeout(() => fb.textContent = '', 2500);
}

const lbImg = document.getElementById('gal-lb-img');

if (mcOn('home', 'worlds')) {
  lbImg.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      e.preventDefault();
      pinchStartDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      pinchStartScale = lbScale;
    } else if (e.touches.length === 1 && lbScale > 1) {
      isDragging = true;
      dragStartX = e.touches[0].clientX; dragStartY = e.touches[0].clientY;
      dragOriginX = lbX; dragOriginY = lbY;
    }
  }, { passive: false });
}

if (mcOn('home', 'worlds')) {
  lbImg.addEventListener('touchmove', e => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      lbScale = Math.min(Math.max(pinchStartScale * (dist / pinchStartDist), 1), 5);
      applyGalTransform();
    } else if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      lbX = dragOriginX + (e.touches[0].clientX - dragStartX);
      lbY = dragOriginY + (e.touches[0].clientY - dragStartY);
      applyGalTransform();
    }
  }, { passive: false });
}

if (mcOn('home', 'worlds')) {
  lbImg.addEventListener('touchend', e => {
    if (e.touches.length < 2) isDragging = false;
    if (lbScale <= 1) { lbScale = 1; lbX = 0; lbY = 0; applyGalTransform(); }
  });
}

let lastTap = 0;

if (mcOn('home', 'worlds')) {
  lbImg.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTap < 280) { lbScale = 1; lbX = 0; lbY = 0; applyGalTransform(); }
    lastTap = now;
  });
}

if (mcOn('home', 'worlds')) {
  lbImg.addEventListener('click', e => e.stopPropagation());
}

// ── PALETTE LIGHTBOX ──
let palScale = 1, palStartDist = 0, palLastScale = 1;

let palIsPanning = false, palPanStartX = 0, palPanStartY = 0, palPanX = 0, palPanY = 0;

function getPalClampLimits() {
  const img = document.getElementById('pal-lb-img');
  const scaledW = img.offsetWidth * palScale;
  const scaledH = img.offsetHeight * palScale;
  return {
    maxX: Math.max(0, (scaledW - window.innerWidth) / 2),
    maxY: Math.max(0, (scaledH - window.innerHeight) / 2)
  };
}

function clampPalPan() {
  if (palScale <= 1) { palPanX = 0; palPanY = 0; return; }
  const { maxX, maxY } = getPalClampLimits();
  palPanX = Math.min(maxX, Math.max(-maxX, palPanX));
  palPanY = Math.min(maxY, Math.max(-maxY, palPanY));
}

function applyPalTransform() {
  document.getElementById('pal-lb-img').style.transform = `translate(${palPanX}px, ${palPanY}px) scale(${palScale})`;
}

function palEscHandler(e) { if (e.key === 'Escape') closePalette(); }

function mcHomeClosePalette() {
  const lb = document.getElementById('pal-lightbox');
  if (!lb.classList.contains('open')) return;
  lb.classList.remove('open');
  document.getElementById('pal-lb-fixed-close').style.display = 'none';
  palScale = 1; palPanX = 0; palPanY = 0; palIsPanning = false;
  window.onmousemove = null; window.onmouseup = null;
  document.removeEventListener('keydown', palEscHandler);
  if (history.state?.modal) history.back();
}

function mcHomeOpenPalette(el) {
  const lb  = document.getElementById('pal-lightbox');
  const img = document.getElementById('pal-lb-img');

  // Gather the rest of the grid so prev/next has something to move through.
  // Scoped to the clicked card's own .pal-grid, not the whole page: the three
  // grids here are Palettes, Armour colours and Guides, and sliding from a
  // colour wheel into a food-web chart would read as a bug.
  const grid = el.closest('.pal-grid, .mch-shots');
  const cards = grid ? Array.from(grid.querySelectorAll('.pal-card')) : [el];
  palCurrentSlides = cards.map(function (c) {
    const i = c.querySelector('img');
    return c.dataset.full || (i ? i.src : '');
  }).filter(Boolean);
  palCurrentTitles = cards.map(palCardTitle);
  const clicked = cards.indexOf(el);
  palCurrentIndex = clicked >= 0 ? clicked : 0;

  const src = el.dataset.full || el.querySelector('img').src;
  palScale = 1; palPanX = 0; palPanY = 0;
  img.src = src;
  img.style.transform = 'translate(0px, 0px) scale(1)';
  img.style.cursor = 'default';
  lb.classList.add('open');
  pushModalState();
  document.getElementById('pal-lb-fixed-close').style.display = 'flex';
  updatePalNav();
  palUpdateChrome();

  lb.onwheel = (e) => {
    e.preventDefault();
    const rect = img.getBoundingClientRect();
    const cx = e.clientX - (rect.left + rect.width / 2);
    const cy = e.clientY - (rect.top + rect.height / 2);
    const prevScale = palScale;
    palScale = Math.min(Math.max(1, palScale * (1 - e.deltaY * 0.002)), 6);
    const ratio = palScale / prevScale;
    palPanX = palPanX * ratio + cx * (ratio - 1);
    palPanY = palPanY * ratio + cy * (ratio - 1);
    clampPalPan();
    applyPalTransform();
    img.style.cursor = palScale > 1 ? 'grab' : 'default';
  };

  img.onmousedown = (e) => {
    if (palScale <= 1) return;
    e.preventDefault();
    palIsPanning = true;
    palPanStartX = e.clientX - palPanX;
    palPanStartY = e.clientY - palPanY;
    img.style.cursor = 'grabbing';
  };
  window.onmousemove = (e) => {
    if (!palIsPanning) return;
    palPanX = e.clientX - palPanStartX;
    palPanY = e.clientY - palPanStartY;
    clampPalPan();
    applyPalTransform();
  };
  window.onmouseup = () => {
    if (!palIsPanning) return;
    palIsPanning = false;
    img.style.cursor = palScale > 1 ? 'grab' : 'default';
  };

  img.ontouchstart = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      palStartDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      palLastScale = palScale;
    } else if (e.touches.length === 1 && palScale > 1) {
      palIsPanning = true;
      palPanStartX = e.touches[0].clientX - palPanX;
      palPanStartY = e.touches[0].clientY - palPanY;
    }
  };
  img.ontouchmove = (e) => {
    e.preventDefault();
    if (e.touches.length === 2) {
      const newDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      const newCX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const newCY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const prevScale = palScale;
      palScale = Math.min(Math.max(1, palLastScale * (newDist / palStartDist)), 6);
      const ratio = palScale / prevScale;
      const rect = img.getBoundingClientRect();
      const cx = newCX - (rect.left + rect.width / 2);
      const cy = newCY - (rect.top + rect.height / 2);
      palPanX = palPanX * ratio + cx * (ratio - 1);
      palPanY = palPanY * ratio + cy * (ratio - 1);
      clampPalPan();
      applyPalTransform();
    } else if (e.touches.length === 1 && palIsPanning) {
      palPanX = e.touches[0].clientX - palPanStartX;
      palPanY = e.touches[0].clientY - palPanStartY;
      clampPalPan();
      applyPalTransform();
    }
  };
  img.ontouchend = (e) => {
    if (e.touches.length < 2) palIsPanning = false;
    if (palScale <= 1) { palScale = 1; palPanX = 0; palPanY = 0; }
    else clampPalPan();
    applyPalTransform();
  };

  // Backdrop click closes — but stop propagation from the image itself
  img.onclick = (e) => e.stopPropagation();
  lb.onclick = (e) => { if (e.target === lb) mcHomeClosePalette(); };

  document.addEventListener('keydown', palEscHandler);
}

if (mcOn('worlds')) {
  document.querySelectorAll('.hcpc-instance').forEach(function(slider) {
    var wrap     = slider.closest('.hcpc-wrap');
    var track    = slider.querySelector('.hcpc-track');
    var dots     = slider.querySelectorAll('.hcpc-dot');
    var btnPrev  = slider.querySelector('.hcpc-arrow.left');
    var btnNext  = slider.querySelector('.hcpc-arrow.right');
    var split    = wrap.querySelector('.hcpc-dl-split');
    var dropdown = wrap.querySelector('.hcpc-dropdown');
    var dlBtn    = wrap.querySelector('.hcpc-dl-btn');
    var badge    = dlBtn ? dlBtn.querySelector('.hcpc-dl-badge') : null;

    var total = dots.length, current = 0, timer;

    function goTo(n) {
      current = (n + total) % total;
      track.style.transform = 'translateX(-' + (current * 100) + '%)';
      dots.forEach(function(d, i) { d.classList.toggle('active', i === current); });
    }
    function next() { goTo(current + 1); reset(); }
    function prev() { goTo(current - 1); reset(); }
    function reset() { clearInterval(timer); timer = setInterval(next, 8000); }

    btnNext.addEventListener('click', next);
    btnPrev.addEventListener('click', prev);
    dots.forEach(function(d, i) { d.addEventListener('click', function() { goTo(i); reset(); }); });

    var sx = 0;
    slider.addEventListener('touchstart', function(e) { sx = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', function(e) {
      var dx = sx - e.changedTouches[0].clientX;
      if (Math.abs(dx) > 40) dx > 0 ? next() : prev();
    }, { passive: true });

    reset();

    if (split && dropdown) {
      split.addEventListener('click', function(e) {
        e.stopPropagation();
        var open = dropdown.classList.toggle('open');
        split.classList.toggle('open', open);
      });

      /* clicking a dropdown item updates the badge + button href */
      dropdown.querySelectorAll('a[data-label]').forEach(function(item) {
        item.addEventListener('click', function(e) {
          e.preventDefault();
          var label = item.getAttribute('data-label');
          var href  = item.getAttribute('data-href') || '#';
          if (badge) badge.textContent = label;
          if (dlBtn) dlBtn.setAttribute('href', href);
          dropdown.classList.remove('open');
          split.classList.remove('open');
        });
      });

      dropdown.addEventListener('click', function(e) { e.stopPropagation(); });
    }
  });
}

if (mcOn('worlds')) {
  /* Mark stats containers with odd count */
  document.querySelectorAll('.hcpc-stats').forEach(function(s) {
    var count = s.querySelectorAll('.hcpc-stat').length;
    if (count % 2 !== 0) s.classList.add('hcpc-stats--odd');
  });
}

if (mcOn('worlds')) {
  document.addEventListener('click', function() {
    document.querySelectorAll('.hcpc-dropdown').forEach(function(d) { d.classList.remove('open'); });
    document.querySelectorAll('.hcpc-dl-split').forEach(function(s) { s.classList.remove('open'); });
  });
}

if (mcOn('worlds')) {
  document.querySelectorAll('.hcpc-copy-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var url = btn.getAttribute('data-copy');
      navigator.clipboard.writeText(url).then(function() {
        var label = btn.querySelector('.hcpc-copy-label');
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied!';
        setTimeout(function() {
          btn.classList.remove('copied');
          if (label) label.textContent = 'Copy link';
        }, 2000);
      });
    });
  });
}

// ── BACK BUTTON CLOSES MODALS ──


function mcWorldsPopModalHandler() {
  const galLb = document.getElementById('gal-lightbox');
  const palLb = document.getElementById('pal-lightbox');
  const cmd   = document.getElementById('cmdModal');
  if (galLb.classList.contains('open')) {
    galLb.classList.remove('open');
    document.getElementById('gal-lb-fixed-close').style.display = 'none';
    document.removeEventListener('keydown', lbEscHandler);
  } else if (palLb.classList.contains('open')) {
    palLb.classList.remove('open');
    document.getElementById('pal-lb-fixed-close').style.display = 'none';
    document.getElementById('pal-lb-prev').style.display = 'none';
    document.getElementById('pal-lb-next').style.display = 'none';
    palScale = 1; palPanX = 0; palPanY = 0; palIsPanning = false;
    window.onmousemove = null; window.onmouseup = null;
    document.removeEventListener('keydown', palEscHandler);
  } else if (cmd && cmd.classList.contains('open')) {
    cmd.classList.remove('open');
  }
}

if (mcOn('worlds')) window.addEventListener('popstate', mcWorldsPopModalHandler);

let palCurrentSlides = [], palCurrentIndex = 0, palCurrentTitles = [];

function mcWorldsClosePalette() {
    document.body.style.touchAction = ''; // add this

  const lb = document.getElementById('pal-lightbox');
  if (!lb.classList.contains('open')) return;
  lb.classList.remove('open');
  document.getElementById('pal-lb-fixed-close').style.display = 'none';
  document.getElementById('pal-lb-prev').style.display = 'none';
  document.getElementById('pal-lb-next').style.display = 'none';
  palScale = 1; palPanX = 0; palPanY = 0; palIsPanning = false;
  window.onmousemove = null; window.onmouseup = null;
  document.removeEventListener('keydown', palEscHandler);
}

function palLightboxNav(dir) {
  if (palCurrentSlides.length <= 1) return;
  var img = document.getElementById('pal-lb-img');
  palScale = 1; palPanX = 0; palPanY = 0;
  applyPalTransform();

  // slide out current
  img.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
  img.style.transform = dir > 0
    ? 'translateX(-60px) scale(1)' 
    : 'translateX(60px) scale(1)';
  img.style.opacity = '0';

  setTimeout(function() {
    palCurrentIndex = (palCurrentIndex + dir + palCurrentSlides.length) % palCurrentSlides.length;
    img.src = palCurrentSlides[palCurrentIndex];

    // position new image on the opposite side before sliding in
    img.style.transition = 'none';
    img.style.transform = dir > 0
      ? 'translateX(60px) scale(1)'
      : 'translateX(-60px) scale(1)';
    img.style.opacity = '0';

    // force reflow so the browser registers the starting position
    img.offsetHeight;

    // slide in
    img.style.transition = 'transform 0.2s ease, opacity 0.2s ease';
    img.style.transform = 'translateX(0px) scale(1)';
    img.style.opacity = '1';

    updatePalNav();
    palUpdateChrome();
  }, 50);
}

function updatePalNav() {
  var prevBtn = document.getElementById('pal-lb-prev');
  var nextBtn = document.getElementById('pal-lb-next');
  // Not every page's lightbox has these buttons.
  if (!prevBtn || !nextBtn) return;
  if (palCurrentSlides.length <= 1) {
    prevBtn.style.display = 'none';
    nextBtn.style.display = 'none';
    return;
  }
  prevBtn.style.display = 'flex';
  nextBtn.style.display = 'flex';
  prevBtn.style.opacity = '1';
  nextBtn.style.opacity = '1';
}

function mcWorldsOpenPalette(el) {
  document.body.style.touchAction = 'none'; // makes no delay
  var sliderWrap = el.closest('.hcpc-slider');
  var allSlides = sliderWrap ? Array.from(sliderWrap.querySelectorAll('.hcpc-slide')) : [el];
  palCurrentSlides = allSlides.map(function(slide) {
    var img = slide.querySelector('img');
    return slide.dataset.full || (img ? img.src : '');
  }).filter(Boolean);
  var clickedIndex = allSlides.indexOf(el);
  palCurrentIndex = clickedIndex >= 0 ? clickedIndex : 0;

  var lb  = document.getElementById('pal-lightbox');
  var img = document.getElementById('pal-lb-img');
  palScale = 1; palPanX = 0; palPanY = 0; palIsPanning = false;
  img.src = palCurrentSlides[palCurrentIndex];
  img.style.transform = 'translate(0px, 0px) scale(1)';
  img.style.cursor = 'default';
  lb.classList.add('open');
  pushModalState();
  document.getElementById('pal-lb-fixed-close').style.display = 'flex';
  updatePalNav();

  lb.onwheel = function(e) {
    e.preventDefault();
    var rect = img.getBoundingClientRect();
    var cx = e.clientX - (rect.left + rect.width / 2);
    var cy = e.clientY - (rect.top + rect.height / 2);
    var prevScale = palScale;
    palScale = Math.min(Math.max(1, palScale * (1 - e.deltaY * 0.002)), 6);
    var ratio = palScale / prevScale;
    palPanX = palPanX * ratio + cx * (ratio - 1);
    palPanY = palPanY * ratio + cy * (ratio - 1);
    clampPalPan();
    applyPalTransform();
    img.style.cursor = palScale > 1 ? 'grab' : 'default';
  };

  img.onmousedown = function(e) {
    if (palScale <= 1) return;
    e.preventDefault();
    palIsPanning = true;
    palPanStartX = e.clientX - palPanX;
    palPanStartY = e.clientY - palPanY;
    img.style.cursor = 'grabbing';
  };
  window.onmousemove = function(e) {
    if (!palIsPanning) return;
    palPanX = e.clientX - palPanStartX;
    palPanY = e.clientY - palPanStartY;
    clampPalPan();
    applyPalTransform();
  };
  window.onmouseup = function() {
    if (!palIsPanning) return;
    palIsPanning = false;
    img.style.cursor = palScale > 1 ? 'grab' : 'default';
  };

  img.ontouchstart = function(e) {
    if (e.touches.length === 2) {
      e.preventDefault();
      palStartDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      palLastScale = palScale;
    } else if (e.touches.length === 1 && palScale > 1) {
      palIsPanning = true;
      palPanStartX = e.touches[0].clientX - palPanX;
      palPanStartY = e.touches[0].clientY - palPanY;
    }
  };
  img.ontouchmove = function(e) {
    e.preventDefault();
    if (e.touches.length === 2) {
      var newDist = Math.hypot(e.touches[0].pageX - e.touches[1].pageX, e.touches[0].pageY - e.touches[1].pageY);
      var prevScale = palScale;
      palScale = Math.min(Math.max(1, palLastScale * (newDist / palStartDist)), 6);
      var ratio = palScale / prevScale;
      var rect = img.getBoundingClientRect();
      var cx = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - (rect.left + rect.width / 2);
      var cy = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - (rect.top + rect.height / 2);
      palPanX = palPanX * ratio + cx * (ratio - 1);
      palPanY = palPanY * ratio + cy * (ratio - 1);
      clampPalPan();
      applyPalTransform();
    } else if (e.touches.length === 1 && palIsPanning) {
      palPanX = e.touches[0].clientX - palPanStartX;
      palPanY = e.touches[0].clientY - palPanStartY;
      clampPalPan();
      applyPalTransform();
    }
  };
  img.ontouchend = function(e) {
    if (e.touches.length < 2) palIsPanning = false;
    if (palScale <= 1) { palScale = 1; palPanX = 0; palPanY = 0; }
    else clampPalPan();
    applyPalTransform();
  };

  img.onclick = function(e) { e.stopPropagation(); };
  lb.onclick = function(e) { if (e.target === lb) mcWorldsClosePalette(); };
  document.addEventListener('keydown', palEscHandler);
}





/* ── Show/hide spinner overlay inside a slider ── */

/* ── Navigate to a specific slide index ── */










// ---------------------------------------------------------------------------
// Seeds' own multi-slide palette opener. Ported from mc-seeds-old.html --
// same shape as mcWorldsOpenPalette (wheel zoom, drag pan, pinch zoom), the
// only real difference is where the slide list comes from: worlds reads
// .hcpc-slide siblings directly out of the DOM, seeds instead reads
// window.seedSlides/window.seedCurrent (built once from the seed data,
// further up this file) keyed by the slider's id ("sc1", "sc10", ...),
// since a seed card's slides are swapped by src rather than existing as
// separate DOM nodes. Falls back to a single-image zoom of whatever was
// clicked if that lookup doesn't resolve, so an unusual card still zooms
// instead of silently failing the way the shared mcHomeOpenPalette did
// here before (it expects el to be a wrapper with a nested <img>; a seed
// slide's onclick sits directly on the <img>, so el.querySelector('img')
// was always null).


// ---------------------------------------------------------------------------
// Palette lightbox: Discover, Worlds and Seeds genuinely differ -- Worlds and
// Seeds are both the multi-slide carousel (prev/next, touch-action lock),
// Discover's is the single-image one. All three bodies are kept above under
// page-prefixed names; these two dispatchers keep the plain names working
// for the inline onclick="" in the markup and for palEscHandler(), which all
// three pages share.
// ---------------------------------------------------------------------------
function openPalette(el) {
  return mcOn('worlds') ? mcWorldsOpenPalette(el) : mcHomeOpenPalette(el);
}
function closePalette() {
  return mcOn('worlds') ? mcWorldsClosePalette() : mcHomeClosePalette();
}


/* ===== SHARED: closing run (all seven pages) ===== */

// PAGE LOADER — fires when HTML is parsed, doesn't wait for images/fonts
document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.add("loaded");
  const loader = document.getElementById('page-loader');
  loader.classList.add('hidden');
  setTimeout(() => loader.remove(), 400);
});

// Skeleton for sidebar when not loaded
      function showSkeletons(container, count) {
  for (let i = 0; i < count; i++) {
    const div = document.createElement('div');
    div.className = 'skeleton-item';
    div.innerHTML = `
      <div class="skeleton-icon"></div>
      <div class="skeleton-text"></div>`;
    container.appendChild(div);
  }
}

// ============================================================
// SCROLL LOCK (the modals on these pages). The top bar, phone bar and More
// sheet are 11layout.js's game-nav engine since Oct 27 2026 (game-nav.json
// "minecraft"); only the bar's auto-hide below is still Minecraft's own.
// ============================================================
function bnLockScroll(){
  document.documentElement.classList.add('no-scroll');
  var cocMain = document.querySelector('.coc-main');
  if(cocMain) cocMain.style.overflow = 'hidden';
}
function bnUnlockScroll(){
  document.documentElement.classList.remove('no-scroll');
  var cocMain = document.querySelector('.coc-main');
  if(cocMain) cocMain.style.overflow = '';
  if(window.bnResyncAfterModal) window.bnResyncAfterModal();
}
// ===================================================
// BOTTOM NAV AUTO-HIDE ON SCROLL (mobile, app-style)
// Visible by default. Hides as soon as you scroll down.
// Only comes back once you scroll UP a decent amount
// (a tiny upward nudge won't bring it back).
// ===================================================
(function(){
  const bnBar = document.getElementById('bottomNav');
  const cocMain = document.querySelector('.coc-main');
  if(!bnBar) return;

  const DOWN_HIDE_THRESHOLD = 8;   // px of downward travel before it hides
  const UP_SHOW_THRESHOLD   = 55;  // px of upward travel before it reappears
  const TOP_REVEAL_ZONE     = 40;  // always shown near the very top

  function getScrollY(){
    const winY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const mainY = cocMain ? cocMain.scrollTop : 0;
    return Math.max(winY, mainY);
  }

  let lastY = getScrollY();
  let upAccum = 0;
  let downAccum = 0;
  let ticking = false;
  let suppressUntil = 0; // Date.now() timestamp; while active, scroll events are tracked but never allowed to hide the nav

  function showNav(){ bnBar.classList.remove('bn-hidden'); }
  function hideNav(){ bnBar.classList.add('bn-hidden'); }

  function onScroll(){
    const currentY = getScrollY();

    // Suppressed window (right after a modal closes): just resync the
    // baseline, don't act on the delta — a modal's scroll-lock unwinding
    // can fire a fake "scrolled down" event that isn't a real user scroll.
    if(Date.now() < suppressUntil){
      lastY = currentY;
      showNav();
      ticking = false;
      return;
    }

    const delta = currentY - lastY;

    if(currentY <= TOP_REVEAL_ZONE){
      showNav();
      upAccum = 0;
      downAccum = 0;
      lastY = currentY;
      ticking = false;
      return;
    }

    if(delta > 0){
      downAccum += delta;
      upAccum = 0;
      if(downAccum > DOWN_HIDE_THRESHOLD) hideNav();
    } else if(delta < 0){
      upAccum += -delta;
      downAccum = 0;
      if(upAccum > UP_SHOW_THRESHOLD) showNav();
    }

    lastY = currentY;
    ticking = false;
  }

  function requestTick(){
    if(!ticking){
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }

  window.addEventListener('scroll', requestTick, {passive:true});
  if(cocMain) cocMain.addEventListener('scroll', requestTick, {passive:true});

  // Never keep it hidden while the "More" sheet is open
  const moreOverlay = document.getElementById('moreOverlay');
  if(moreOverlay){
    new MutationObserver(function(){
      if(moreOverlay.classList.contains('open')) showNav();
    }).observe(moreOverlay, {attributes:true, attributeFilter:['class']});
  }

  // The opposite rule for the fullscreen image viewers: while one is open the
  // bar must stay down. Watching the class rather than hooking openPalette()/
  // closePalette() catches every way they close -- the X, the backdrop, Escape
  // and the phone's back gesture (mcHomePopModalHandler closes the lightbox
  // directly without going through closePalette).
  ['pal-lightbox', 'gal-lightbox'].forEach(function(id){
    const box = document.getElementById(id);
    if(!box) return;
    new MutationObserver(function(){
      bnBar.classList.toggle('bn-modal-hidden', box.classList.contains('open'));
    }).observe(box, {attributes:true, attributeFilter:['class']});
  });

  // Closing a modal (more-sheet, search, etc.) toggles overflow/scroll-lock
  // on html/body/.coc-main, and mobile browsers can fire a synthetic scroll
  // event during that unlock as things reflow — sometimes a frame or two
  // late, not immediately. Call this after any modal-close: it force-shows
  // the nav and mutes the hide logic for a short window so that fake event
  // can't sneak a "scrolled down" past the resync.
  window.bnResyncAfterModal = function(){
    suppressUntil = Date.now() + 500;
    lastY = getScrollY();
    upAccum = 0;
    downAccum = 0;
    showNav();

    // Keep re-baselining across the next several frames in case the
    // browser's own scroll-position correction lands a bit later.
    let frames = 0;
    function tick(){
      lastY = getScrollY();
      showNav();
      frames++;
      if(frames < 20) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  // Lets other UI (e.g. opening the search bar) hide the nav on demand,
  // independent of actual scrolling.
  window.bnHideNav = function(){ hideNav(); };
})();

/* ============================================================
   BANNER TABS -- the tabs tray at the foot of every Minecraft banner
   (.mch-nav, mc-hero.css "TABS"). Since Oct 27 2026 it reads the Java /
   Tools pages of game-nav.json "minecraft", the same list the top bar,
   phone bar and More sheet are built from (11layout.js buildGroups), so a
   page is added in one place. Tool pages list the tools (no "All tools").
   hcpc.html still reads mc-contents.json for its old hero + sidebar cards.
   ============================================================ */
(function () {
  // Full path ("/minecraft/java/mods"), same rule as 11layout.js's normalizePage.
  function normalizePage(url) {
    if (url == null) return "";
    var p = new URL(String(url).trim(), location.origin + '/').pathname.toLowerCase();
    return p.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
  }
  const currentPage = normalizePage(window.location.pathname);
  // A jump to a section of a page ("/minecraft/java/#mc-skins") isn't that page.
  const isCurrent = (item) => !String(item.link || '').includes('#') && normalizePage(item.link) === currentPage;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  const isSoon = (item) => item.soon || !item.link || item.link === '#';
  function navItem(item, cls, inner) {
    if (isSoon(item)) return `<span class="${cls} is-soon" aria-disabled="true" title="Coming soon">${inner}</span>`;
    const active = isCurrent(item) ? ' active' : '';
    return `<a href="${escapeHtml(item.link)}" class="${cls}${active}">${inner}</a>`;
  }

  function mobileNavItemHtml(item) {
    // The icon's own wrapper carries it as a CSS mask too, so the selected
    // slot's enchant glint (mc-home.css, HOTBAR) shines on the item, not the box.
    const src = escapeHtml(item.image);
    return navItem(item, 'mc-mobile-nav-item', `<span class="mc-slot-ico" style="--icon:url('${src}')"><img src="${src}" alt=""></span><span class="mc-slot-name">${escapeHtml(item.name)}</span>`);
  }

  const onToolsPage = () => currentPage === '/minecraft/tools' || currentPage.startsWith('/minecraft/tools/');

  function heroNavTabHtml(item) {
    // Same picture as the More sheet; "All tools" borrows the Tools anvil.
    const img = item.image || '/minecrafticons/anvil.png';
    const html = navItem(item, 'mch-nav-tab', `<img src="${escapeHtml(img)}" alt="" width="20" height="20">${escapeHtml(item.name)}`);
    return isCurrent(item) && !isSoon(item) ? html.replace('<a ', '<a aria-current="page" ') : html;
  }

  function renderMobileNav(data) {
    const tabs = document.querySelector('.mch-nav');
    if (tabs && data.mobileNav) {
      const onTool = onToolsPage();
      const list = onTool ? data.tools : data.mobileNav;
      // Tool pages: the lobby is their parent, not a tab -- a key in the banner's
      // top-right corner leads there instead (mc-hero.css BACK TO ALL TOOLS).
      const title = onTool && document.querySelector('.mch-hero--page .mch-hero-title');
      if (title && !title.parentElement.querySelector('.mch-back')) {
        (title.parentElement.querySelector('.mch-hero-eyebrow') || title).insertAdjacentHTML('beforebegin', '<a class="mch-back" href="/minecraft/tools/"><span class="mch-back-text">All tools</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 16l4-4-4-4M19 12H9"/></svg></a>');
      }
      tabs.innerHTML = list.map(heroNavTabHtml).join('');
      const cur = tabs.querySelector('.active');
      if (cur) tabs.scrollLeft += cur.getBoundingClientRect().left - tabs.getBoundingClientRect().left - (tabs.clientWidth - cur.offsetWidth) / 2;
      // One row that scrolls: arrows show only while more tabs sit off that side
      // (mouse users; touch hides them in CSS). Keyboard focus scrolls on its own.
      const chev = (d) => `<button type="button" class="mch-nav-arrow mch-nav-arrow--${d}" tabindex="-1" aria-hidden="true" hidden><svg viewBox="0 0 24 24"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
      tabs.insertAdjacentHTML('afterend', chev('l') + chev('r'));
      const [left, right] = tabs.parentElement.querySelectorAll('.mch-nav-arrow');
      const sync = () => {
        left.hidden = tabs.scrollLeft < 2;
        right.hidden = tabs.scrollLeft + tabs.clientWidth > tabs.scrollWidth - 2;
      };
      left.onclick = () => tabs.scrollBy({ left: -tabs.clientWidth * 0.7, behavior: 'smooth' });
      right.onclick = () => tabs.scrollBy({ left: tabs.clientWidth * 0.7, behavior: 'smooth' });
      tabs.addEventListener('scroll', sync, { passive: true });
      window.addEventListener('resize', sync);
      sync();
      return;
    }
    // Old strip (hcpc.html only).
    const nav = document.querySelector('.mc-mobile-nav');
    if (!nav || !data.mobileNav) return;
    // Keep the header row (the "Discover Categories" divider), replace only the item links.
    const header = nav.querySelector('.mc-mobile-nav-header');
    nav.innerHTML = '';
    if (header) nav.appendChild(header);
    nav.insertAdjacentHTML('beforeend', (onToolsPage() ? data.tools : data.mobileNav).map(mobileNavItemHtml).join(''));
    // Phones scroll this strip: bring the current page's slot to the middle.
    const on = nav.querySelector('.mc-mobile-nav-item.active');
    if (on) nav.scrollLeft += on.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - on.offsetWidth) / 2;
  }

  function init() {
    (window.pcJSON || function (u) { return fetch(u).then(function (r) { return r.json(); }); })('/game-nav.json')
      .then((all) => {
        const groups = (all.minecraft && all.minecraft.groups) || [];
        // Tray label = "tab" (shorter) or the name; picture = the page's icon.
        const pagesOf = (name) => ((groups.find((g) => g.name === name) || {}).pages || [])
          .map((p) => Object.assign({}, p, { name: p.tab || p.name, image: p.icon }));
        renderMobileNav({ mobileNav: pagesOf('Resources'), tools: pagesOf('Tools').slice(1) });
      })
      .catch((err) => console.error('[banner-tabs]', err));
    if (!document.querySelector('.hero-video, #mcsbCatList')) return;
    fetch('/mc-contents.json')
      .then((res) => res.json())
      .then((data) => document.dispatchEvent(new CustomEvent('nav-data-ready', { detail: data })))
      .catch((err) => console.error('[hcpc-nav]', err));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


/* ===== SECTION TITLE FIT (ported from hwrFitLayoutTitles in hwr-js.js) =====
   The section headings use hwr's Orbitron treatment, which on a narrow phone
   is wider than the space left beside "View more" and the scroll arrows --
   four of Discover's eleven headings overflow at 390px. hwr never shows that
   because it steps the font size down until the text fits, with an 11px
   floor, and this is the same routine pointed at .cf-section-title.

   The one change: hwr measures an inner <span> because its title is a flex
   row with an icon in it. There is no icon here, so the heading is a plain
   block and measures itself. Everything else -- the 600px phone cutoff, the
   11px floor, the 0.5px step, the font-load and resize re-runs -- is hwr's.  */
var MC_TITLE_MIN_PX = 11;
var MC_TITLE_STEP = 0.5;

function mcFitSectionTitles() {
  var titles = document.querySelectorAll('.cf-section-title');
  if (!titles.length) return;

  var phone = window.matchMedia('(max-width: 600px)').matches;

  Array.prototype.forEach.call(titles, function (title) {
    // Always clear first: this also restores the stylesheet's clamp() when
    // the viewport grows back past 600px, so rotating a phone to landscape
    // never leaves a stale inline size behind.
    title.style.fontSize = '';
    if (!phone) return;

    var size = parseFloat(window.getComputedStyle(title).fontSize);
    if (!size) return;

    // scrollWidth is the full text width, clientWidth what the flex item was
    // actually given. The 0.5 guard keeps sub-pixel rounding from triggering
    // a shrink that is not needed.
    var guard = 0;
    while (title.scrollWidth > title.clientWidth + 0.5 &&
           size > MC_TITLE_MIN_PX &&
           guard++ < 120) {
      size -= MC_TITLE_STEP;
      title.style.fontSize = size + 'px';
    }
  });
}
window.mcFitSectionTitles = mcFitSectionTitles;

(function initSectionTitleFit() {
  // Orbitron changes the text width when it swaps in, so an early
  // measurement can be wrong. Re-run once the real font is in use.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(mcFitSectionTitles);
  }

  var t = null;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(mcFitSectionTitles, 120);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mcFitSectionTitles);
  } else {
    mcFitSectionTitles();
  }
})();


/* ===== BROKEN IMAGE -> FIRST LETTER (after hwr's hwrIconFallback) =====
   Card art is hotlinked from the source sites, so some of it 404s or is
   blocked. hwr handles the same problem for favicons by swapping the <img>
   for the first letter of the name; this does the same for card tiles.

   Two differences from hwr, both forced by the markup:

   * hwr can put onerror="" straight in its HTML because it renders the
     cards from JSON. Most of these cards are static markup, so instead a
     single capture-phase listener on the document catches every image
     error -- error events don't bubble, but they do capture, and one
     listener covers cards injected later (the server row) for free.

   * hwr's icons sit in a .web-icon-wrap it can relabel. These images have
     no wrapper, so the <img> is replaced by a <div> that keeps the same
     class list, which is what makes it keep the tile's size and radius.  */

/* Selector -> where to read the name from, nearest ancestor first. */
var MC_FALLBACK_SOURCES = [
  { img: '.cf-card-img', name: '.cf-card-name' },
  { img: '.server-card-img', name: '.server-card-name' },
  { img: '.cf-source-icon', name: '.cf-card-name', chip: true }
];

function mcImageFallback(img) {
  if (!img || img.dataset.mcFallbackDone) return;

  var spec = null;
  for (var i = 0; i < MC_FALLBACK_SOURCES.length; i++) {
    if (img.matches(MC_FALLBACK_SOURCES[i].img)) {
      spec = MC_FALLBACK_SOURCES[i];
      break;
    }
  }
  if (!spec) return;

  var card = img.closest('.cf-card, .server-card, .cf-card-body') || img.parentElement;
  var nameEl = card ? card.querySelector(spec.name) : null;
  var text = (nameEl ? nameEl.textContent : '') || img.alt || '';
  // Skip a leading "[Mosslorn]"-style bracket or "#1" rank so the letter is
  // the first thing a reader would actually call the card.
  text = text.replace(/^[\s\[\(#*\-]+/, '');
  var letter = text.trim().charAt(0).toUpperCase() || '?';

  var box = document.createElement('div');
  box.className = img.className + ' mc-img-fallback' + (spec.chip ? ' is-chip' : '');
  box.setAttribute('aria-label', text.trim() || 'no image');
  box.dataset.mcFallbackDone = '1';

  if (spec.chip) {
    // At 16px a letter IS the right pattern -- it is what Gmail, Slack and
    // hwr's own favicon fallback do. Only the big card tiles get the texture.
    box.textContent = letter;
  } else {
    // Card tiles get the block texture from the stylesheet plus a muted
    // block glyph, the same shape CurseForge and Modrinth ship as their
    // default project art. If the glyph itself 404s it removes itself and
    // the texture alone carries the tile.
    var glyph = document.createElement('img');
    glyph.className = 'mc-img-fallback-glyph';
    glyph.src = '/minecrafticons/minecraft-block-logo.png';
    glyph.alt = '';
    glyph.addEventListener('error', function () { glyph.remove(); });
    box.appendChild(glyph);
  }
  if (img.parentNode) img.parentNode.replaceChild(box, img);
}

function mcScanBrokenImages(root) {
  var sel = MC_FALLBACK_SOURCES.map(function (s) { return s.img; }).join(',');
  var imgs = (root || document).querySelectorAll(sel);
  Array.prototype.forEach.call(imgs, function (img) {
    // complete with no intrinsic width means it finished and failed. Images
    // still loading are left to the error listener below.
    if (img.complete && img.naturalWidth === 0) mcImageFallback(img);
  });
}

// Capture phase: error does not bubble, so a listener on document only sees
// it during capture. This covers images added later without re-binding.
document.addEventListener('error', function (e) {
  var t = e.target;
  if (t && t.tagName === 'IMG') mcImageFallback(t);
}, true);

(function initImageFallback() {
  function run() { mcScanBrokenImages(document); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
  // The server row is filled from a live API well after load, and lazily
  // loaded tiles resolve late, so sweep again once things have settled.
  window.addEventListener('load', function () {
    setTimeout(run, 800);
    setTimeout(run, 3000);
  });
})();


/* ===== ROW EDGE FADE =====
   updateArrows() already works out whether a row is at its start or end in
   order to enable/disable the arrows; this reuses that same measurement to
   add the fade only on the side that still has cards to scroll to. */
function mcUpdateRowFade(row) {
  if (!row) return;
  var atStart = row.scrollLeft <= 4;
  var atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4;
  var scrollable = row.scrollWidth > row.clientWidth + 4;
  row.classList.toggle('has-fade-right', scrollable && !atEnd);
  row.classList.toggle('has-fade-left', scrollable && !atStart);
}

(function initRowFades() {
  function wire() {
    var rows = document.querySelectorAll('.cf-row');
    Array.prototype.forEach.call(rows, function (row) {
      if (row.dataset.mcFadeWired) {
        mcUpdateRowFade(row);
        return;
      }
      row.dataset.mcFadeWired = '1';
      row.addEventListener('scroll', function () { mcUpdateRowFade(row); });
      mcUpdateRowFade(row);
    });
  }
  var t = null;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(wire, 120);
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
  // Re-measure once the injected/lazy cards have changed the row's width.
  window.addEventListener('load', function () {
    setTimeout(wire, 800);
    setTimeout(wire, 3000);
  });
})();


/* ===== SIDEBAR: LIVE JAVA VERSION STATUS =====
   Same piston-meta feed the hero strip and the Version Tracker section
   already read (see HERO VERSION STRIP and MINECRAFT VERSION TRACKER,
   above) -- fetched again here independently rather than shared, same
   as those two already do with each other. Guarded on its own elements
   so this is a no-op on any page that doesn't have the sidebar yet.

   Also mirrors the hero strip's "updated Xd ago" line (same timeAgo()
   logic, copied rather than shared -- this block is meant to work on
   its own). Without it the sidebar showed only the bare version number
   for the same data the hero shows with a date attached, which read as
   a stripped-down copy rather than a deliberately compact one. */
(function mcInitSidebarVersion() {
  var relEl = document.getElementById('mcsb-release-version');
  var relUpdatedEl = document.getElementById('mcsb-release-updated');
  var snapEl = document.getElementById('mcsb-snapshot-version');
  var snapUpdatedEl = document.getElementById('mcsb-snapshot-updated');
  if (!relEl || !snapEl) return;

  function timeAgo(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var days = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (days <= 0) return 'today';
    // Shorter than the hero strip's "updated Xd ago" -- this row is
    // narrower and the version number was losing the space race,
    // truncating "26.3-pre-2" down to "26.3-pr...".
    if (days === 1) return '1d';
    return days + 'd';
  }

  (window.pcJSON || function (u) { return fetch(u).then(function (r) { return r.json(); }); })('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json')
    .then(function (data) {
      var releaseId = data.latest.release;
      var snapshotId = data.latest.snapshot;
      var releaseEntry = data.versions.find(function (v) { return v.id === releaseId; });
      var snapshotEntry = data.versions.find(function (v) { return v.id === snapshotId; });

      relEl.textContent = releaseId;
      snapEl.textContent = snapshotId;
      if (relUpdatedEl) relUpdatedEl.textContent = releaseEntry ? timeAgo(releaseEntry.releaseTime) : '';
      if (snapUpdatedEl) snapUpdatedEl.textContent = snapshotEntry ? timeAgo(snapshotEntry.releaseTime) : '';
    })
    .catch(function () {
      relEl.textContent = 'Unavailable';
      snapEl.textContent = 'Unavailable';
      if (relUpdatedEl) relUpdatedEl.textContent = '';
      if (snapUpdatedEl) snapUpdatedEl.textContent = '';
    });
})();

/* ===== HERO BANNER + "BROWSE CATEGORIES" (from mc-contents.json) =====
   This used to read its own separate mc-categories.json. Merged back
   into mc-contents.json's existing desktopSubNav.categories array --
   the one that already renders the desktop hub nav -- since that
   already had one entry per MC page with the right name/icon/link;
   all it was missing was a hero photo and a card subtitle, added as
   "heroImage" and "subtitle" on those same entries. One JSON file for
   all of it now, not two with overlapping page lists.

   Hooked to the 'nav-data-ready' event the nav-render IIFE (above)
   already dispatches once its own mc-contents.json fetch resolves,
   instead of a second fetch of the same file.

   Two things come from data.desktopSubNav.categories:

     1. This page's OWN hero banner (.hero-video's src) -- matched by
        comparing location.pathname's filename against each entry's
        link, same lookup highlightActiveNavItems() in thz-script.js
        already uses for the left nav's active state.
     2. The sidebar's "Browse Categories" cards, one per entry other
        than the current page (Web Tools has no heroImage/subtitle yet,
        so it's skipped rather than shown with missing content).

   Change an entry's "heroImage" here and that page's hero banner AND
   every sidebar card pointing at it update together, from one edit. */
// Full path, e.g. "/minecraft/java/mods": links in mc-contents.json and the
// address compare equal whatever form they're written in.
function mcPagePath(u) {
  var p = new URL(String(u || ''), location.origin + '/').pathname.toLowerCase();
  return p.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1');
}

function mcApplyHeroFromCategories(categories) {
  var heroImg = document.querySelector('.hero-video');
  if (!heroImg) return;

  var currentFile = mcPagePath(location.pathname);
  var entry = categories.find(function (c) { return mcPagePath(c.link) === currentFile; });
  if (entry && entry.heroImage) heroImg.src = entry.heroImage;
}

/* No fit-to-height limit -- every other category is listed, and
   .mc-sb-cat-list scrolls internally (see its own CSS comment) rather
   than hiding cards that don't fit. */
function mcRenderSidebarCategories(categories) {
  var list = document.getElementById('mcsbCatList');
  if (!list) return;

  var currentFile = mcPagePath(location.pathname);
  var entries = categories.filter(function (c) {
    return mcPagePath(c.link) !== currentFile && c.heroImage;
  });

  var wrap = list.closest ? list.closest('.mc-sb-cat') : null;
  if (!entries.length) {
    if (wrap) wrap.style.display = 'none';
    return;
  }
  if (wrap) wrap.style.display = '';

  list.innerHTML = entries.map(function (e) {
    return '<a class="mc-sb-cat-card" href="' + e.link + '">' +
      '<img class="mc-sb-cat-bg" src="' + e.heroImage + '" alt="">' +
      '<img class="mc-sb-cat-icon" src="' + e.image + '" alt="">' +
      '<span class="mc-sb-cat-arrow">↗</span>' +
      '<div class="mc-sb-cat-text">' +
        '<div class="mc-sb-cat-name">' + e.name + '</div>' +
        '<div class="mc-sb-cat-sub">' + e.subtitle + '</div>' +
      '</div>' +
    '</a>';
  }).join('');
}

document.addEventListener('nav-data-ready', function (e) {
  var categories = (e.detail && e.detail.desktopSubNav && e.detail.desktopSubNav.categories) || [];
  mcApplyHeroFromCategories(categories);
  mcRenderSidebarCategories(categories);
});

/* Scrollbar shows only while .mc-sb-cat-list is actually being
   scrolled -- .is-scrolling flips the thumb from transparent to
   visible (see its CSS) and clears itself 700ms after the last scroll
   event, the same idle-timeout pattern already used elsewhere on this
   page (the row-fade and broken-image re-scans). Wired once on
   DOMContentLoaded rather than at render time, since the list itself
   is rebuilt whenever mc-categories.json resolves and a listener on
   the container survives that innerHTML swap either way. */
(function mcWireSidebarCatScroll() {
  function wire() {
    var list = document.getElementById('mcsbCatList');
    if (!list) return;
    var t = null;
    list.addEventListener('scroll', function () {
      list.classList.add('is-scrolling');
      clearTimeout(t);
      t = setTimeout(function () { list.classList.remove('is-scrolling'); }, 700);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
})();


/* ══ PALETTE COLLAGE ═══════════════════════════════════════════════════════
   Arranges each .pal-grid into a Messenger-style collage: one large tile plus
   two to four smaller ones, with a "+N" badge on the last visible tile when
   the section holds more photos than the collage shows.

   Only the arrangement lives here. The shapes themselves are CSS, selected by
   the data-layout attribute this writes.

   Photos past the visible count are hidden with a class, not removed: the
   lightbox pages through the whole section, so the nodes have to stay. */

/* One big tile plus at most two beside it. The CSS describes shapes 1-5, so
   raising this is a one-line change if the collage should ever show more. */
var PAL_MAX_VISIBLE = 3;

/* The caption text is the card's own label. Cards used to carry
   data-name="Color Palette" for this, copy-pasted onto all fourteen of them
   including the ore chart and the food web, so it is not trusted. */
function palCardTitle(card) {
  var el = card.querySelector('.pal-card-label');
  if (el) return el.textContent.trim();
  // Generated tiles (the seed collages) carry no label of their own.
  var img = card.querySelector('img');
  return img ? (img.getAttribute('alt') || '') : '';
}

function palUpdateChrome() {
  var t = document.getElementById('pal-lb-title');
  var c = document.getElementById('pal-lb-count');
  if (t) t.textContent = palCurrentTitles[palCurrentIndex] || '';
  if (c) {
    c.textContent = palCurrentSlides.length > 1
      ? (palCurrentIndex + 1) + ' / ' + palCurrentSlides.length : '';
  }
}

function palBuildCollage(grid) {
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.pal-card'));
  if (!cards.length) return;

  var visible = Math.min(cards.length, PAL_MAX_VISIBLE);
  var hidden = cards.length - visible;
  grid.setAttribute('data-layout', String(visible));

  cards.forEach(function (card, i) {
    var shown = i < visible;
    card.classList.toggle('is-hidden', !shown);
    card.classList.toggle('pal-tile-main', shown && i === 0);

    // Rebuilt from scratch on every pass, so a resize cannot leave a stale
    // badge on a tile that is no longer last.
    var old = card.querySelector('.pal-more');
    if (old) old.remove();

    if (shown && hidden > 0 && i === visible - 1) {
      var more = document.createElement('div');
      more.className = 'pal-more';
      more.textContent = '+' + hidden;
      more.setAttribute('aria-hidden', 'true');
      var media = card.querySelector('.pal-card-media') || card;
      media.appendChild(more);
      // The tile still opens at its own photo; the lightbox arrows carry on
      // into the hidden ones from there.
      card.setAttribute('aria-label', palCardTitle(card) +
        ' \u2014 and ' + hidden + ' more');
    } else if (shown) {
      card.removeAttribute('aria-label');
    }
  });
}

/* ---- seed collages -------------------------------------------------------
   Each seed card used to be a one-image carousel: a single <img> whose src was
   swapped by arrows and a row of dots. The slides were never separate DOM
   nodes -- they live in window.seedSlides, keyed "sc1", "sc2", ...

   That data is what makes this cheap. Rather than writing 24 collages into
   /minecraft/java/seeds, the tiles are generated from seedSlides and handed to
   the same palBuildCollage() Discover uses, so both pages share one layout
   implementation and one set of CSS rules.

   The seed number and title overlay stay exactly where they were. */

(function palInitCollage() {
  function start() {
    // Seeds has no .pal-grid in its markup -- those grids are generated first.
    var grids = document.querySelectorAll('.pal-grid');
    if (!grids.length) return;
    Array.prototype.forEach.call(grids, palBuildCollage);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

/* ---- lightbox: keyboard and swipe -------------------------------------- */
document.addEventListener('keydown', function (e) {
  var lb = document.getElementById('pal-lightbox');
  if (!lb || !lb.classList.contains('open')) return;
  if (palCurrentSlides.length <= 1) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); palLightboxNav(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); palLightboxNav(-1); }
});

(function palWireSwipe() {
  var sx = 0, sy = 0, tracking = false;
  var lb = null;
  function el() { return lb || (lb = document.getElementById('pal-lightbox')); }

  document.addEventListener('touchstart', function (e) {
    var box = el();
    if (!box || !box.classList.contains('open')) return;
    // One finger only: two is a pinch-zoom, which the viewer handles itself.
    if (e.touches.length !== 1 || palScale > 1) { tracking = false; return; }
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (!tracking) return;
    tracking = false;
    if (palCurrentSlides.length <= 1) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    // Ignore mostly-vertical drags so a scroll is never read as a page turn.
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
    palLightboxNav(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
