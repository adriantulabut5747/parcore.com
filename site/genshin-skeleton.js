// Genshin Impact -- loading skeleton (Nov 14 2026). Every Genshin page except the Lobby (which keeps the 3x3
// Parchrome loader) ships <body class="gk"> and loads this script right after </main>. genshin.css "SKELETON" hides
// the content (never the bars or sidebar) and this draws its skeleton over it, read off the page's real layout, so
// each piece sits exactly where the real one will: a bar per line of text, a block per picture / button / chip, a
// faint panel per box, one shine sweeping across them all.
//
// Lists a page fills from JSON carry <template data-gk>: that list's real card markup, blanked (written by
// _tools/genshin/skeletons.py, rerun it after changing a list's markup). It is put in the list here, so the list has
// its real size before the data comes, and goes as soon as the page writes the list.
//
// The page shows once it has settled: loaded, no fetch in flight, fonts in, the pictures on screen drawn (7s at
// most). ?skeleton in the address keeps the skeleton up, for checking it against the page.
(function () {
  const body = document.body;
  const root = document.querySelector('main.gi');
  if (!body || !body.classList.contains('gk')) return;
  if (!root) {
    body.classList.remove('gk');
    return;
  }
  const HOLD = /[?&]skeleton(=|&|$)/.test(location.search);
  const CAP = 7000; // ms from navigation start: show whatever has come by then
  const SWEEP = 2200; // one shine pass (genshin.css gk-shine)
  let done = false;
  let ready = false;

  // ---- what the page is still waiting for: fetches, and reading their bodies ----
  let pending = 0;
  let lastBusy = performance.now();
  const settle = () => {
    pending--;
    lastBusy = performance.now();
  };
  const track = (p) => {
    if (done || !p || typeof p.then !== 'function') return p;
    pending++;
    p.then(settle, settle);
    return p;
  };
  const origFetch = window.fetch;
  if (origFetch)
    window.fetch = function () {
      return track(origFetch.apply(this, arguments));
    };
  const RP = window.Response && Response.prototype;
  const origRead = {};
  if (RP)
    ['json', 'text'].forEach((k) => {
      origRead[k] = RP[k];
      RP[k] = function () {
        return track(origRead[k].apply(this, arguments));
      };
    });
  let loaded = document.readyState === 'complete';
  window.addEventListener('load', () => {
    loaded = true;
    lastBusy = performance.now();
  });
  let fonts = !document.fonts;
  if (document.fonts) document.fonts.ready.then(() => (fonts = true), () => (fonts = true));

  // ---- placeholders: the templates go in, and boxes only shown with data are shown for the wait ----
  // A line the page rewrites (Klee's, a count) has <template data-gk="swap">: what the page wrote there last time
  // stands in for the HTML's own words until the page writes, and those come back if it never does.
  const swapped = [];
  root.querySelectorAll('template[data-gk]').forEach((t) => {
    const f = t.content.cloneNode(true);
    if (t.getAttribute('data-gk') === 'swap') {
      const host = t.parentNode;
      t.remove();
      const own = document.createDocumentFragment();
      while (host.firstChild) own.appendChild(host.firstChild);
      const wrap = document.createElement('span');
      wrap.setAttribute('data-gk', '');
      wrap.style.display = 'contents';
      wrap.inert = true;
      wrap.appendChild(f);
      host.appendChild(wrap);
      swapped.push({ host, own });
      return;
    }
    for (const c of f.children) {
      c.setAttribute('data-gk', '');
      c.inert = true;
    }
    t.replaceWith(f);
  });
  const waiting = (el) => Array.from(el.children).some((c) => c.hasAttribute('data-gk'));
  // (a box with no template of its own, like Farm's "Make it yours", only goes back if the page never answered)
  const shown = Array.from(root.querySelectorAll('[data-gk-show][hidden]')).map((el) => ({ el, own: !waiting(el) }));
  shown.forEach(({ el }) => (el.hidden = false));
  // ...and lists whose layout hangs on a class or style the page gives them as it draws (.is-flat, --n) get it now.
  const dressed = Array.from(root.querySelectorAll('[data-gk-class], [data-gk-style]')).map((el) => {
    const was = { el, cls: el.getAttribute('class'), style: el.getAttribute('style') };
    const add = (el.getAttribute('data-gk-class') || '').split(/\s+/).filter(Boolean);
    if (add.length) el.classList.add(...add);
    const st = el.getAttribute('data-gk-style');
    if (st) el.setAttribute('style', (was.style ? was.style + ';' : '') + st);
    return was;
  });

  const layer = document.createElement('div');
  layer.className = 'gk-layer';
  layer.setAttribute('aria-hidden', 'true');
  root.prepend(layer); // first, so its spot (the top of main) never moves as the lists below fill

  // ---- reading the layout ----
  const MEDIA = new Set(['img', 'svg', 'canvas', 'video', 'picture', 'iframe', 'object']);
  const FIELD = new Set(['input', 'select', 'textarea', 'button']);
  const SKIP = new Set(['script', 'style', 'template', 'noscript', 'link', 'meta', 'dialog', 'br', 'wbr']);
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0;
    const slash = /\/\s*([\d.]+)(%?)\s*\)$/.exec(c);
    if (slash) return slash[2] ? slash[1] / 100 : +slash[1];
    const m = /^rgba?\(([^)]*)\)$/.exec(c);
    if (!m) return 1;
    const p = m[1].split(/[\s,]+/).filter(Boolean);
    return p.length > 3 ? parseFloat(p[3]) : 1;
  };
  // Has a box of its own on screen: a fill, a picture or a border all round (a title's gradient text and a one-side
  // divider line don't count).
  const painted = (cs) => {
    if (alpha(cs.backgroundColor) > 0.04) return true;
    if (cs.backgroundImage !== 'none' && !/text/.test(cs.backgroundClip + ' ' + (cs.webkitBackgroundClip || ''))) return true;
    return ['Top', 'Right', 'Bottom', 'Left'].every(
      (s) => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && alpha(cs['border' + s + 'Color']) > 0.04
    );
  };
  const radius = (cs, w, h) => {
    const v = cs.borderTopLeftRadius;
    const n = parseFloat(v) || 0;
    return /%/.test(v) ? (Math.min(w, h) * n) / 100 : Math.min(n, Math.min(w, h) / 2);
  };
  const range = document.createRange();
  let out;
  let minY;
  let maxY;

  function push(kind, r, rad, clip) {
    const x1 = Math.max(r.left, clip.l);
    const x2 = Math.min(r.right, clip.r);
    const y1 = Math.max(r.top, clip.t);
    const y2 = Math.min(r.bottom, clip.b);
    if (x2 - x1 >= 1 && y2 - y1 >= 1) out[kind].push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1, r: rad });
  }

  function text(node, cs, clip) {
    range.selectNodeContents(node);
    const fs = parseFloat(cs.fontSize) || 14;
    const h = Math.max(6, Math.round(fs * 0.68));
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.bottom < minY || r.top > maxY) continue;
      const y = r.top + (r.height - h) / 2;
      out.t.push({ x: r.left, y, w: r.width, h, fs, clip });
    }
  }

  function visit(el, clip, top) {
    const tag = el.localName;
    if (SKIP.has(tag) || el === layer) return;
    // decoration (aria-hidden, the header's art) and screen-reader-only text have no skeleton; the header's icon does
    if (el.getAttribute('aria-hidden') === 'true' && !el.classList.contains('gi-tb-icon')) return;
    if (el.classList.contains('gi-vh') || el.classList.contains('gi-tb-art')) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    if (cs.display !== 'contents') {
      if (cs.visibility === 'hidden') return;
      if (!top && cs.opacity === '0' && !(el.getAnimations && el.getAnimations().length)) return;
      const r = el.getBoundingClientRect();
      if (r.top > maxY || r.bottom < minY) return;
      if (r.width >= 1 && r.height >= 1) {
        const big = r.height > 64 || r.width > 420;
        const rad = radius(cs, r.width, r.height);
        if (MEDIA.has(tag)) {
          // a picture clipped round by its frame takes the frame's corners
          const p = el.parentElement;
          let pr = rad;
          if (!pr && p) {
            const pc = getComputedStyle(p);
            const b = p.getBoundingClientRect();
            if (pc.overflow !== 'visible' && Math.abs(b.width - r.width) < 3 && Math.abs(b.height - r.height) < 3) pr = radius(pc, b.width, b.height);
          }
          return push('b', r, pr, clip);
        }
        // a key or tab is one block; a button laid out like a row or a card (a list stop, a tile) shows what's in it
        if (FIELD.has(tag) && !big && (tag !== 'button' || (el.childElementCount <= 2 && r.width <= 320))) return push('b', r, rad, clip);
        if (painted(cs)) {
          // a key, tab, chip or tile: one block. A tray (the sunken tab well) or a box: a panel, then what's in it.
          if (!big && r.height <= 44 && r.width <= 320 && !el.classList.contains('gi-tray')) return push('b', r, rad, clip);
          push('s', r, rad, clip);
        }
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')
          clip = { l: Math.max(clip.l, r.left), r: Math.min(clip.r, r.right), t: Math.max(clip.t, r.top), b: Math.min(clip.b, r.bottom) };
      } else if (cs.overflow !== 'visible') return;
    }
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1) visit(n, clip, false);
      else if (n.nodeType === 3 && /\S/.test(n.data)) text(n, cs, clip);
    }
  }

  // ---- drawing it ----
  const px = (v) => Math.round(v * 10) / 10 + 'px';
  function paint() {
    if (done) return;
    if (!layer.isConnected) root.prepend(layer);
    const vh = window.innerHeight;
    minY = -vh * 0.5;
    maxY = vh * 2.5;
    out = { s: [], b: [], t: [] };
    const rr = root.getBoundingClientRect();
    const clip = { l: rr.left, r: rr.right, t: -Infinity, b: Infinity };
    for (let n = root.firstElementChild; n; n = n.nextElementSibling) visit(n, clip, true);

    // one bar per run of text on a line, however many tags it crosses
    out.t.sort((a, b) => a.y - b.y || a.x - b.x);
    let last = null;
    for (const t of out.t) {
      if (last && Math.abs(t.y - last.y) < 1.5 && Math.abs(t.h - last.h) < 2 && t.clip === last.clip && t.x - (last.x + last.w) < t.fs * 0.6 && t.x >= last.x) {
        last.w = Math.max(last.w, t.x + t.w - last.x);
        continue;
      }
      if (last) push('b', { left: last.x, right: last.x + last.w, top: last.y, bottom: last.y + last.h }, Math.min(6, last.h * 0.3), last.clip);
      last = t;
    }
    if (last) push('b', { left: last.x, right: last.x + last.w, top: last.y, bottom: last.y + last.h }, Math.min(6, last.h * 0.3), last.clip);

    const lr = layer.getBoundingClientRect();
    const at = (o) => `left:${px(o.x - lr.left)};top:${px(o.y - lr.top)};width:${px(o.w)};height:${px(o.h)};border-radius:${px(o.r)}`;
    let html = '';
    for (const o of out.s) html += `<i class="gk-s" style="${at(o)}"></i>`;
    for (const o of out.b) html += `<i class="gk-b" style="${at(o)};--l:${px(o.x - lr.left)}"></i>`;
    layer.style.setProperty('--gk-w', px(rr.width));
    layer.style.setProperty('--gk-d', -Math.round(performance.now() % SWEEP) + 'ms');
    layer.innerHTML = html;
  }

  let queued = 0;
  const schedule = () => {
    if (!queued && !done) queued = setTimeout(() => ((queued = 0), paint()), 30);
  };

  // A list the page has started writing drops its placeholders.
  const mo = new MutationObserver((list) => {
    let real = false;
    for (const m of list) {
      if (m.target === layer || layer.contains(m.target)) continue;
      real = true;
      if (m.type !== 'childList') continue;
      for (const n of m.addedNodes)
        if (n !== layer && (n.nodeType === 3 ? /\S/.test(n.data) : n.nodeType === 1 && !n.hasAttribute('data-gk'))) {
          for (const c of Array.from(m.target.children)) if (c.hasAttribute('data-gk')) c.remove();
          break;
        }
    }
    if (real) schedule();
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open'] });
  // a new size (the window, a list filling) redraws in the same frame, so the bones never lag the layout
  const ro = window.ResizeObserver ? new ResizeObserver(() => paint()) : null;
  if (ro) ro.observe(root);
  const EVENTS = [
    [window, 'resize'],
    [document, 'scroll'],
    [root, 'load'],
    [root, 'animationend'],
    [root, 'transitionend'],
  ];
  EVENTS.forEach(([t, e]) => t.addEventListener(e, schedule, { capture: true, passive: true }));
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', schedule);
  paint();

  // ---- showing the page ----
  const picturesIn = () => {
    const vh = window.innerHeight;
    for (const img of root.getElementsByTagName('img')) {
      if (img.complete || img.closest('[data-gk]')) continue;
      const r = img.getBoundingClientRect();
      if (r.width && r.bottom > 0 && r.top < vh) return false;
    }
    return true;
  };
  const announce = () => {
    if (ready) return;
    ready = true;
    document.dispatchEvent(new CustomEvent('gk:ready'));
  };

  function reveal(capped) {
    if (done) return;
    announce();
    done = true;
    mo.disconnect();
    if (ro) ro.disconnect();
    clearTimeout(queued);
    EVENTS.forEach(([t, e]) => t.removeEventListener(e, schedule, { capture: true }));
    if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', schedule);
    if (origFetch) window.fetch = origFetch;
    if (RP) Object.keys(origRead).forEach((k) => (RP[k] = origRead[k]));
    // Lists whose data never came lose their placeholders and go back to how the HTML had them.
    const stale = shown.filter((s) => waiting(s.el) || (s.own && capped)).map((s) => s.el);
    const undress = dressed.filter((d) => waiting(d.el));
    const unswap = swapped.filter((s) => waiting(s.host));
    root.querySelectorAll('[data-gk]').forEach((n) => n.remove());
    stale.forEach((el) => (el.hidden = true));
    unswap.forEach(({ host, own }) => host.appendChild(own));
    undress.forEach(({ el, cls, style }) => {
      if (cls == null) el.removeAttribute('class');
      else el.setAttribute('class', cls);
      if (style == null) el.removeAttribute('style');
      else el.setAttribute('style', style);
    });
    document.documentElement.classList.add('loaded');
    body.classList.remove('gk');
    body.classList.add('gk-in');
    layer.classList.add('is-out');
    setTimeout(() => {
      layer.remove();
      body.classList.remove('gk-in');
    }, 450);
  }

  let quietAt = 0;
  (function check() {
    if (done) return;
    const t = performance.now();
    if (!HOLD && t > CAP) return reveal(true);
    if (loaded && fonts && pending <= 0 && t - lastBusy > 150) {
      if (!quietAt) quietAt = t;
      if (picturesIn() || t - quietAt > 1200) {
        if (HOLD) return announce();
        return reveal();
      }
    } else quietAt = 0;
    setTimeout(check, 60);
  })();
})();
