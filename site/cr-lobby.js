// /clash-royale/ = the Lobby, "the Throne Room" (Oct 31 2026, Adrian's pick). Guide = the Golden Knight (cr.css).
// Order (Nov 13 2026, Adrian's lobby upgrade): 1. Hero: kicker date + battle count in the copy, "Steal the crown" (a random
// deck of the 12 most played, dealt as a hand; Steal another = the next). 2. Every page: game-nav.json (live = cards, soon =
// one line). 3. Crown decks: the 6 best win rates of the 30 most played (Nov 2 2026, Adrian). 4. Win conditions: a bar graph
// of the 8 most played (share of games, win rate under each bar). 5. The Card Wall: every card, brighter = more played
// (?wall= keeps the sort). The Royal Court, then Champions' cards, were cut (Adrian, Nov 13 2026: "not discoverable").
// Every Golden Knight line with [data-when] gets the data's window + how long ago ("Oct 29–30, 2 weeks ago").
// Data = cr-decks.json + cr-cards.json (scripts/cr-meta.mjs, daily). Real numbers only: a failed file says so.
(() => {
  const $ = (id) => document.getElementById(id);
  const { esc, num } = CR;
  const POOL = 12; // Steal another deals from the 12 most played
  const CROWN_POOL = 30; // Crown decks = the best win rates among this many most played (a big sample each, so no lucky streak tops it)
  const ROWS = 3; // full rows on the wall before "Show all" (columns come from the CSS grid, so rows never end ragged)
  const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));

  // ---- 2. Every page (icons = game-nav.json pictures, the game's own menu icons): live pages = cards (group as the overline),
  // "soon" pages = one quiet line under them. No deck data needed, so it never waits for (or fails with) the others.
  // 11layout.js (window.pcJSON, one shared download) loads after this script, hence DOMContentLoaded. ----
  addEventListener('DOMContentLoaded', () => (window.pcJSON || json)('/game-nav.json').then((nav) => {
    const pages = (nav['clash-royale']?.groups || []).flatMap((g) => (g.pages || []).map((p) => ({ ...p, group: g.name })));
    const isLive = (p) => p.link && !p.soon;
    const ico = (p, w) => (p.icon ? `<img src="${esc(p.icon)}" alt="" width="${w}" height="${w}" loading="lazy" decoding="async">` : '');
    const soon = pages.filter((p) => !isLive(p));
    $('crpPages').innerHTML =
      `<div class="crp-live">${pages
        .filter(isLive)
        .map((p) => `<a class="crp-card" href="${esc(p.link)}"><span class="crp-ico" aria-hidden="true">${ico(p, 96)}</span><span class="crp-txt"><small>${esc(p.group)}</small><b>${esc(p.name)}</b><span>${esc(p.sub || '')}</span></span><span class="crp-go" aria-hidden="true">${GO}</span></a>`)
        .join('')}</div>` +
      (soon.length ? `<p class="crp-soon"><span class="crp-soon-k">Coming soon</span>${soon.map((p) => `<span class="crp-soon-i" title="${esc(p.sub || '')}">${ico(p, 40)}${esc(p.name)}</span>`).join('')}</p>` : '');
  }));

  // the window a data file covers + how long ago it ended, for the Golden Knight's lines: " on Oct 29–30 (2 weeks ago)"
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
    // calendar days / weeks (weeks start Monday), not 24-hour blocks: Oct 30 seen on Nov 13 = "2 weeks ago"
    const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const monday = (d) => new Date(day(d).setDate(d.getDate() - ((d.getDay() + 6) % 7)));
    const now = new Date();
    const days = Math.round((day(now) - day(t)) / 864e5);
    const weeks = Math.round((monday(now) - monday(t)) / 6048e5);
    const ago = days < 1 ? 'today' : days < 2 ? 'yesterday' : weeks < 1 ? 'this week' : weeks < 2 ? 'last week' : `${weeks} weeks ago`;
    return ` on ${span} (${ago})`;
  };

  Promise.all([json('/cr-decks.json'), CR.cards()])
    .then(([decks, cards]) => start(decks, cards))
    .catch((e) => {
      console.error(e);
      $('crhDeck').textContent = "The decks didn't load";
      $('crhVar').textContent = 'Refresh the page to try again.';
      $('crhSteal').disabled = true;
      for (const id of ['crlDecks', 'crxChart', 'crwGrid']) $(id).innerHTML = '<p class="crl-fail">This didn\'t load. Refresh the page to try again.</p>';
    });

  function start(data, cards) {
    const { byId } = cards;
    const cardName = (id, e) => (e === 1 ? 'Evo ' : e === 2 ? 'Hero ' : '') + (byId.get(id)?.name || id);
    data.decks.forEach((d) => {
      d.cards = CR.order(d.cards, byId);
      Object.assign(d, CR.name(d.cards, byId));
      d.avg = CR.avgElixir(d.cards, byId);
      // 95% margin -> the verdict on the deck's top edge (same rule as the Decks page)
      const m = 196 * Math.sqrt((d.winRate / 100) * (1 - d.winRate / 100) / d.games);
      d.verdict = d.winRate - m > 50 ? 'win' : d.winRate + m < 50 ? 'loss' : 'flip';
    });
    const byGames = [...data.decks].sort((a, b) => b.games - a.games);
    byGames.forEach((d, i) => (d.rank = i + 1));

    // a hand: 8 card pictures, each a link to "every deck with it" (cost drops only where the cards are big enough)
    const hand = (deck, cost = true) =>
      deck
        .map(
          ([id, e], i) =>
            `<li style="--i:${i}"><a class="crd-card" href="/clash-royale/decks?with=${id}" title="${esc(cardName(id, e))}: every deck with it"><img ${CR.src(id, e)} alt="${esc(cardName(id, e))}" width="150" height="200" loading="lazy" decoding="async">${cost ? `<span class="crd-cost">${byId.get(id)?.elixir ?? '?'}</span>` : ''}</a></li>`,
        )
        .join('');
    const variants = (deck) => CR.specials(deck, byId).join(' · ') || 'No evolutions';
    // every Copy deck key on the page: phones open the game, a computer copies the link (CR.copyDeck)
    const decksOf = new Map();
    document.addEventListener('click', (e) => {
      const k = e.target.closest('[data-copy]');
      if (!k || !decksOf.has(k.dataset.copy)) return;
      e.preventDefault();
      const [deck, tower] = decksOf.get(k.dataset.copy);
      CR.copyDeck(deck, tower, k);
    });
    const copyKey = (deck, tower, cls, label) => {
      const key = CR.key(deck);
      decksOf.set(key, [deck, tower]);
      return `<a class="${cls}" data-copy="${key}" href="${esc(CR.copyLink(deck, tower))}" rel="noopener" title="Open this deck in Clash Royale">${label}</a>`;
    };

    // ---- 1. hero: the battle count in the copy, the day in the kicker ----
    $('crhBattles').textContent = num(data.battles);
    $('crhDate').textContent = 'Updated ' + new Date(data.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const windows = { cards: cards.from && cards.to ? when(cards.from, cards.to) : '' };
    const deckWhen = data.from && data.to ? when(data.from, data.to) : '';
    document.querySelectorAll('[data-when]').forEach((s) => (s.textContent = windows[s.dataset.when] ?? deckWhen));

    // ---- 1. Steal the crown ----
    const pool = byGames.slice(0, POOL);
    let at = -1;
    const steal = () => {
      let n = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && n === at) n = (n + 1) % pool.length;
      at = n;
      const d = pool[n];
      $('crhRank').textContent = 'Most played #' + d.rank;
      $('crhDeck').textContent = d.name;
      $('crhVar').textContent = variants(d.cards) + ' · ' + d.avg.toFixed(1) + ' elixir';
      $('crhWr').textContent = d.winRate.toFixed(1) + '%';
      $('crhGames').textContent = num(d.games) + ' games';
      $('crhHand').innerHTML = hand(d.cards);
      $('crhHand').closest('.crh-steal').dataset.v = d.verdict;
      const copy = $('crhCopy');
      decksOf.set('steal', [d.cards, d.tower]);
      copy.dataset.copy = 'steal';
      copy.href = CR.copyLink(d.cards, d.tower);
      $('crhEdit').href = CR.builderLink(d.cards, d.tower);
      if (!reduced) {
        const c = $('crhCrown');
        c.classList.remove('is-grab');
        void c.offsetWidth;
        c.classList.add('is-grab');
      }
    };
    $('crhSteal').addEventListener('click', steal);
    steal();

    // ---- 2. Crown decks: the most played decks, best win rate first ----
    $('crlDecks').innerHTML = byGames
      .slice(0, CROWN_POOL)
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, 6)
      .map(
        // Nov 13 2026 cleanup: no art behind the name, no crown icons; win rate up beside the name, games + elixir as one
        // quiet line, the pen beside Copy deck. The verdict stays on the top edge.
        (d, i) => `<article class="crl-deck" data-v="${d.verdict}">
  <header class="crl-deck-head">
    <span class="crl-rank" title="Most played #${d.rank}">${i + 1}</span>
    <div class="crl-id"><h3>${esc(d.name)}</h3><p>${esc(variants(d.cards))}</p></div>
    <span class="crl-wr" title="Win rate over ${num(d.games)} games"><b>${d.winRate.toFixed(1)}%</b><small>win rate</small></span>
  </header>
  <ol class="crl-hand" aria-label="Cards">${hand(d.cards)}</ol>
  <footer class="crl-foot">
    <span class="crl-meta">${num(d.games)} games<i aria-hidden="true"></i>${d.avg.toFixed(1)} elixir</span>
    <a class="cr-key crl-pen" href="${CR.builderLink(d.cards, d.tower)}" aria-label="Edit ${esc(d.name)} in the Deck Builder" title="Edit in the Deck Builder">${PEN}</a>
    ${copyKey(d.cards, d.tower, 'cr-key crl-copy', 'Copy deck')}
  </footer>
</article>`,
      )
      .join('');

    // ---- 4. Win conditions, a bar graph: every listed deck's games go to its win condition (decks without one only count
    // in the total). Most played first, so the tallest bar (the peak, brightest) is on the left; y axis = % of games. ----
    const total = data.decks.reduce((s, d) => s + d.games, 0) || 1;
    const wcs = new Map();
    for (const d of data.decks) {
      if (!d.hasWin) continue;
      const w = wcs.get(d.wincon) || { id: d.wincon, games: 0, wins: 0, decks: 0 };
      w.games += d.games;
      w.wins += d.wins ?? (d.winRate * d.games) / 100;
      w.decks++;
      wcs.set(d.wincon, w);
    }
    const topWc = [...wcs.values()].sort((a, b) => b.games - a.games).slice(0, 8);
    const share = (w) => (w.games / total) * 100;
    const peak = topWc.length ? share(topWc[0]) : 0;
    const step = peak <= 8 ? 2 : peak <= 20 ? 5 : 10; // gridline every 2 / 5 / 10 %
    const ceil = Math.max(step, Math.ceil(peak / step) * step);
    const ticks = Array.from({ length: ceil / step + 1 }, (_, k) => k * step);
    const y = (v) => ((v / ceil) * 100).toFixed(2) + '%';
    $('crxChart').innerHTML = topWc.length
      ? `<div class="crx-y" aria-hidden="true"><span class="crx-unit">% of games</span>${ticks.map((v) => `<span style="bottom:${y(v)}">${v}%</span>`).join('')}</div>
<div class="crx-area">
  <div class="crx-grid" aria-hidden="true">${ticks.map((v) => `<i style="bottom:${y(v)}"></i>`).join('')}</div>
  <ol class="crx-bars" style="--n:${topWc.length}">${topWc
    .map((w, i) => {
      const name = byId.get(w.id)?.name || w.id;
      const wr = (w.wins / w.games) * 100;
      return `<li><a class="crx-col${i === 0 ? ' is-peak' : ''}" href="/clash-royale/decks?with=${w.id}" title="${esc(name)}: ${num(w.games)} games over ${w.decks} deck${w.decks > 1 ? 's' : ''}" aria-label="${esc(name)}: ${share(w).toFixed(1)}% of games, ${wr.toFixed(1)}% win rate">
  <span class="crx-track"><span class="crx-bar" style="height:${y(share(w))}"><b>${share(w).toFixed(1)}%</b></span></span>
  <span class="crx-lab"><img ${CR.src(w.id)} alt="" width="150" height="200" loading="lazy" decoding="async"><span class="crx-name">${esc(name)}</span><span class="crx-wr${wr >= 50 ? ' is-up' : ''}">${wr.toFixed(1)}%<small>win rate</small></span></span>
</a></li>`;
    })
    .join('')}</ol>
</div>`
      : '<p class="crl-fail">No win condition has enough games yet. Check back tomorrow.</p>';

    // ---- 5. The Card Wall ----
    const SORTS = [
      ['usage', 'Most used'],
      ['wr', 'Best win rate'],
      ['elixir', 'Elixir'],
    ];
    const url = new URL(location.href);
    let sort = SORTS.some(([k]) => k === url.searchParams.get('wall')) ? url.searchParams.get('wall') : 'usage';
    let all = false;
    const MIN = 100; // a win rate needs 100 games before it's ranked (fewer = greyed at the end)
    const list = cards.cards.filter((c) => c.elixir != null || c.games);
    const maxUse = Math.max(...list.map((c) => c.usage || 0)) || 1;
    $('crwSort').innerHTML = SORTS.map(([k, t]) => `<button type="button" class="crd-st" data-sort="${k}">${t}</button>`).join('');
    const notes = {
      usage: 'Share of decks that run it',
      wr: `Win rate, cards with ${MIN}+ games`,
      elixir: 'Cheapest first',
    };
    const wall = () => {
      const ranked = (c) => (sort === 'wr' ? c.games >= MIN : c.games > 0);
      const sorted = [...list].sort(
        (a, b) =>
          ranked(b) - ranked(a) ||
          (sort === 'wr' ? b.winRate - a.winRate : sort === 'elixir' ? (a.elixir ?? 99) - (b.elixir ?? 99) || b.usage - a.usage : b.usage - a.usage),
      );
      const cols = getComputedStyle($('crwGrid')).gridTemplateColumns.split(' ').length || 8;
      const cap = cols * ROWS;
      const shown = all ? sorted : sorted.slice(0, cap);
      $('crwGrid').innerHTML = shown
        .map((c) => {
          const val = !c.games ? 'Unplayed' : sort === 'wr' ? (c.games >= MIN ? c.winRate.toFixed(1) + '%' : 'Few games') : c.usage.toFixed(1) + '%';
          const tip = `${c.name}: ${c.games ? `in ${c.usage.toFixed(1)}% of decks, ${c.winRate.toFixed(1)}% win rate over ${num(c.games)} games` : 'no games in the top 1,000 yet'}`;
          return `<li><a class="crw-c${ranked(c) ? '' : ' is-cold'}" href="/clash-royale/decks?with=${c.id}" title="${esc(tip)}" style="--u:${Math.sqrt((c.usage || 0) / maxUse).toFixed(3)}"><img ${CR.src(c.id)} alt="${esc(c.name)}" width="150" height="200" loading="lazy" decoding="async"><span class="crd-cost">${c.elixir ?? '?'}</span><span class="crw-v">${val}</span></a></li>`;
        })
        .join('');
      $('crwSort').querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sort === sort));
      $('crwNote').textContent = notes[sort];
      $('crwMore').hidden = list.length <= cap;
      $('crwMore').textContent = all ? 'Show fewer cards' : `Show all ${list.length} cards`;
    };
    $('crwSort').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sort]');
      if (!b) return;
      sort = b.dataset.sort;
      sort === 'usage' ? url.searchParams.delete('wall') : url.searchParams.set('wall', sort);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
      wall();
    });
    $('crwMore').addEventListener('click', () => {
      all = !all;
      wall();
      if (!all) $('crwT').scrollIntoView({ block: 'start' });
    });
    wall();
    // a width change can change the column count (phones fire resize on scroll, so compare the width)
    let w = innerWidth;
    addEventListener('resize', () => innerWidth !== w && ((w = innerWidth), wall()));
  }
})();
