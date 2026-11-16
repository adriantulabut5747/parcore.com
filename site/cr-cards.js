// /clash-royale/cards (Nov 13 2026): every card's usage + win rate at the top of Path of Legends.
// Data = /cr-cards.json (every card: games, winRate, usage, evoGames, heroGames) + /cr-decks.json (each card's partners and its
// best listed decks; the page still works without it), both written daily by scripts/cr-meta.mjs.
// The address holds the view: ?q=, ?sort=usage|wr|name (Cheapest = none: the default since Nov 13 2026, Adrian), ?rarity=, ?type=troop|building|spell|evo|hero,
// ?elixir=1..7 (7 = 7+), ?view=table, ?card=<id> (the open panel; it gets its own history entry, so Back closes it).
// Sections: 1. Every card (finder console + grid / table), 2. Usage vs win rate (follows the finder's filters), 3. the card
// panel (<dialog>): numbers, how it's played (normal / evo / hero), played most with, its top decks, links out.
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, num } = CR;
  const MIN = 100; // a win rate needs this many games to be ranked / placed on the chart (same as the lobby's Card Wall)
  const url = new URL(location.href);
  const SORTS = [
    ['elixir', 'Cheapest'],
    ['usage', 'Most used'],
    ['wr', 'Best win rate'],
    ['name', 'A to Z'],
  ];
  const SORT0 = 'elixir'; // the default sort (Nov 13 2026, Adrian: Cheapest first)
  const RARITIES = [
    ['common', 'Common'],
    ['rare', 'Rare'],
    ['epic', 'Epic'],
    ['legendary', 'Legendary'],
    ['champion', 'Champion'],
  ];
  const TYPES = [
    ['troop', 'Troops'],
    ['building', 'Buildings'],
    ['spell', 'Spells'],
    ['evo', 'Evolutions'],
    ['hero', 'Heroes'],
  ];
  const COSTS = [1, 2, 3, 4, 5, 6, 7].map((n) => [String(n), n === 7 ? '7+' : String(n)]);
  const TYPE1 = { troop: 'Troop', building: 'Building', spell: 'Spell' };
  const RAR1 = Object.fromEntries(RARITIES);
  const pick = (k, list) => (list.some(([v]) => v === url.searchParams.get(k)) ? url.searchParams.get(k) : '');
  const state = {
    sort: pick('sort', SORTS) || SORT0,
    rarity: pick('rarity', RARITIES),
    type: pick('type', TYPES),
    elixir: pick('elixir', COSTS),
    q: (url.searchParams.get('q') || '').slice(0, 60),
    view: url.searchParams.get('view') === 'table' ? 'table' : 'grid',
    card: +url.searchParams.get('card') || 0,
  };
  // search: "P.E.K.K.A" / "X-Bow" squash to pekka / xbow; every query word must start a word of the name
  const words = (t) => t.toLowerCase().replace(/[.'\-]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  const pct = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d) + '%' : '–');
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  const ICO = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    decks: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="11" height="15" rx="1.5"/><path d="M19 7v12.5a1 1 0 0 1-1 1H9"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  };

  // the window a data file covers + how long ago it ended (cr-lobby.js when(), same rules): " on Oct 29–30 (2 weeks ago)"
  const when = (from, to) => {
    const f = new Date(from);
    const t = new Date(to);
    const md = (d, o) => d.toLocaleDateString('en-US', o);
    const span =
      md(f, { month: 'short', day: 'numeric' }) === md(t, { month: 'short', day: 'numeric' })
        ? md(t, { month: 'short', day: 'numeric' })
        : f.getMonth() === t.getMonth()
          ? `${md(f, { month: 'short', day: 'numeric' })}–${md(t, { day: 'numeric' })}`
          : `${md(f, { month: 'short', day: 'numeric' })} – ${md(t, { month: 'short', day: 'numeric' })}`;
    const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const monday = (d) => new Date(day(d).setDate(d.getDate() - ((d.getDay() + 6) % 7)));
    const now = new Date();
    const days = Math.round((day(now) - day(t)) / 864e5);
    const weeks = Math.round((monday(now) - monday(t)) / 6048e5);
    const ago = days < 1 ? 'today' : days < 2 ? 'yesterday' : weeks < 1 ? 'this week' : weeks < 2 ? 'last week' : `${weeks} weeks ago`;
    return ` on ${span} (${ago})`;
  };

  Promise.all([CR.cards(), json('/cr-decks.json').catch(() => null)])
    .then(([cards, decks]) => start(cards, decks))
    .catch((e) => {
      console.error(e);
      $('crcGrid').innerHTML = '<li class="crc-fail">The cards didn\'t load. Refresh the page to try again.</li>';
      $('crmChart').innerHTML = '<p class="crc-fail">This didn\'t load. Refresh the page to try again.</p>';
    });

  function start(data, deckData) {
    const { byId } = data;
    const all = data.cards.slice();
    // every card: its 95% range, verdict (win / loss / flip; few = under MIN games), usage rank, form shares
    all.forEach((c) => {
      c.words = words(c.name);
      const p = c.winRate / 100;
      c.margin = c.games ? 196 * Math.sqrt((p * (1 - p)) / c.games) : 0;
      c.verdict = !c.games ? 'none' : c.games < MIN ? 'few' : c.winRate - c.margin > 50 ? 'win' : c.winRate + c.margin < 50 ? 'loss' : 'flip';
      c.evoShare = c.evo & 1 && c.games ? (c.evoGames / c.games) * 100 : null;
      c.heroShare = c.evo & 2 && c.games ? (c.heroGames / c.games) * 100 : null;
    });
    [...all].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)).forEach((c, i) => (c.rank = i + 1));
    const ranked = (c) => c.games >= MIN;

    // the listed decks, by card id (partners + top decks in the panel)
    const decksWith = new Map();
    if (deckData?.decks) {
      deckData.decks.forEach((d) => {
        d.cards = CR.order(d.cards, byId);
        Object.assign(d, CR.name(d.cards, byId));
        const m = 196 * Math.sqrt((d.winRate / 100) * (1 - d.winRate / 100) / d.games);
        d.verdict = d.winRate - m > 50 ? 'win' : d.winRate + m < 50 ? 'loss' : 'flip';
        d.avg = CR.avgElixir(d.cards, byId);
        for (const [id] of d.cards) (decksWith.get(id) || decksWith.set(id, []).get(id)).push(d);
      });
    }

    // ---- banner + the Golden Knight's window ----
    $('cbBattles').textContent = num(data.battles);
    $('cbWhen').textContent = 'Updated ' + new Date(data.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const w = data.from && data.to ? when(data.from, data.to) : '';
    document.querySelectorAll('[data-when]').forEach((s) => (s.textContent = w));

    // ---- the finder console: chips (counts = every card, so they never jump around) ----
    const count = (k, v) => all.filter((c) => matches(c, { ...blank, [k]: v })).length;
    const blank = { rarity: '', type: '', elixir: '', q: '' };
    const chips = (el, key, list, withAll) => {
      el.innerHTML = (withAll ? [['', 'All'], ...list] : list)
        .map(
          ([v, t]) =>
            `<button type="button" class="crd-st" data-k="${key}" data-v="${v}">${key === 'rarity' && v ? `<i class="crc-gem" data-r="${v}" aria-hidden="true"></i>` : ''}${t}${
              withAll && key !== 'elixir' ? `<span>${count(key, v)}</span>` : ''
            }</button>`,
        )
        .join('');
    };
    chips($('crcSort'), 'sort', SORTS, false);
    chips($('crcRarity'), 'rarity', RARITIES, true);
    chips($('crcType'), 'type', TYPES, true);
    chips($('crcCost'), 'elixir', COSTS, true);
    $('crcBar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) {
        state[b.dataset.k] = b.dataset.v || (b.dataset.k === 'sort' ? SORT0 : '');
        return draw();
      }
      // the Filters key: the sort + filter rows fold away under it
      if (e.target.closest('#crcFBtn')) {
        const open = $('crcFilters').hidden;
        $('crcFilters').hidden = !open;
        $('crcFBtn').setAttribute('aria-expanded', open);
        return;
      }
      const v = e.target.closest('[data-view]');
      if (v) {
        state.view = v.dataset.view;
        draw();
      }
      // phones: one tick key, on = the table
      if (e.target.closest('#crcVT')) {
        state.view = state.view === 'table' ? 'grid' : 'table';
        draw();
      }
    });
    // the table's column heads sort too (same state as the Sort row)
    document.querySelector('.crc-tab thead').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sort]');
      if (!b) return;
      state.sort = b.dataset.sort;
      draw();
    });
    const q = $('crcQ');
    q.value = state.q;
    q.addEventListener('input', () => {
      state.q = q.value.slice(0, 60);
      draw();
    });
    $('crcReset').addEventListener('click', () => {
      Object.assign(state, blank);
      q.value = '';
      draw();
    });

    function matches(c, s = state) {
      if (s.rarity && c.rarity !== s.rarity) return false;
      if (s.type === 'evo' ? !(c.evo & 1) : s.type === 'hero' ? !(c.evo & 2) : s.type && c.type !== s.type) return false;
      if (s.elixir && (c.elixir == null || (s.elixir === '7' ? c.elixir < 7 : c.elixir !== +s.elixir))) return false;
      const qw = words(s.q);
      return qw.every((x) => c.words.some((y) => y.startsWith(x)));
    }
    const order = (a, b) =>
      state.sort === 'wr'
        ? ranked(b) - ranked(a) || b.winRate - a.winRate || b.games - a.games
        : state.sort === 'elixir'
          ? (a.elixir ?? 99) - (b.elixir ?? 99) || b.games - a.games
          : state.sort === 'name'
            ? a.name.localeCompare(b.name)
            : b.games - a.games;

    // ---- the address (filters replace the entry; the open card gets its own, see openCard) ----
    const addr = () => {
      const u = new URL(location.href);
      const set = (k, v) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
      set('q', state.q.trim());
      set('sort', state.sort === SORT0 ? '' : state.sort);
      set('rarity', state.rarity);
      set('type', state.type);
      set('elixir', state.elixir);
      set('view', state.view === 'table' ? 'table' : '');
      set('card', state.card || '');
      return u.pathname + u.search + u.hash;
    };

    let shown = [];
    function draw() {
      history.replaceState(history.state, '', addr());
      document.querySelectorAll('#crcBar [data-k]').forEach((b) => b.setAttribute('aria-pressed', (state[b.dataset.k] || (b.dataset.k === 'sort' ? SORT0 : '')) === b.dataset.v));
      document.querySelectorAll('#crcBar [data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === state.view));
      $('crcVT').setAttribute('aria-pressed', state.view === 'table');
      document.querySelectorAll('.crc-tab [data-sort]').forEach((b) => b.closest('th').setAttribute('aria-sort', b.dataset.sort === state.sort ? (state.sort === 'elixir' || state.sort === 'name' ? 'ascending' : 'descending') : 'none'));
      $('crcReset').hidden = !(state.rarity || state.type || state.elixir || state.q.trim());
      // the Filters key counts what's on (sort isn't a filter)
      const on = [state.rarity, state.type, state.elixir].filter(Boolean).length;
      $('crcFN').textContent = on || '';
      $('crcFoot').hidden = $('crcReset').hidden; // the count + Reset only while something narrows the list

      shown = all.filter((c) => matches(c)).sort(order);
      $('crcCount').textContent = shown.length === all.length ? num(all.length) + ' cards' : num(shown.length) + ' of ' + num(all.length) + ' cards';
      $('crcEmpty').hidden = shown.length > 0;
      const table = state.view === 'table';
      $('crcGrid').hidden = table || !shown.length;
      $('crcTabWrap').hidden = !table || !shown.length;
      if (table) $('crcRows').innerHTML = shown.map(row).join('');
      else $('crcGrid').innerHTML = shown.map(tile).join('');
      chart(shown);
    }

    const wrText = (c) => (!c.games ? 'Unplayed' : pct(c.winRate));
    const tags = (c) => (c.evo & 1 ? '<span class="crc-tag crc-tag--evo">Evo</span>' : '') + (c.evo & 2 ? '<span class="crc-tag crc-tag--hero">Hero</span>' : '');
    const label = (c) => `${c.name}: in ${pct(c.usage)} of decks, ${c.games ? pct(c.winRate) + ' win rate over ' + num(c.games) + ' games' : 'no games yet'}`;
    function tile(c) {
      return `<li><button type="button" class="crc-c" data-card="${c.id}" data-v="${c.verdict}" aria-label="${esc(label(c))}">
  <span class="crc-art"><span class="crc-pic"><img ${CR.src(c.id)} alt="" width="150" height="200" loading="lazy" decoding="async"><span class="crd-cost">${c.elixir ?? '?'}</span></span><span class="crc-tags">${tags(c)}</span></span>
  <span class="crc-row"><span class="crc-name">${esc(c.name)}</span><span class="crc-rank">#${c.rank}</span></span>
  <span class="crc-nums"><span><small>Usage</small><b>${pct(c.usage)}</b></span><span class="crc-wr"><small>Win rate</small><b>${wrText(c)}</b></span></span>
</button></li>`;
    }
    function row(c) {
      const share = (v, has) => (has ? (v == null ? '–' : pct(v, 0)) : '<span class="crc-nil">–</span>');
      return `<tr data-v="${c.verdict}">
  <td class="crc-td-n">${c.rank}</td>
  <td><button type="button" class="crc-tc" data-card="${c.id}" aria-label="${esc(label(c))}"><img ${CR.src(c.id)} alt="" width="30" height="40" loading="lazy" decoding="async"><span><b>${esc(c.name)}</b><small>${RAR1[c.rarity] || c.rarity} · ${TYPE1[c.type] || c.type}</small></span></button></td>
  <td class="crc-td-num"><span class="crc-drop">${c.elixir ?? '?'}</span></td>
  <td class="crc-td-num crc-td-use">${pct(c.usage)}</td>
  <td class="crc-td-num crc-td-wr">${wrText(c)}</td>
  <td class="crc-td-num crc-opt">${num(c.games)}</td>
  <td class="crc-td-num crc-opt">${share(c.evoShare, c.evo & 1)}</td>
  <td class="crc-td-num crc-opt">${share(c.heroShare, c.evo & 2)}</td>
</tr>`;
    }
    // a card anywhere on the page (tile, table row, chart point, panel partner) opens its panel
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-card]');
      if (b && !b.closest('.crm-plot')) openCard(+b.dataset.card);
    });

    // ---- 2. Usage vs win rate: x = usage on a square-root scale (the long tail of rare cards spreads out), y = win rate.
    // The domain is every ranked card's, so a filter never rescales the axes; split at 50% and the average card's usage. ----
    const rk = all.filter(ranked);
    const avgUse = all.reduce((s, c) => s + (c.usage || 0), 0) / all.length;
    const xTop = Math.ceil(Math.max(...rk.map((c) => c.usage), 1) / 5) * 5;
    const yLo = Math.floor(Math.min(48, ...rk.map((c) => c.winRate)) / 2) * 2;
    const yHi = Math.ceil(Math.max(52, ...rk.map((c) => c.winRate)) / 2) * 2;
    const X = (v) => Math.sqrt(Math.max(0, v) / xTop) * 100;
    const Y = (v) => ((v - yLo) / (yHi - yLo)) * 100;
    const xTicks = [0, 1, 2.5, 5, 10, 20, 30, 40, 50].filter((v) => v <= xTop);
    const yTicks = Array.from({ length: (yHi - yLo) / 2 + 1 }, (_, k) => yLo + k * 2);
    const tip = document.createElement('div');
    tip.className = 'crm-tip';
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    function chart(list) {
      const pts = list.filter(ranked).sort((a, b) => a.games - b.games); // most played drawn last = on top
      const filtered = list.length !== all.length;
      $('crmNote').textContent =
        `${num(pts.length)} ${pts.length === 1 ? 'card' : 'cards'} with ${MIN}+ games` +
        (filtered ? ', matching your filters above' : '') +
        `. ${num(list.length - pts.length)} with fewer ${list.length - pts.length === 1 ? "isn't" : "aren't"} placed. Usage runs on a square-root scale.`;
      if (!pts.length) {
        $('crmChart').innerHTML = '<p class="crc-fail">No card with 100+ games matches your filters. Take one off to fill the chart.</p>';
        return;
      }
      $('crmChart').innerHTML = `<div class="crm-y" aria-hidden="true"><span class="crm-unit">Win rate</span>${yTicks.map((v) => `<span style="bottom:${Y(v).toFixed(2)}%">${v}%</span>`).join('')}</div>
<div class="crm-plot" id="crmPlot">
  <div class="crm-grid" aria-hidden="true">${yTicks.map((v) => `<i class="${v === 50 ? 'is-50' : ''}" style="bottom:${Y(v).toFixed(2)}%"></i>`).join('')}${xTicks
        .map((v) => `<i class="is-x" style="left:${X(v).toFixed(2)}%"></i>`)
        .join('')}<i class="is-avg" style="left:${X(avgUse).toFixed(2)}%"><span>Average card ${pct(avgUse)}</span></i></div>
  <span class="crm-q crm-q--tl" aria-hidden="true">Hidden gems</span><span class="crm-q crm-q--tr" aria-hidden="true">Meta staples</span>
  <span class="crm-q crm-q--bl" aria-hidden="true">Off-meta</span><span class="crm-q crm-q--br" aria-hidden="true">Overplayed</span>
  ${pts
    .map(
      (c) =>
        `<button type="button" class="crm-pt" data-card="${c.id}" data-v="${c.verdict}" data-r="${c.rarity}" style="left:${X(c.usage).toFixed(2)}%;bottom:${Y(c.winRate).toFixed(2)}%" aria-label="${esc(label(c))}"><img src="${CR.img(c.id)}" alt="" width="30" height="40" decoding="async"></button>`,
    )
    .join('')}
</div>
<div class="crm-x" aria-hidden="true">${xTicks.map((v) => `<span style="left:${X(v).toFixed(2)}%">${v}%</span>`).join('')}<span class="crm-unit">Usage, share of decks</span></div>`;
      const plot = $('crmPlot');
      plot.appendChild(tip);
      let hot = null;
      const show = (b) => {
        if (hot === b) return;
        hot?.classList.remove('is-hot');
        hot = b;
        if (!b) return void (tip.hidden = true);
        b.classList.add('is-hot');
        const c = byId.get(+b.dataset.card);
        tip.replaceChildren();
        const h = document.createElement('b');
        h.textContent = c.name;
        tip.append(h);
        for (const [k, v] of [
          ['Win rate', pct(c.winRate)],
          ['Usage', pct(c.usage)],
          ['Games', num(c.games)],
        ]) {
          const r = document.createElement('span');
          const s = document.createElement('strong');
          s.textContent = v;
          r.append(s, ' ' + k.toLowerCase());
          tip.append(r);
        }
        tip.dataset.v = c.verdict;
        tip.hidden = false;
        // flip the tooltip to the other side near the right / top edge
        const l = parseFloat(b.style.left);
        const t = parseFloat(b.style.bottom);
        tip.style.left = b.style.left;
        tip.style.bottom = b.style.bottom;
        tip.classList.toggle('is-left', l > 62);
        tip.classList.toggle('is-down', t > 70);
      };
      // nearest point within 36px of the pointer (the dots are 30px, so the crowd near 0% stays reachable)
      const near = (e) => {
        let best = null;
        let bd = 36 * 36;
        for (const b of plot.querySelectorAll('.crm-pt')) {
          const r = b.getBoundingClientRect();
          const dx = r.left + r.width / 2 - e.clientX;
          const dy = r.top + r.height / 2 - e.clientY;
          const d = dx * dx + dy * dy;
          if (d < bd) (bd = d), (best = b);
        }
        return best;
      };
      plot.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && show(near(e)));
      plot.addEventListener('pointerleave', () => show(null));
      plot.addEventListener('focusin', (e) => e.target.matches('.crm-pt') && show(e.target));
      plot.addEventListener('focusout', () => show(null));
      plot.addEventListener('click', (e) => {
        const b = e.target.closest('.crm-pt') || hot;
        if (b) openCard(+b.dataset.card);
      });
    }

    // ---- 3. THE CARD PANEL ----
    const dlg = $('crcDlg');
    const box = $('crcDlgIn');
    let form = 0; // the big picture: 0 normal, 1 evolution, 2 hero
    function openCard(id) {
      const c = byId.get(id);
      if (!c || id >= 159000000) return;
      const was = dlg.open;
      if (state.card !== id) form = 0;
      state.card = id;
      panel(c);
      if (!was) {
        dlg.showModal();
        // its own history entry, so a phone's Back closes the sheet instead of leaving the page
        history.pushState({ crc: 1 }, '', addr());
      } else history.replaceState(history.state, '', addr());
      box.scrollTop = 0;
      dlg.scrollTop = 0;
    }
    dlg.addEventListener('close', () => {
      dlg.style.transform = '';
      dlg.classList.remove('is-shutting', 'is-dragging');
      state.card = 0;
      if (history.state?.crc) history.back();
      else history.replaceState(null, '', addr());
    });
    addEventListener('popstate', () => {
      if (dlg.open && !new URL(location.href).searchParams.get('card')) dlg.close();
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) return dlg.close(); // the backdrop
      const k = e.target.closest('[data-act]');
      if (!k) return;
      const act = k.dataset.act;
      if (act === 'close') dlg.close();
      else if (act === 'prev' || act === 'next') step(act === 'next' ? 1 : -1);
      else if (act === 'form') {
        form = +k.dataset.f;
        panel(byId.get(state.card));
      } else if (act === 'copy') {
        e.preventDefault();
        const d = deckOf.get(k.dataset.key);
        if (d) CR.copyDeck(d.cards, d.tower, k);
      }
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
    // ---- phones: pull the sheet down to close it, like the Genshin / Valorant weapon sheets (GI.sheetDrag in genshin-core.js):
    // drag its head down, or pull the content down once it's scrolled to the top (also mid-gesture: scroll up to the top and
    // keep going). Touch events, not pointer: the browser cancels pointers on a scroller. ----
    const phone = () => matchMedia('(max-width: 970px)').matches;
    let drag = null;
    let last = null;
    const shut = () => {
      dlg.classList.add('is-shutting');
      dlg.style.transform = 'translateY(100%)';
      setTimeout(() => dlg.open && dlg.close(), 220);
    };
    dlg.addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches[0];
        last = e.touches.length === 1 && phone() ? { x: t.clientX, y: t.clientY, head: !!e.target.closest('.crc-p-head') && !e.target.closest('button') } : null;
      },
      { passive: true },
    );
    dlg.addEventListener(
      'touchmove',
      (e) => {
        if (!last) return;
        const { clientX: x, clientY: y } = e.touches[0];
        if (!drag && (last.head || dlg.scrollTop <= 0) && y - last.y > Math.abs(x - last.x)) {
          drag = { y, dy: 0, t: performance.now() };
          dlg.classList.add('is-dragging');
        }
        last = { ...last, x, y };
        if (!drag) return;
        if (e.cancelable) e.preventDefault();
        drag.dy = Math.max(0, y - drag.y);
        dlg.style.transform = `translateY(${drag.dy}px)`;
      },
      { passive: false },
    );
    const dragEnd = () => {
      last = null;
      if (!drag) return;
      const fast = drag.dy / (performance.now() - drag.t) > 0.6;
      dlg.classList.remove('is-dragging');
      if (drag.dy > 120 || (fast && drag.dy > 30)) shut();
      else dlg.style.transform = '';
      drag = null;
    };
    dlg.addEventListener('touchend', dragEnd);
    dlg.addEventListener('touchcancel', dragEnd);

    // prev / next walk the cards in the order the grid shows them (the whole set if the open card is filtered out)
    const ring = () => (shown.some((c) => c.id === state.card) ? shown : [...all].sort(order));
    function step(n) {
      const r = ring();
      const i = r.findIndex((c) => c.id === state.card);
      openCard(r[(i + n + r.length) % r.length].id);
    }

    const deckOf = new Map();
    function panel(c) {
      const r = ring();
      const i = r.findIndex((x) => x.id === c.id);
      const forms = [[0, 'Normal']].concat(c.evo & 1 ? [[1, 'Evolution']] : [], c.evo & 2 ? [[2, 'Hero']] : []);
      if (!forms.some(([f]) => f === form)) form = 0;
      const lo = c.winRate - c.margin;
      const hi = c.winRate + c.margin;
      const oneIn = c.usage > 0 ? Math.max(1, Math.round(100 / c.usage)) : 0;
      const verdictText = { win: 'Winning', loss: 'Losing', flip: 'Too close to call', few: `Under ${MIN} games`, none: 'No games yet' }[c.verdict];

      // how it's played: normal / evolution / hero share of its games
      let split = '';
      if (forms.length > 1 && c.games) {
        const parts = [
          [0, 'Normal', Math.max(0, c.games - (c.evoGames || 0) - (c.heroGames || 0))],
          ...(c.evo & 1 ? [[1, 'Evolution', c.evoGames || 0]] : []),
          ...(c.evo & 2 ? [[2, 'Hero', c.heroGames || 0]] : []),
        ];
        split = `<section class="crc-p-sec">
  <h3 class="crc-p-h">How it's played</h3>
  <div class="crc-split" role="img" aria-label="${esc(parts.map(([, n, g]) => `${n} ${pct((g / c.games) * 100, 0)}`).join(', '))}">${parts
    .filter(([, , g]) => g > 0)
    .map(([f, , g]) => `<i data-f="${f}" style="flex:${g}"></i>`)
    .join('')}</div>
  <ul class="crc-split-key">${parts
    .map(
      ([f, n, g]) =>
        `<li data-f="${f}"><img ${CR.src(c.id, f)} alt="" width="30" height="40" loading="lazy" decoding="async"><span><b>${pct((g / c.games) * 100, 0)}</b>${n}</span><small>${num(g)} games</small></li>`,
    )
    .join('')}</ul>
</section>`;
      }

      // played most with + its top decks: the listed decks (50+ games each) that run it
      const ds = (decksWith.get(c.id) || []).slice().sort((a, b) => b.games - a.games);
      const dGames = ds.reduce((s, d) => s + d.games, 0);
      let partners = '';
      let top = '';
      if (!deckData) partners = '<p class="crc-p-none">The decks didn\'t load, so partners and top decks are missing. Refresh the page to try again.</p>';
      else if (!ds.length)
        partners = `<p class="crc-p-none">No deck with ${esc(c.name)} made the list this time (a deck needs ${deckData.floor || 50} games). Its numbers above still count every game.</p>`;
      else {
        const with_ = new Map();
        for (const d of ds) for (const [id] of d.cards) id !== c.id && with_.set(id, (with_.get(id) || 0) + d.games);
        const best = [...with_].sort((a, b) => b[1] - a[1]).slice(0, 8);
        partners = `<section class="crc-p-sec">
  <h3 class="crc-p-h">Played most with<small>${num(ds.length)} listed ${ds.length === 1 ? 'deck' : 'decks'}, ${num(dGames)} games</small></h3>
  <ol class="crc-mates">${best
    .map(([id, g]) => {
      const m = byId.get(id);
      return `<li><button type="button" class="crc-mate" data-card="${id}" title="${esc(m?.name || '')}: in ${pct((g / dGames) * 100, 0)} of these games"><img ${CR.src(id)} alt="${esc(m?.name || '')}" width="60" height="80" loading="lazy" decoding="async"><b>${pct((g / dGames) * 100, 0)}</b></button></li>`;
    })
    .join('')}</ol>
</section>`;
        top = `<section class="crc-p-sec">
  <h3 class="crc-p-h">Its top decks<small>Most played first</small></h3>
  <div class="crc-p-decks">${ds
    .slice(0, 3)
    .map((d) => {
      const key = CR.key(d.cards);
      deckOf.set(key, d);
      return `<article class="crc-pd" data-v="${d.verdict}">
  <header><div><h4>${esc(d.name)}</h4><p>${num(d.games)} games · ${d.avg.toFixed(1)} elixir</p></div><b class="crc-pd-wr">${pct(d.winRate)}</b></header>
  <ol class="crc-pd-hand">${d.cards
    .map(([id, f]) => {
      const n = (f === 1 ? 'Evo ' : f === 2 ? 'Hero ' : '') + (byId.get(id)?.name || id);
      return `<li${id === c.id ? ' class="is-me"' : ''}><button type="button" data-card="${id}" title="${esc(n)}"><img ${CR.src(id, f)} alt="${esc(n)}" width="60" height="80" loading="lazy" decoding="async"></button></li>`;
    })
    .join('')}</ol>
  <footer><a class="cr-key crc-pd-copy" data-act="copy" data-key="${key}" href="${esc(CR.copyLink(d.cards, d.tower))}" rel="noopener" title="Open this deck in Clash Royale">Copy deck</a><a class="cr-key crc-pd-pen" href="${CR.builderLink(d.cards, d.tower)}" aria-label="Edit ${esc(d.name)} in the Deck Builder" title="Edit in the Deck Builder">${ICO.pen}</a></footer>
</article>`;
    })
    .join('')}</div>
</section>`;
      }

      box.innerHTML = `<header class="crc-p-head">
  <span class="crc-p-rank" title="Most used #${c.rank} of ${all.length}">#${c.rank}</span>
  <div class="crc-p-id"><small><i class="crc-gem" data-r="${c.rarity}" aria-hidden="true"></i>${RAR1[c.rarity] || c.rarity} · ${TYPE1[c.type] || c.type} · ${c.elixir ?? '?'} elixir</small><h2 id="crcDlgName">${esc(c.name)}</h2></div>
  <div class="crc-p-nav">
    <button type="button" class="crd-edit" data-act="prev" aria-label="Previous card" title="Previous card (←)">${ICO.prev}</button>
    <span class="crc-p-pos">${i + 1} / ${r.length}</span>
    <button type="button" class="crd-edit" data-act="next" aria-label="Next card" title="Next card (→)">${ICO.next}</button>
    <button type="button" class="crd-edit crc-p-x" data-act="close" autofocus aria-label="Close" title="Close (Esc)">${ICO.close}</button>
  </div>
</header>
<div class="crc-p-body">
  <div class="crc-p-side">
    <div class="crc-p-art" data-f="${form}"><span class="crc-pic"><img ${CR.src(c.id, form)} alt="${esc((form === 1 ? 'Evo ' : form === 2 ? 'Hero ' : '') + c.name)}" width="300" height="400" decoding="async"><span class="crd-cost">${c.elixir ?? '?'}</span></span></div>
    ${forms.length > 1 ? `<div class="crc-p-forms" role="group" aria-label="Card form">${forms.map(([f, n]) => `<button type="button" class="crd-st" data-act="form" data-f="${f}" aria-pressed="${f === form}">${n}</button>`).join('')}</div>` : ''}
  </div>
  <div class="crc-p-main">
    <dl class="crc-p-stats">
      <div class="crc-p-wr" data-v="${c.verdict}" title="${c.games ? `95% sure the real win rate is between ${lo.toFixed(1)}% and ${hi.toFixed(1)}%` : ''}"><dt>Win rate</dt><dd><b>${wrText(c)}</b><small>${verdictText}${c.games >= MIN ? ` · ${lo.toFixed(1)}–${hi.toFixed(1)}%` : ''}</small></dd></div>
      <div><dt>Usage</dt><dd><b>${pct(c.usage)}</b><small>${oneIn ? `About 1 in ${num(oneIn)} decks` : 'Not played'}</small></dd></div>
      <div><dt>Games</dt><dd><b>${num(c.games)}</b><small>${num(Math.round((c.games * c.winRate) / 100))} wins</small></dd></div>
    </dl>
    ${split}
    ${partners}
    ${top}
    <div class="crc-p-keys">
      <a class="cr-key cr-key--red" href="/clash-royale/decks?with=${c.id}">${ICO.decks}Every deck with it</a>
      <a class="cr-key" href="/clash-royale/deck-builder?deck=${c.id}&amp;slots=${form}">${ICO.pen}Build with it</a>
    </div>
  </div>
</div>`;
    }

    draw();
    if (state.card && byId.has(state.card) && state.card < 159000000) {
      // opened from a link: put the page without the card under it, so Back / close lands on the list
      const id = state.card;
      state.card = 0;
      history.replaceState(null, '', addr());
      openCard(id);
    } else if (state.card) {
      state.card = 0;
      history.replaceState(null, '', addr());
    }
  }
})();
