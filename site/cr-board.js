// /clash-royale/leaderboard (Nov 14 2026): the Path of Legends top 1,000 with the deck each one last took into ranked.
// Data = /cr-top.json (scripts/cr-meta.mjs, daily: rank, rating, clan, latest ranked deck, record, form, climb, seen) +
// /cr-cards.json (CR.cards: names, art, rarity) + /cr-decks.json (a player's exact deck in the meta list; optional).
// Older cr-top.json files (the lobby's top 10, Oct 30 2026) lack form / climb / level / clanTag: every one of them is optional.
// The address holds the view: ?q= (name, clan, #tag), ?sort=climb|record (rank = none), ?with=<id>,<id> (last deck has every
// card), ?clan=<tag without #> (or the clan's name when it has no tag), ?deck=<CR.key> (players on that exact deck),
// ?elo=<lo>-<hi> (a bar of the climb), ?page=, ?player=<tag without #> (an open drawer).
// Sections: 1. The ladder (finder console, 50 rows a page, a drawer per row), 2. The climb (rating histogram + cut lines),
// 3. Clans at the top (count, best, average, a dot per member). Sections 2 + 3 need 100+ players.
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, num } = CR;
  const PER = 50;
  const url = new URL(location.href);
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICO = {
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    tag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 7 20M17 4l-2 16M4 9h16M3 15h16"/></svg>',
    twins: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A4.6 4.6 0 0 1 21 18.5"/></svg>',
    crown: '<svg viewBox="0 0 13 10" aria-hidden="true"><path d="M0 2l3 3 3.5-5L10 5l3-3-1 8H1z"/></svg>',
  };
  const SORTS = [
    ['rank', 'Rank'],
    ['climb', 'Climbing'],
    ['record', 'Best record'],
  ];
  const RECORD_MIN = 5; // Best record ranks players with 5+ decided ranked games in their log

  // the day the leaderboard was read + how long ago (cr-lobby.js when(), same calendar rules): " on Nov 14 (today)"
  const when = (t) => {
    t = new Date(t);
    const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const monday = (d) => new Date(day(d).setDate(d.getDate() - ((d.getDay() + 6) % 7)));
    const now = new Date();
    const days = Math.round((day(now) - day(t)) / 864e5);
    const weeks = Math.round((monday(now) - monday(t)) / 6048e5);
    const ago = days < 1 ? 'today' : days < 2 ? 'yesterday' : weeks < 1 ? 'this week' : weeks < 2 ? 'last week' : `${weeks} weeks ago`;
    return ` on ${t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} (${ago})`;
  };
  // search: lower case, accents off, "#" and spaces ignored for tags
  const fold = (s) => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

  Promise.all([json('/cr-top.json'), CR.cards(), json('/cr-decks.json').catch(() => null)])
    .then(([top, cards, decks]) => start(top, cards, decks))
    .catch((e) => {
      console.error(e);
      $('clbList').innerHTML = '<li class="clb-fail">The leaderboard didn\'t load. Refresh the page to try again.</li>';
    });

  function start(data, cards, deckData) {
    const { byId } = cards;
    const cardName = (id, e) => (e === 1 ? 'Evo ' : e === 2 ? 'Hero ' : '') + (byId.get(id)?.name || id);
    const ck = (p) => (p.clanTag ? p.clanTag.replace('#', '') : p.clan); // a clan's key in the address

    // ---- every player: their deck in the game's order + its name, record, search words ----
    const players = (data.players || []).filter((p) => p && p.tag).sort((a, b) => a.rank - b.rank);
    const twins = new Map();
    players.forEach((p) => {
      p.t = p.tag.replace('#', '');
      p.find = fold(p.name) + '\n' + fold(p.clan) + '\n' + p.t.toLowerCase();
      if (p.deck?.length === 8) {
        p.deck = CR.order(p.deck, byId);
        p.key = CR.key(p.deck);
        p.ids = new Set(p.deck.map((c) => c[0]));
        Object.assign(p, { dname: CR.name(p.deck, byId).name, avg: CR.avgElixir(p.deck, byId) });
        twins.set(p.key, (twins.get(p.key) || 0) + 1);
      } else p.deck = null;
      p.wr = p.games ? (p.wins / p.games) * 100 : null;
    });
    const N = players.length;
    // an older file (Oct 30 2026) has no form for anyone: the column goes rather than 10 empty lines
    if (!players.some((p) => p.form)) $('clbBar').closest('.ct-sec').classList.add('clb-noform');

    // the listed meta decks by key: "In our data"
    const meta = new Map();
    for (const d of deckData?.decks || []) meta.set(CR.key(d.cards), d);

    // ---- banner + the Golden Knight's day ----
    $('cbCount').textContent = num(N);
    document.querySelectorAll('[data-count]').forEach((s) => (s.textContent = num(N)));
    if (data.updated) {
      $('cbWhen').textContent = 'Updated ' + new Date(data.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      document.querySelectorAll('[data-when]').forEach((s) => (s.textContent = when(data.updated)));
    }

    // ---- state from the address ----
    const has = (k) => players.some((p) => p[k] != null);
    const sorts = SORTS.filter(([k]) => k === 'rank' || (k === 'climb' ? has('climb') : players.some((p) => p.games >= RECORD_MIN)));
    const eloQ = (url.searchParams.get('elo') || '').match(/^(\d+)-(\d+)$/);
    const state = {
      q: (url.searchParams.get('q') || '').slice(0, 60),
      sort: sorts.some(([k]) => k === url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'rank',
      with: (url.searchParams.get('with') || '').split(',').map(Number).filter((id) => byId.has(id)),
      clan: url.searchParams.get('clan') || '',
      deck: url.searchParams.get('deck') || '',
      elo: eloQ ? [+eloQ[1], +eloQ[2]] : null,
      page: Math.max(1, parseInt(url.searchParams.get('page'), 10) || 1),
    };
    const open = new Set();
    const deep = (url.searchParams.get('player') || '').toUpperCase().replace('#', '');
    if (deep) open.add(deep);
    $('clbQ').value = state.q;

    const save = () => {
      const s = url.searchParams;
      const set = (k, v) => (v ? s.set(k, v) : s.delete(k));
      set('q', state.q);
      set('sort', state.sort === 'rank' ? '' : state.sort);
      set('with', state.with.join(','));
      set('clan', state.clan);
      set('deck', state.deck);
      set('elo', state.elo ? state.elo.join('-') : '');
      set('page', state.page > 1 ? state.page : '');
      set('player', open.size === 1 ? [...open][0] : '');
      history.replaceState(null, '', url.pathname + (s.toString() ? '?' + s : '') + url.hash);
    };

    // ---- the finder: sort chips, the card picker (cards in the players' last decks, most played first) ----
    if (sorts.length > 1)
      $('clbSort').innerHTML = sorts.map(([k, t]) => `<button type="button" class="crd-st" data-sort="${k}">${t}</button>`).join('');
    else $('clbSortRow').hidden = true;
    const inDecks = new Map();
    players.forEach((p) => p.ids?.forEach((id) => inDecks.set(id, (inDecks.get(id) || 0) + 1)));
    $('clbPick').innerHTML = [...inDecks]
      .sort((a, b) => b[1] - a[1] || (byId.get(a[0])?.name || '').localeCompare(byId.get(b[0])?.name || ''))
      .map(([id, n]) => {
        const nm = byId.get(id)?.name || id;
        return `<button type="button" class="crd-pc" data-pick="${id}" title="${esc(nm)}: in ${num(n)} of ${num(N)} players' last deck" aria-label="${esc(nm)}, ${num(n)} players"><img ${CR.src(id)} alt="" width="136" height="200" loading="lazy" decoding="async"><span class="clb-pc-n">${num(n)}</span></button>`;
      })
      .join('');

    const matches = (p) => {
      if (state.q) {
        const q = fold(state.q).trim();
        const qt = q.replace(/^#/, '').replace(/\s+/g, '');
        if (!p.find.includes(q) && !(qt.length >= 3 && p.t.toLowerCase().includes(qt))) return false;
      }
      if (state.with.length && !(p.ids && state.with.every((id) => p.ids.has(id)))) return false;
      if (state.clan && ck(p) !== state.clan) return false;
      if (state.deck && p.key !== state.deck) return false;
      if (state.elo && !(p.elo >= state.elo[0] && p.elo <= state.elo[1])) return false;
      return true;
    };
    const order = (list) => {
      if (state.sort === 'climb') return list.sort((a, b) => (b.climb ?? -1e9) - (a.climb ?? -1e9) || a.rank - b.rank);
      if (state.sort === 'record')
        return list.sort((a, b) => (b.games >= RECORD_MIN) - (a.games >= RECORD_MIN) || (b.wr ?? -1) - (a.wr ?? -1) || b.games - a.games || a.rank - b.rank);
      return list;
    };

    // ---- one row: rank, name + clan, form, rating + climb, the deck as 8 thumbnails; the drawer under it ----
    const form = (p) => {
      if (!p.form) return '<span class="clb-form clb-nil" aria-hidden="true"></span>';
      const w = [...p.form].filter((r) => r === 'W').length;
      const l = p.form.length - w;
      return `<span class="clb-form" title="Newest first: ${w} won, ${l} lost of their last ${p.form.length} ranked games" aria-label="Last ${p.form.length} ranked games: ${w} won, ${l} lost">${[...p.form].map((r) => `<i class="${r === 'W' ? 'is-w' : 'is-l'}"></i>`).join('')}</span>`;
    };
    const climb = (p) =>
      p.climb == null
        ? ''
        : `<small class="clb-climb${p.climb > 0 ? ' is-up' : p.climb < 0 ? ' is-down' : ''}" title="Rating change over their last ${p.span || ''} ranked games">${p.climb > 0 ? '+' : p.climb < 0 ? '−' : '±'}${Math.abs(p.climb)}</small>`;
    const strip = (p) =>
      p.deck
        ? `<span class="clb-strip" aria-label="${esc(p.dname)}">${p.deck.map(([id, e]) => `<img ${CR.src(id, e)} alt="" title="${esc(cardName(id, e))}" width="136" height="200" loading="lazy" decoding="async">`).join('')}</span>`
        : '<span class="clb-strip clb-strip--none">No ranked game in their last 30 battles</span>';
    const rankCell = (p) => `<span class="clb-rank${p.rank <= 3 ? ' is-top' : ''}">${p.rank <= 3 ? ICO.crown : ''}<b>${num(p.rank)}</b></span>`;
    const row = (p) => {
      const isOpen = open.has(p.t);
      return `<li class="clb-row${isOpen ? ' is-open' : ''}" data-tag="${esc(p.t)}">
  <div class="clb-line">
    <button type="button" class="clb-hit" aria-expanded="${isOpen}" aria-controls="clbD-${esc(p.t)}"><span class="crd-sr">${esc(p.name)}, rank ${p.rank}</span></button>
    ${rankCell(p)}
    <span class="clb-who"><b class="clb-name">${esc(p.name)}</b>${p.clan ? `<button type="button" class="clb-clanl" data-clan="${esc(ck(p))}" title="Every ${esc(p.clan)} player in the top ${num(N)}">${esc(p.clan)}</button>` : '<small class="clb-noclan">No clan</small>'}</span>
    ${form(p)}
    <span class="clb-elo"><b>${p.elo ? num(p.elo) : '–'}</b>${climb(p)}</span>
    ${strip(p)}
    <span class="clb-chev" aria-hidden="true">${ICO.down}</span>
  </div>
  ${isOpen ? drawer(p) : ''}
</li>`;
    };

    // the drawer: the whole hand (each card = every deck with it), what the deck is, how it does in our data, the player's log
    const decksOf = new Map();
    const drawer = (p) => {
      const id = `clbD-${esc(p.t)}`;
      const facts = [];
      if (p.games) facts.push(`<div><dt>Ranked record</dt><dd><b>${p.wins}–${p.games - p.wins}</b><small>${p.wr.toFixed(0)}% of their last ${p.games} decided</small></dd></div>`);
      if (p.climb != null) facts.push(`<div><dt>Climb</dt><dd><b class="${p.climb > 0 ? 'is-up' : p.climb < 0 ? 'is-down' : ''}">${p.climb > 0 ? '+' : p.climb < 0 ? '−' : '±'}${Math.abs(p.climb)}</b><small>over ${p.span} ranked game${p.span === 1 ? '' : 's'}</small></dd></div>`);
      if (p.seen) {
        const d = new Date(p.seen);
        facts.push(`<div><dt>Last ranked game</dt><dd><b>${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</b><small>${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, your time</small></dd></div>`);
      }
      if (p.level) facts.push(`<div><dt>King level</dt><dd><b>${p.level}</b></dd></div>`);
      const head = `<div class="clb-d-who"><span class="clb-d-tag">${esc(p.tag)}</span>${p.clan ? `<span>${esc(p.clan)}</span>` : ''}</div>`;
      const tagKey = `<button type="button" class="cr-key clb-tagkey" data-tagcopy="${esc(p.tag)}" title="Copy ${esc(p.tag)}">${ICO.tag}<span>Copy tag</span></button>`;
      if (!p.deck)
        return `<div class="clb-drawer" id="${id}">${head}<p class="clb-d-none">${esc(p.name)} played no ranked 1v1 game in their last 30 battles, so there's no deck to show yet.</p>${facts.length ? `<dl class="clb-facts">${facts.join('')}</dl>` : ''}<div class="clb-d-keys">${tagKey}</div></div>`;
      decksOf.set(p.t, [p.deck, p.tower]);
      const m = meta.get(p.key);
      const tw = (twins.get(p.key) || 1) - 1;
      const tower = byId.get(p.tower)?.name;
      const inData = m
        ? `<p class="clb-d-meta"><b class="${m.winRate >= 50 ? 'is-up' : 'is-down'}">${m.winRate.toFixed(1)}%</b> win rate over ${num(m.games)} games on the Decks list. <a href="/clash-royale/decks?q=${encodeURIComponent(p.dname)}">See it on Decks</a></p>`
        : `<p class="clb-d-meta clb-d-meta--off">This exact deck isn't on the Decks list: it had fewer than 50 games across the top this week.</p>`;
      return `<div class="clb-drawer" id="${id}">
  ${head}
  <div class="clb-d-body">
    <ol class="clb-hand" aria-label="${esc(p.name)}'s deck">${p.deck
      .map(
        ([cid, e], i) =>
          `<li style="--i:${i}"><a class="crd-card" href="/clash-royale/decks?with=${cid}" title="${esc(cardName(cid, e))}: every deck with it"><img ${CR.src(cid, e)} alt="${esc(cardName(cid, e))}" width="136" height="200" loading="lazy" decoding="async"><span class="crd-cost">${byId.get(cid)?.elixir ?? '?'}</span></a></li>`,
      )
      .join('')}</ol>
    <div class="clb-d-side">
      <h3 class="clb-d-name">${esc(p.dname)}</h3>
      <p class="clb-d-var">${esc([...CR.specials(p.deck, byId), p.avg.toFixed(1) + ' elixir', tower].filter(Boolean).join(' · '))}</p>
      ${inData}
      ${tw ? `<button type="button" class="clb-twins" data-deck="${esc(p.key)}">${ICO.twins}<span><b>${num(tw)} other${tw === 1 ? '' : 's'}</b> in the top ${num(N)} played this exact deck</span></button>` : ''}
      ${facts.length ? `<dl class="clb-facts">${facts.join('')}</dl>` : ''}
    </div>
    <div class="clb-d-keys">
      <a class="cr-key cr-key--red clb-copy" data-copy="${esc(p.t)}" href="${esc(CR.copyLink(p.deck, p.tower))}" rel="noopener" title="Open this deck in Clash Royale">Copy deck</a>
      <a class="cr-key clb-pen" href="${CR.builderLink(p.deck, p.tower)}" aria-label="Edit ${esc(p.name)}'s deck in the Deck Builder" title="Edit in the Deck Builder">${ICO.pen}</a>
      ${tagKey}
    </div>
  </div>
</div>`;
    };

    // ---- draw the ladder ----
    let shown = [];
    const draw = (scrollTo) => {
      shown = order(players.filter(matches));
      const pages = Math.max(1, Math.ceil(shown.length / PER));
      state.page = Math.min(state.page, pages);
      const slice = shown.slice((state.page - 1) * PER, state.page * PER);
      $('clbList').innerHTML = slice.map(row).join('');
      $('clbEmpty').hidden = shown.length > 0;
      $('clbList').hidden = !shown.length;
      document.querySelector('.clb-head').hidden = !shown.length;
      $('clbList').dataset.sort = state.sort;

      // the pager: ‹ 1 … 4 5 6 … 20 ›, the picked page raised
      const pg = $('clbPager');
      pg.hidden = pages < 2;
      if (pages > 1) {
        const at = state.page;
        const nums = [...new Set([1, at - 1, at, at + 1, pages].filter((n) => n >= 1 && n <= pages))].sort((a, b) => a - b);
        let html = `<button type="button" class="clb-pg clb-pg--arrow" data-page="${at - 1}" ${at === 1 ? 'disabled' : ''} aria-label="Previous page">${ICO.prev}</button>`;
        nums.forEach((n, i) => {
          if (i && n - nums[i - 1] > 1) html += '<span class="clb-pg-gap" aria-hidden="true">…</span>';
          html += `<button type="button" class="clb-pg" data-page="${n}" aria-pressed="${n === at}" aria-label="Page ${n}">${n}</button>`;
        });
        html += `<button type="button" class="clb-pg clb-pg--arrow" data-page="${at + 1}" ${at === pages ? 'disabled' : ''} aria-label="Next page">${ICO.next}</button>`;
        const lo = (at - 1) * PER + 1;
        html += `<span class="clb-pg-of">${num(lo)}–${num(Math.min(at * PER, shown.length))} of ${num(shown.length)}</span>`;
        pg.innerHTML = html;
      }

      // the finder's state: sort chips, picked cards, the foot (chips + count + Reset) only while something narrows the list
      $('clbSort').querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === state.sort));
      $('clbPick').querySelectorAll('[data-pick]').forEach((b) => (b.dataset.s = state.with.includes(+b.dataset.pick) ? 'with' : ''));
      const chips = [];
      state.with.forEach((id) => chips.push(`<button type="button" class="crd-chip" data-drop="with:${id}" title="Take ${esc(byId.get(id)?.name || '')} off"><img ${CR.src(id)} alt="" width="136" height="200">${esc(byId.get(id)?.name || id)}<span aria-hidden="true">×</span></button>`));
      if (state.clan) {
        const c = players.find((p) => ck(p) === state.clan);
        chips.push(`<button type="button" class="crd-chip clb-chip" data-drop="clan" title="Show every clan">Clan: ${esc(c?.clan || state.clan)}<span aria-hidden="true">×</span></button>`);
      }
      if (state.deck) {
        const c = players.find((p) => p.key === state.deck);
        chips.push(`<button type="button" class="crd-chip clb-chip" data-drop="deck" title="Show every deck">Same deck: ${esc(c?.dname || 'one deck')}<span aria-hidden="true">×</span></button>`);
      }
      if (state.elo) chips.push(`<button type="button" class="crd-chip clb-chip" data-drop="elo" title="Show every rating">Rating ${num(state.elo[0])}–${num(state.elo[1])}<span aria-hidden="true">×</span></button>`);
      $('clbChips').innerHTML = chips.join('');
      const narrowed = state.q || chips.length || state.sort !== 'rank';
      $('clbFoot').hidden = !narrowed;
      $('clbCount').textContent = `${num(shown.length)} of ${num(N)} players`;
      const fn = state.with.length + (state.sort !== 'rank');
      $('clbFN').textContent = fn ? fn : '';
      save();
      if (scrollTo) $('clbT').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    };

    // ---- the finder's keys ----
    let typing;
    $('clbQ').addEventListener('input', () => {
      clearTimeout(typing);
      typing = setTimeout(() => {
        state.q = $('clbQ').value.slice(0, 60);
        state.page = 1;
        draw();
      }, 140);
    });
    $('clbFBtn').addEventListener('click', () => {
      const on = $('clbFilters').hidden;
      $('clbFilters').hidden = !on;
      $('clbFBtn').setAttribute('aria-expanded', on);
    });
    $('clbBar').addEventListener('click', (e) => {
      const s = e.target.closest('[data-sort]');
      const pk = e.target.closest('[data-pick]');
      const drop = e.target.closest('[data-drop]');
      if (s) state.sort = s.dataset.sort;
      else if (pk) {
        const id = +pk.dataset.pick;
        state.with = state.with.includes(id) ? state.with.filter((x) => x !== id) : [...state.with, id];
      } else if (drop) {
        const [k, v] = drop.dataset.drop.split(':');
        if (k === 'with') state.with = state.with.filter((x) => x !== +v);
        else state[k] = k === 'elo' ? null : '';
      } else if (e.target.closest('#clbReset')) {
        Object.assign(state, { q: '', sort: 'rank', with: [], clan: '', deck: '', elo: null });
        $('clbQ').value = '';
      } else return;
      state.page = 1;
      draw();
    });

    // ---- the rows: open / close a drawer, a clan, same deck, copy deck / tag ----
    const flash = (key, text) => {
      const was = key.innerHTML;
      key.textContent = text;
      setTimeout(() => (key.innerHTML = was), 1600);
    };
    $('clbList').addEventListener('click', async (e) => {
      const clan = e.target.closest('[data-clan]');
      const twin = e.target.closest('[data-deck]');
      const copy = e.target.closest('[data-copy]');
      const tag = e.target.closest('[data-tagcopy]');
      const hit = e.target.closest('.clb-hit');
      if (clan) {
        Object.assign(state, { clan: clan.dataset.clan, page: 1 });
        return draw(true);
      }
      if (twin) {
        Object.assign(state, { deck: twin.dataset.deck, page: 1 });
        return draw(true);
      }
      if (copy && decksOf.has(copy.dataset.copy)) {
        e.preventDefault();
        const [deck, tower] = decksOf.get(copy.dataset.copy);
        return CR.copyDeck(deck, tower, copy);
      }
      if (tag) {
        let ok = false;
        try {
          await navigator.clipboard.writeText(tag.dataset.tagcopy);
          ok = true;
        } catch {}
        return flash(tag, ok ? 'Tag copied' : 'Copy failed');
      }
      if (!hit) return;
      const li = hit.closest('.clb-row');
      const t = li.dataset.tag;
      const p = players.find((x) => x.t === t);
      if (open.has(t)) {
        open.delete(t);
        li.querySelector('.clb-drawer')?.remove();
      } else {
        open.add(t);
        li.insertAdjacentHTML('beforeend', drawer(p));
      }
      li.classList.toggle('is-open', open.has(t));
      hit.setAttribute('aria-expanded', open.has(t));
      save();
    });
    $('clbPager').addEventListener('click', (e) => {
      const b = e.target.closest('[data-page]');
      if (!b || b.disabled) return;
      state.page = +b.dataset.page;
      draw(true);
    });

    // a deep link to a player (?player=TAG): their page, their drawer open, scrolled to
    if (deep) {
      const p = players.find((x) => x.t === deep);
      if (p) {
        Object.assign(state, { q: '', with: [], clan: '', deck: '', elo: null, sort: 'rank' });
        state.page = Math.ceil((players.indexOf(p) + 1) / PER);
      } else open.clear();
    }
    draw();
    if (deep && open.size) requestAnimationFrame(() => document.querySelector(`.clb-row[data-tag="${CSS.escape(deep)}"]`)?.scrollIntoView({ block: 'center' }));

    if (N < 100) return; // the climb + clans need a real crowd (an old top-10 file shows the ladder only)

    // ---- 2. The climb: players per rating band (10 or 20 wide), the top 10 / 100 / 1,000 lines over it ----
    const elos = players.map((p) => p.elo).filter(Number.isFinite);
    if (elos.length >= 100) {
      const lo0 = Math.min(...elos);
      const hi0 = Math.max(...elos);
      const bin = hi0 - lo0 > 500 ? 20 : 10;
      const lo = Math.floor(lo0 / bin) * bin;
      const n = Math.floor(hi0 / bin) - lo / bin + 1;
      const bins = Array.from({ length: n }, (_, i) => ({ lo: lo + i * bin, hi: lo + i * bin + bin - 1, n: 0, best: Infinity, worst: 0 }));
      players.forEach((p) => {
        if (!Number.isFinite(p.elo)) return;
        const b = bins[Math.floor((p.elo - lo) / bin)];
        b.n++;
        b.best = Math.min(b.best, p.rank);
        b.worst = Math.max(b.worst, p.rank);
      });
      const peak = Math.max(...bins.map((b) => b.n));
      const step = peak <= 20 ? 5 : peak <= 50 ? 10 : peak <= 120 ? 25 : 50;
      const ceil = Math.ceil(peak / step) * step;
      const ticks = Array.from({ length: ceil / step + 1 }, (_, k) => k * step);
      const span = n * bin;
      const x = (v) => (((v - lo) / span) * 100).toFixed(3) + '%';
      const y = (v) => ((v / ceil) * 100).toFixed(2) + '%';
      // the cut lines: #1's rating, then the rating of the last player inside the top 10 / 100 / 1,000
      const uniq = [1, 10, 100, 1000]
        .filter((r) => r <= N)
        .map((r) => ({ r, elo: players[r - 1]?.elo }))
        .filter((c) => Number.isFinite(c.elo));
      const at = (c) => (c.elo - lo + bin / 2) / span; // the middle of its band
      // x-axis labels every 50 / 100 rating
      const every = span > 400 ? 100 : 50;
      const xt = [];
      for (let v = Math.ceil(lo / every) * every; v <= lo + span; v += every) xt.push(v);
      $('clmChart').innerHTML = `<div class="clm-y" aria-hidden="true"><span class="clm-unit">Players</span>${ticks.map((v) => `<span style="bottom:${y(v)}">${v}</span>`).join('')}</div>
<div class="clm-area">
  <div class="clm-grid" aria-hidden="true">${ticks.map((v) => `<i style="bottom:${y(v)}"></i>`).join('')}</div>
  <ol class="clm-bars" style="--n:${n}">${bins
    .map(
      (b) =>
        `<li><button type="button" class="clm-bar" data-lo="${b.lo}" data-hi="${b.hi}" ${b.n ? '' : 'disabled'} style="--h:${y(b.n)}" title="${num(b.lo)}–${num(b.hi)} rating: ${b.n} player${b.n === 1 ? '' : 's'}${b.n ? ` (#${num(b.best)}${b.worst !== b.best ? `–${num(b.worst)}` : ''})` : ''}" aria-label="${num(b.lo)} to ${num(b.hi)} rating, ${b.n} players"><i></i></button></li>`,
    )
    .join('')}</ol>
  <div class="clm-cuts" aria-hidden="true">${uniq
    .map((c, i) => `<span class="clm-cut${at(c) < 0.1 ? ' is-start' : at(c) > 0.9 ? ' is-end' : ''}${c.r === 1 ? ' is-one' : ''}" style="left:${(at(c) * 100).toFixed(3)}%;--row:${i % 2}"><b>${c.r === 1 ? 'No. 1' : 'Top ' + num(c.r)}</b><small>${num(c.elo)}</small></span>`)
    .join('')}</div>
  <div class="clm-x" aria-hidden="true">${xt.map((v) => `<span style="left:${x(v)}">${num(v)}</span>`).join('')}</div>
</div>`;
      $('clmChart').addEventListener('click', (e) => {
        const b = e.target.closest('[data-lo]');
        if (!b) return;
        Object.assign(state, { elo: [+b.dataset.lo, +b.dataset.hi], page: 1 });
        draw(true);
      });
      $('clmSec').hidden = false;
    }

    // ---- 3. Clans at the top: most players first (then best rank), a dot per member along #1 → #N ----
    const clans = new Map();
    players.forEach((p) => {
      if (!p.clan) return;
      const k = ck(p);
      const c = clans.get(k) || clans.set(k, { k, name: p.clan, ranks: [], elo: 0, n: 0 }).get(k);
      c.ranks.push(p.rank);
      if (Number.isFinite(p.elo)) (c.elo += p.elo), c.n++;
    });
    const topClans = [...clans.values()]
      .filter((c) => c.ranks.length >= 2)
      .sort((a, b) => b.ranks.length - a.ranks.length || a.ranks[0] - b.ranks[0])
      .slice(0, 9);
    if (topClans.length >= 3) {
      const last = players.at(-1).rank;
      const pos = (r) => (((r - 1) / Math.max(1, last - 1)) * 100).toFixed(2) + '%';
      $('clcGrid').innerHTML = topClans
        .map(
          (c, i) => `<li><button type="button" class="clc-box" data-clan="${esc(c.k)}" title="Every ${esc(c.name)} player in the ladder">
  <span class="clc-n"><b>${c.ranks.length}</b><small>players</small></span>
  <span class="clc-id"><small>#${i + 1} clan</small><b>${esc(c.name)}</b><span>Best #${num(c.ranks[0])}${c.n ? ` · Avg ${num(Math.round(c.elo / c.n))}` : ''}</span></span>
  <span class="clc-spread" aria-hidden="true"><span class="clc-track">${c.ranks.map((r) => `<i style="left:${pos(r)}"></i>`).join('')}</span><span class="clc-ends"><small>#1</small><small>#${num(last)}</small></span></span>
</button></li>`,
        )
        .join('');
      $('clcGrid').addEventListener('click', (e) => {
        const b = e.target.closest('[data-clan]');
        if (!b) return;
        Object.assign(state, { clan: b.dataset.clan, page: 1 });
        draw(true);
      });
      $('clcSec').hidden = false;
    }
  }
})();
