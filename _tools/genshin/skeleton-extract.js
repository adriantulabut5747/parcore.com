// Run inside a Genshin page by _tools/genshin/skeletons.py (never shipped). Once genshin-skeleton.js says the page
// has settled, finds every list the page fills from JSON (an element with an id that is empty in the HTML file, or
// holds only a "Loading..." .gi-empty or an earlier <template data-gk>), and copies what the page drew into it as
// inert markup: same tags, classes and words (a <template> is never shown or indexed, and the skeleton draws over
// it anyway), pictures swapped for empty images of the same shape, links / ids / handlers dropped. Only the first ~1000px of each list (300px for lists far down
// the page, ~20 KB at most): enough to fill the screen while the data loads. The result goes in <script id="__gkOut"> for the tool.
(function () {
  const blank = (w, h) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'/%3E`;
  const DROP = new Set([
    'id', 'href', 'src', 'srcset', 'sizes', 'for', 'name', 'value', 'title', 'tabindex', 'autofocus', 'loading', 'decoding',
    'fetchpriority', 'target', 'rel', 'download', 'placeholder', 'xlink:href', 'action', 'method', 'contenteditable',
    'draggable', 'popovertarget', 'form', 'list', 'pattern', 'autocomplete', 'autocorrect', 'autocapitalize', 'spellcheck',
    'inputmode', 'enterkeyhint', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-owns', 'aria-activedescendant',
    'aria-label', 'alt', 'datetime', 'checked', 'selected',
  ]);

  function clean(c, live) {
    for (const a of Array.from(c.attributes)) {
      const k = a.name;
      if (DROP.has(k) || k.startsWith('on') || (k.startsWith('data-') && a.value.length > 80)) c.removeAttribute(k);
      else if (k === 'style' && /url\(/.test(a.value)) c.setAttribute('style', a.value.replace(/url\([^)]*\)/g, 'none'));
    }
    if (c.localName === 'img') {
      const w = live.naturalWidth || +live.getAttribute('width') || Math.round(live.getBoundingClientRect().width) || 1;
      const h = live.naturalHeight || +live.getAttribute('height') || Math.round(live.getBoundingClientRect().height) || 1;
      c.setAttribute('src', blank(w, h));
      c.setAttribute('alt', '');
    }
  }

  // Copies `from`'s children into `to`, down to `lim` (a page y) and within `left` characters. Skips what is off to
  // the side (the rest of a sideways scroller) and keeps at most 3 hidden siblings (closed tabs, folded parts).
  let left = 0;
  function copy(from, to, lim, nodes) {
    let hiddenKept = 0;
    for (const n of nodes || from.childNodes) {
      if (left <= 0) return;
      if (n.nodeType === 3) {
        const t = n.data.replace(/\s+/g, ' ');
        left -= t.length;
        to.appendChild(document.createTextNode(t));
        continue;
      }
      if (n.nodeType !== 1 || /^(script|template|dialog|style|source)$/.test(n.localName)) continue;
      const r = n.getBoundingClientRect();
      if (r.width || r.height) {
        if (r.top > lim || r.left > innerWidth + 40 || r.right < -40) continue;
      } else if (++hiddenKept > 3 || n.outerHTML.length > 2000) continue;
      const c = n.cloneNode(false);
      clean(c, n);
      left -= c.outerHTML.length;
      // An icon's size is its <svg> box, so the drawing inside can go; a part drawn invisible (the other days'
      // panels stacked under today's) keeps only its shell, so the budget goes on what shows.
      if (c.localName !== 'svg' && getComputedStyle(n).visibility !== 'hidden') copy(n, c, lim);
      to.appendChild(c);
    }
  }

  function template(el, nodes) {
    const main = document.querySelector('main.gi').getBoundingClientRect();
    const r = (nodes ? nodes[0] : el).getBoundingClientRect();
    const lim = r.top + (r.top - main.top > 1800 ? 300 : 1000);
    const box = el.cloneNode(false);
    left = 20000;
    copy(el, box, lim, nodes);
    for (const n of Array.from(box.childNodes)) {
      if (n.nodeType === 3 && !/\S/.test(n.data)) n.remove();
      else if (n.nodeType === 3) {
        const s = document.createElement('span');
        n.replaceWith(s);
        s.appendChild(n);
      }
    }
    return box.innerHTML;
  }

  async function run() {
    const src = await (await fetch(location.pathname, { cache: 'no-store' })).text();
    const sdoc = new DOMParser().parseFromString(src, 'text/html');
    const smain = sdoc.querySelector('main.gi');
    const out = { lists: {}, skipped: [] };
    if (!smain) return out;
    for (const s of smain.querySelectorAll('[id]')) {
      if (s.closest('dialog, template, svg')) continue; // an <svg> filled with an icon keeps its own box
      const kids = Array.from(s.childNodes).filter(
        (n) => !(n.nodeType === 8 || (n.nodeType === 3 && !/\S/.test(n.data)) || (n.nodeType === 1 && n.matches('template[data-gk]')))
      );
      const empty = !kids.length || (kids.length === 1 && kids[0].nodeType === 1 && kids[0].classList.contains('gi-empty'));
      const words = kids.length && kids.every((n) => n.nodeType === 3); // a line of text the page may rewrite
      const el = document.getElementById(s.id);
      if (!empty && !words) {
        // a box with its own HTML that is hidden in the file and shown by the page: shown for the wait too
        const r = el && el.getBoundingClientRect();
        if (s.hidden && el && !el.hidden && (r.width || r.height))
          out.lists[s.id] = { html: '', showOnly: true, show: true, addClass: '', addStyle: '' };
        else if (el && !s.hidden) {
          // a box with its own HTML the page adds a run of things to (Tier list: the tiers, before "+ Add tier"):
          // a template of just that run, to go in at the same spot
          const own = Array.from(s.children).filter((c) => c.localName !== 'template');
          const live = Array.from(el.children);
          const same = (a, b) => a.localName === b.localName && (a.id || '') === (b.id || '') && (a.classList[0] || '') === (b.classList[0] || '');
          let j = 0;
          let at = -1;
          const added = [];
          live.forEach((c, i) => {
            if (j < own.length && same(own[j], c)) j++;
            else {
              if (at < 0) at = j;
              added.push(i);
            }
          });
          const run = added.length && added[added.length - 1] - added[0] + 1 === added.length;
          const nodes = added.map((i) => live[i]);
          if (j === own.length && run && nodes.some((n) => n.getBoundingClientRect().height > 0))
            out.lists[s.id] = { html: template(el, nodes), at, show: false, addClass: '', addStyle: '' };
        }
        continue;
      }
      if (words) {
        if (el && el.textContent.trim() && el.textContent.replace(/\s+/g, ' ').trim() !== s.textContent.replace(/\s+/g, ' ').trim())
          out.lists[s.id] = { html: template(el), swap: true, show: false, addClass: '', addStyle: '' };
        continue;
      }
      if (!el || !el.children.length) {
        out.skipped.push(s.id + ': nothing drawn');
        continue;
      }
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) {
        out.skipped.push(s.id + ': not shown');
        continue;
      }
      // Classes / inline styles the page gave the list as it drew (layout ones like .is-flat or --n), pictures left out.
      const had = new Set((s.getAttribute('class') || '').split(/\s+/));
      const addClass = Array.from(el.classList).filter((c) => !had.has(c)).join(' ');
      const addStyle = Array.from(el.style)
        .filter((p) => el.style.getPropertyValue(p) !== s.style.getPropertyValue(p) && !/url\(/.test(el.style.getPropertyValue(p)))
        .map((p) => `${p}: ${el.style.getPropertyValue(p)}`)
        .join('; ');
      out.lists[s.id] = { html: template(el), show: !!(s.hidden && !el.hidden), addClass, addStyle };
    }
    return out;
  }

  const done = (o) => {
    const s = document.createElement('script');
    s.type = 'application/json';
    s.id = '__gkOut';
    s.textContent = JSON.stringify(o).replace(/</g, '\\u003c');
    document.body.appendChild(s);
  };
  document.addEventListener(
    'gk:ready',
    () => setTimeout(() => run().then(done, (e) => done({ error: String(e && e.stack || e) })), 500),
    { once: true }
  );
})();
