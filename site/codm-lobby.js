/* ============================================================
   CODM LOBBY SECTIONS (/call-of-duty-mobile/, Nov 14 2026). Everything under the hero:
   The Armory, Meta builds, Time to kill, This season, Field Kit, World Championship, Official Videos.
   Styles: codm-lobby.css. Sources (no hand-typed numbers, a source that fails hides its part):
     /codm-weapons.json      every gun + its wiki stats (scripts/codm-feed.mjs, daily)
     /codm-weapons-log.json  the wiki's stat changes, day by day
     /codm-guns.json         our builds; `attachments` = read off a real Gunsmith screenshot
     /codm-season.json       what's in the season (hand-written each season)
     /codm-feed.json         esports (Liquipedia) + the official channel's videos
     ggseason.com            the season's number and dates: the hero's fetch, shared as window.codmGGS
   TTK = Gun Stats' maths (codm-gunstats.js): Multiplayer, base gun, 100 HP,
   shots = ceil(100 / (damage at that distance x hit multiplier)), time = (shots - 1) gaps at the RPM.
   ============================================================ */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const pad = (n) => String(n).padStart(2, '0');
  const json = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const DAY = 864e5;
  const HP = 100;
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
  const RETICLE = '<svg class="cl-reticle" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="1.5"/><path d="M32 2v16M32 46v16M2 32h16M46 32h16"/></svg>';
  const LOCK = '<span class="cl-lock" aria-hidden="true"></span>';

  // q = Gun Stats' ?type= code
  const CLASSES = [
    { cls: 'ar', q: 'ar', name: 'Assault rifles', one: 'Assault rifle', tile: 'Assault' },
    { cls: 'smg', q: 'sm', name: 'SMGs', one: 'SMG' },
    { cls: 'sr', q: 'sr', name: 'Snipers', one: 'Sniper' },
    { cls: 'lmg', q: 'lm', name: 'LMGs', one: 'LMG' },
    { cls: 'sg', q: 'sg', name: 'Shotguns', one: 'Shotgun' },
    { cls: 'marksman', q: 'ma', name: 'Marksman', one: 'Marksman' },
  ];
  const classOf = Object.fromEntries(CLASSES.map((c) => [c.cls, c]));
  // codm-guns.json types -> the wiki's classes
  const TYPE_ONE = { ar: 'Assault rifle', smg: 'SMG', sr: 'Sniper', lmg: 'LMG', sg: 'Shotgun', marksman: 'Marksman', pistol: 'Pistol' };
  // our own Gunsmith crops (the hero's row uses them too); other guns use the file's picture
  const CROPS = { uss9: 'uss9', ak117: 'ak117', krm262: 'krm262', tundra: 'tundra' };

  /* ---- TTK maths (= codm-gunstats.js) ---- */
  const why = (g) => (!g.mp || !g.rpm ? 'No stats on the wiki yet' : g.mp.pellets > 1 ? 'Shotgun pellets' : /burst/i.test(g.fire || '') ? 'Burst fire' : null);
  const dmgAt = (g, m, mode) => {
    const { dmg, at } = g[mode || 'mp'];
    if (dmg.length === 1) return dmg[0];
    if (!at) return null;
    const i = at.findIndex((x) => m < x);
    return dmg[i < 0 ? dmg.length - 1 : i];
  };
  function ttk(g, m, hit) {
    const no = why(g);
    if (no) return { no };
    const d = dmgAt(g, m);
    if (d == null) return { no: 'No ranges on the wiki' };
    const x = hit === 'head' ? g.mp.head : g.mp.chest;
    if (x == null) return { no: 'No head multiplier' };
    const shots = Math.ceil(HP / (d * x) - 1e-9);
    return { ms: Math.round(((shots - 1) * 60000) / g.rpm), shots };
  }
  const fire = (s) => (s ? s.toLowerCase().replace(/^./, (c) => c.toUpperCase()) : '');
  const num = (v) => String(v).replace(/\.0$/, '');

  /* ---- the season (ggseason, read once by the hero script) ---- */
  const season = (window.codmGGS || Promise.reject())
    .then((html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      let ev;
      for (const el of doc.querySelectorAll('script[type="application/ld+json"]')) {
        try { const j = JSON.parse(el.textContent); if (j['@type'] === 'Event') { ev = j; break; } } catch (e) {}
      }
      if (!ev) return null;
      const est = [].concat(ev.additionalProperty || []).find((p) => p.name === 'estimatedEndDate');
      const end = new Date(ev.endDate || (est && est.value));
      if (isNaN(end)) return null;
      const n = (ev.name.match(/Season (\d+)/) || [])[1];
      const title = ev.name.replace(/^.*?Season \d+\s*[:\-–—]?\s*/, '').trim();
      const notes = ev.location && /^https:\/\/www\.callofduty\.com\//.test(ev.location.url || '') ? ev.location.url : '';
      return { num: n ? +n : null, title, notes, start: new Date(ev.startDate), end, est: !!est && !ev.endDate };
    })
    .catch(() => null);

  const weaponsP = json('/codm-weapons.json');
  const buildsP = json('/codm-guns.json');

  /* ============================================================
     THE ARMORY + TIME TO KILL (codm-weapons.json)
     ============================================================ */
  Promise.all([weaponsP, buildsP, json('/codm-weapons-log.json')]).then(([data, builds, log]) => {
    const guns = ((data && data.guns) || []).filter((g) => classOf[g.cls]).map((g) => ({ ...g, id: slug(g.name) }));
    if (!guns.length) {
      $('clArm').hidden = true;
      $('clClassTabs').hidden = true;
      $('clArmEmpty').hidden = false;
      $('ttk').hidden = true;
      return;
    }
    // a gun's build on the Attachments page: verified (a real Gunsmith block) or listed
    const buildOf = (g) => {
      const n = norm(g.name);
      return (builds || []).find((b) => norm(b.name) === n || n.endsWith(norm(b.name)));
    };
    const close = (g) => ttk(g, 10, 'chest');
    const order = (a, b) => {
      const x = close(a), y = close(b);
      if (x.ms == null || y.ms == null) return (x.ms == null) - (y.ms == null) || a.name.localeCompare(b.name);
      return x.ms - y.ms || b.rpm - a.rpm || a.name.localeCompare(b.name);
    };
    const pic = (g, cls) => (g.img ? `<img class="${cls || ''}" src="${esc(g.img)}" alt="" loading="lazy" decoding="async">` : '');

    /* ---- The Armory ---- */
    const st = { cls: 'ar', id: 'ak117', mode: 'mp' };
    if (!guns.some((g) => g.id === st.id)) st.id = guns.filter((g) => g.cls === st.cls).sort(order)[0].id;
    const tabs = $('clClassTabs');
    tabs.innerHTML = CLASSES.map((c) => {
      const n = guns.filter((g) => g.cls === c.cls).length;
      return `<button type="button" class="cl-tab" role="tab" data-cls="${c.cls}" aria-selected="${c.cls === st.cls}">${esc(c.name)}<i>${n}</i></button>`;
    }).join('');

    function rack() {
      const list = guns.filter((g) => g.cls === st.cls).sort(order);
      $('clRackLabel').innerHTML = `${list.length} ${esc(classOf[st.cls].name)} <span>fastest first, 10 m</span>`;
      $('clRack').innerHTML = list
        .map((g) => {
          const t = close(g);
          const sub = t.ms != null ? (t.shots === 1 ? 'One shot' : `${t.ms} ms`) : 'No TTK';
          return `<button type="button" class="cl-gun" data-id="${g.id}" aria-pressed="${g.id === st.id}">` +
            `<span class="cl-gun-pic">${pic(g)}</span><b>${esc(g.name)}</b><small>${sub}</small></button>`;
        })
        .join('');
    }

    function spot() {
      const g = guns.find((x) => x.id === st.id);
      const list = guns.filter((x) => x.cls === g.cls).sort(order);
      const b = buildOf(g);
      const t = close(g);
      const th = ttk(g, 10, 'head');
      const has = g.mp && g.rpm;
      const modes = ['mp', 'br'].filter((m) => g[m] && g[m].dmg && g[m].dmg.length);
      if (!modes.includes(st.mode)) st.mode = modes[0] || 'mp';

      const well = (k, v, u) => `<span><small>${k}</small><b>${v}</b><em>${u}</em></span>`;
      const stats = [
        well('Fire rate', g.rpm ? g.rpm : '–', g.rpm ? 'rpm' : 'not on the wiki'),
        well('Magazine', g.mag ? g.mag : '–', g.mag ? 'rounds' : 'not on the wiki'),
        well('Reload', g.reload ? num(g.reload) + '<i>s</i>' : '–', g.reloadEmpty ? `${num(g.reloadEmpty)} s when empty` : g.reload ? 'with rounds left' : 'not on the wiki'),
        t.ms != null
          ? well('Kill at 10 m', t.shots === 1 ? '1' : t.ms + '<i>ms</i>', t.shots === 1 ? 'one shot, chest' : `${t.shots} shots` + (th.ms != null && th.ms < t.ms ? ` · ${th.ms} ms head` : ''))
          : well('Kill at 10 m', '–', esc(t.no)),
      ].join('');

      // damage by range: one segment per step, widths = the metres it covers (the last one = 15 m past its start)
      let drop = '';
      const m = g[st.mode];
      if (m && m.dmg && m.dmg.length) {
        const at = m.at;
        let segs;
        if (m.dmg.length === 1) segs = [{ d: m.dmg[0], w: 1, r: 'Every range' }];
        else if (at && at.length === m.dmg.length - 1)
          segs = m.dmg.map((d, i) => {
            const a = i ? at[i - 1] : 0;
            const z = i < at.length ? at[i] : a + 15;
            return { d, w: z - a, r: i < at.length ? `${num(a)}–${num(z)} m` : `${num(a)} m+` };
          });
        else segs = m.dmg.map((d) => ({ d, w: 1, r: '' }));
        const mult = [m.chest != null ? `Chest ×${m.chest}` : '', m.head != null ? `Head ×${m.head}` : ''].filter(Boolean).join(' · ');
        drop =
          `<div class="cl-range"><div class="cl-range-head"><p class="cl-label">Damage by range <span>${mult || 'per bullet'}</span></p>` +
          (modes.length > 1
            ? `<div class="cl-seg cl-seg--sm" role="group" aria-label="Mode">${modes.map((x) => `<button type="button" class="cl-tab" data-mode="${x}" aria-pressed="${x === st.mode}">${x.toUpperCase()}</button>`).join('')}</div>`
            : `<span class="cl-chip">${st.mode.toUpperCase()}</span>`) +
          `</div><div class="cl-drop">${segs.map((s, i) => `<span style="flex:${s.w} 1 0"${i === 0 ? ' class="is-top"' : ''}><b>${s.d}${m.pellets > 1 ? `<i>×${m.pellets}</i>` : ''}</b><small>${s.r}</small></span>`).join('')}</div></div>`;
      } else {
        drop = '<div class="cl-range"><p class="cl-none">The wiki has no damage numbers for this gun yet.</p></div>';
      }

      const keys =
        (b ? `<a class="cl-key ${b.attachments ? 'cl-key--red' : ''}" href="/call-of-duty-mobile/attachments?q=${encodeURIComponent(b.name)}">${b.attachments ? 'Verified build' : 'Build'}</a>` : '') +
        (has ? `<a class="cl-key" href="/call-of-duty-mobile/gun-stats?vs=${g.id}">Full stats</a>` : '') +
        (/^https:\/\/callofduty\.fandom\.com\//.test(g.url) ? `<a class="cl-link" href="${esc(g.url)}" target="_blank" rel="noopener">Wiki page</a>` : '');

      $('clSpot').innerHTML =
        `<div class="cl-spot-top"><span class="cl-tag">${esc(classOf[g.cls].one)}</span>${g.fire ? `<span class="cl-chip">${esc(fire(g.fire))}</span>` : ''}` +
        `<span class="cl-spot-n">${pad(list.indexOf(g) + 1)} / ${pad(list.length)}</span></div>` +
        `<h3 class="cl-spot-name">${esc(g.name)}</h3>` +
        `<div class="cl-spot-well">${LOCK}${pic(g)}${RETICLE}</div>` +
        `<div class="cl-stats">${stats}</div>${drop}` +
        `<div class="cl-spot-keys">${keys}</div>`;
    }

    function pick(cls, id) {
      st.cls = cls;
      st.id = id || guns.filter((g) => g.cls === cls).sort(order)[0].id;
      tabs.querySelectorAll('[data-cls]').forEach((x) => x.setAttribute('aria-selected', String(x.dataset.cls === cls)));
      rack();
      spot();
    }
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cls]');
      if (b && b.dataset.cls !== st.cls) pick(b.dataset.cls);
    });
    tabs.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const all = [...tabs.querySelectorAll('[data-cls]')];
      const i = all.findIndex((x) => x.dataset.cls === st.cls);
      const n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length];
      pick(n.dataset.cls);
      n.focus();
    });
    $('clRack').addEventListener('click', (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      st.id = b.dataset.id;
      $('clRack').querySelectorAll('[data-id]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      spot();
      // phones: the card sits above the rack; bring it back into view
      if (window.matchMedia('(max-width: 970px)').matches) $('clSpot').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    $('clSpot').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      st.mode = b.dataset.mode;
      spot();
    });
    pick(st.cls, st.id);
    // the AK117's place in the rack is out of view on a long class: show the picked tile
    const sel = $('clRack').querySelector('[aria-pressed="true"]');
    if (sel) $('clRack').scrollTop = Math.max(0, sel.offsetTop - 8);

    /* ---- Time to kill: the 10 fastest at the picked range ---- */
    const RANGES = [5, 10, 20, 35, 50];
    const race = { m: 10, hit: 'chest' };
    $('clRange').innerHTML = RANGES.map((m) => `<button type="button" class="cl-tab" data-m="${m}" aria-pressed="${m === race.m}">${m} m</button>`).join('');
    function ladder() {
      const rows = guns
        .map((g) => [g, ttk(g, race.m, race.hit)])
        .filter(([, t]) => t.ms != null && t.shots > 1)
        .sort((a, b) => a[1].ms - b[1].ms || b[0].rpm - a[0].rpm)
        .slice(0, 10);
      const q = `&m=${race.m}` + (race.hit === 'head' ? '&hit=head' : '');
      $('clLadder').innerHTML = rows
        .map(([g, t], i) => {
          const pips = t.shots <= 12 ? '<i></i>'.repeat(t.shots) : `<em>${t.shots}</em>`;
          return `<li><a href="/call-of-duty-mobile/gun-stats?vs=${g.id}${q}"${i === 0 ? ' class="is-first"' : ''}>` +
            `<span class="cl-place">${pad(i + 1)}</span><span class="cl-l-pic">${pic(g)}</span>` +
            `<span class="cl-l-name"><b>${esc(g.name)}</b><small>${esc(classOf[g.cls].one)} · ${g.rpm} rpm</small></span>` +
            `<span class="cl-pips" title="${t.shots} shots" aria-label="${t.shots} shots">${pips}</span>` +
            `<span class="cl-ms"><b>${t.ms}</b>ms</span></a></li>`;
        })
        .join('');
      $('clLadderNote').textContent = `Multiplayer, base guns, ${race.hit} hits, 100 health. One-shot guns, shotguns and burst guns are left out.`;
    }
    const seg = (box, key, set) =>
      box.addEventListener('click', (e) => {
        const b = e.target.closest(`[data-${key}]`);
        if (!b) return;
        box.querySelectorAll(`[data-${key}]`).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        set(b.dataset[key]);
        const l = $('clLadder');
        l.classList.remove('is-swap');
        void l.offsetWidth;
        l.classList.add('is-swap');
        ladder();
      });
    seg($('clRange'), 'm', (v) => (race.m = +v));
    seg($('clHit'), 'hit', (v) => (race.hit = v));
    ladder();

    /* ---- the arsenal by class: a tile opens that class in The Armory ---- */
    const withStats = guns.filter((g) => g.mp && g.rpm).length;
    $('clArsenalN').textContent = `${guns.length} guns · ${withStats} with stats`;
    $('clClasses').innerHTML = CLASSES.map((c) => {
      const list = guns.filter((g) => g.cls === c.cls);
      const best = list.slice().sort(order)[0];
      return `<button type="button" class="cl-class" data-go="${c.cls}"><span class="cl-class-pic">${best ? pic(best) : ''}</span>` +
        `<b>${list.length}</b><span>${esc(c.tile || c.name)}</span></button>`;
    }).join('');
    $('clClasses').addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      pick(b.dataset.go);
      $('armory').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    /* ---- wiki changes (codm-weapons-log.json) ---- */
    const changes = (log && log.changes) || [];
    const day = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    $('clLog').innerHTML = changes.length
      ? changes
          .slice(0, 6)
          .map((c) => `<li><span class="cl-when">${day(c.day)}</span><span><b>${esc(c.gun)}</b><small>${esc(c.what)}${c.to != null ? `: ${esc(c.from ?? 'none')} → ${esc(c.to)}` : ''}</small></span></li>`)
          .join('')
      : '<li><span><b>Nothing yet</b><small>When the wiki changes a gun\'s numbers, the change shows here the next day.</small></span></li>';

    /* ---- Field Kit: the Gun Stats card's readout ---- */
    const top = guns.map((g) => [g, close(g)]).filter(([, t]) => t.ms != null && t.shots > 1).sort((a, b) => a[1].ms - b[1].ms)[0];
    if (top) {
      $('clPvGun').textContent = top[0].name;
      $('clPvMs').textContent = top[1].ms + ' ms';
    }
  });

  /* ============================================================
     META BUILDS (codm-guns.json) + the doors' counts
     ============================================================ */
  Promise.all([buildsP, weaponsP]).then(([builds, data]) => {
    builds = builds || [];
    document.querySelectorAll('[data-manifest]').forEach((el) => {
      const list = builds.filter((g) => (g.modes || []).includes(el.dataset.manifest));
      if (!list.length) return;
      const v = list.filter((g) => g.attachments).length;
      el.textContent = `${list.length} guns` + (v ? ` · ${v} verified` : '');
    });
    const wiki = (data && data.guns) || [];
    const verified = builds.filter((b) => b.attachments);
    if (!verified.length) {
      $('clBuilds').hidden = true;
      return;
    }
    $('clBuilds').innerHTML = verified
      .map((b, i) => {
        const n = norm(b.name);
        const w = wiki.find((g) => norm(g.name) === n || norm(g.name).endsWith(n));
        const src = CROPS[n] ? `/images/codm/guns/${CROPS[n]}.webp` : b.img || (w && w.img) || '';
        const t = w ? ttk(w, 10, 'chest') : {};
        const meta = w ? [w.rpm ? `${w.rpm} rpm` : '', w.mag ? `${w.mag} rounds` : '', t.ms != null ? (t.shots === 1 ? 'one shot' : `${t.ms} ms at 10 m`) : ''].filter(Boolean).join(' · ') : '';
        const modes = (b.modes || []).map((m) => (m === 'battleroyale' ? 'BR' : 'MP')).join(' · ');
        const att = Object.entries(b.attachments)
          .map(([k, v]) => `<li><small>${esc(k)}</small><span>${esc(v)}</span></li>`)
          .join('');
        return `<a class="cl-build" href="/call-of-duty-mobile/attachments?q=${encodeURIComponent(b.name)}">${LOCK}` +
          `<span class="cl-build-top"><span class="cl-build-slot">${pad(i + 1)}</span><span class="cl-tag">${esc(TYPE_ONE[b.type] || b.type)}</span><span class="cl-modes">${modes}</span></span>` +
          `<span class="cl-build-well">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : ''}${RETICLE}</span>` +
          `<span class="cl-build-name">${esc(b.name)}</span>` +
          (meta ? `<span class="cl-build-meta">${meta}</span>` : '') +
          `<ul class="cl-att">${att}</ul>` +
          `<span class="cl-go">Open build${ARROW}</span></a>`;
      })
      .join('');
    touchLock($('clBuilds').querySelectorAll('.cl-build'));
  });

  /* ============================================================
     THIS SEASON (codm-season.json) + the Season Countdown card
     ============================================================ */
  Promise.all([json('/codm-season.json'), season]).then(([data, s]) => {
    // Season Countdown card
    if (s && s.end > Date.now()) {
      $('clPvDays').textContent = Math.ceil((s.end - Date.now()) / DAY);
      $('clPvSeason').textContent = (s.num ? `Season ${s.num} · ` : '') + `ends ${s.est ? '~' : ''}` + s.end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
    if (!data || !data.groups || !data.groups.length) return;
    const hist = data.history || [];
    // No ggseason: show the file only while its season is plausibly still on (its last past season ended < 45 days ago).
    if (!s && hist[0] && Date.now() - new Date(hist[0].end + 'T00:00:00Z') > 45 * DAY) return;
    // The game is already on a newer season than the file (it's written by hand from Activision's post): the
    // file's contents would describe the old one, so the box names the new season and points at the official
    // post until the file is updated (the Season Countdown page's rule). Past seasons still show.
    const stale = s && s.num && s.num > data.season;
    if (stale) {
      $('clSeasonNum').textContent = 'S' + s.num;
      $('clSeasonName').textContent = s.title || 'Season ' + s.num;
      $('clSeasonSay').textContent = `Season ${s.num} just dropped and our notes are still being written. Read the official post for now, then come back.`;
      $('clWhatTabs').hidden = true;
      $('clWhat').innerHTML = `<div class="cl-item cl-item--wide"><span class="cl-item-n">!</span><b>The full rundown is on its way</b><p>Everything new in Season ${s.num} lands here once we've gone through Activision's season post.` +
        (s.notes ? ` <a href="${esc(s.notes)}" target="_blank" rel="noopener">Read the official post</a>.` : '') + '</p></div>';
    } else {
      $('clSeasonNum').textContent = 'S' + data.season;
      $('clSeasonName').textContent = data.name;
      $('clSeasonSay').textContent = `Season ${data.season}, ${data.name}. Pick a tab to see what it adds; the battle pass clock is up top, and it doesn't wait.`;
      if (/^https:\/\/www\.callofduty\.com\//.test(data.source || '')) {
        $('clSeasonSrc').href = data.source;
        $('clSeasonSrc').hidden = false;
      }

      // what's in it: one tab per group
      const tabs = $('clWhatTabs');
      tabs.innerHTML = data.groups
        .map((g, i) => `<button type="button" class="cl-tab" role="tab" data-g="${i}" aria-selected="${i === 0}">${esc(g.title)}<i>${g.items.length}</i></button>`)
        .join('');
      const show = (i) => {
        tabs.querySelectorAll('[data-g]').forEach((x) => x.setAttribute('aria-selected', String(+x.dataset.g === i)));
        $('clWhat').innerHTML = data.groups[i].items
          .map((it, k) => `<div class="cl-item"><span class="cl-item-n">${pad(k + 1)}</span><b>${esc(it.name)}</b><p>${esc(it.text)}</p></div>`)
          .join('');
      };
      tabs.addEventListener('click', (e) => {
        const b = e.target.closest('[data-g]');
        if (b) show(+b.dataset.g);
      });
      show(0);
    }

    // dates: live / soon / ended (plain dates = UTC days, ggseason's switch is 00:00 UTC)
    const utc = (d) => new Date(d + 'T00:00:00Z');
    const fmt = (d, o) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC', ...o });
    const rows = (stale ? [] : data.dates || []).map((d) => {
      const a = utc(d.from), z = new Date(utc(d.to).getTime() + DAY);
      const now = Date.now();
      const state = now < a ? 'ahead' : now >= z ? 'done' : 'live';
      const word = { ahead: 'Soon', done: 'Ended', live: 'Live' }[state];
      return `<li class="is-${state}"><span class="cl-state">${state === 'live' ? '<i aria-hidden="true"></i>' : ''}${word}</span>` +
        `<span><b>${esc(d.name)}</b><small>${fmt(a)} – ${fmt(utc(d.to))}</small></span></li>`;
    });
    // the season's own start + end around them (ggseason; the end is often its estimate)
    if (s && s.end > Date.now()) {
      const n = s.num || data.season;
      const md = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (!isNaN(s.start)) rows.unshift(`<li class="is-live"><span class="cl-state"><i aria-hidden="true"></i>Live</span><span><b>Season ${esc(n)} started</b><small>${md(s.start)}</small></span></li>`);
      rows.push(`<li class="is-ahead"><span class="cl-state">Ends</span><span><b>Season ${esc(n)} ends</b><small>${s.est ? 'Around ' : ''}${md(s.end)}${s.est ? ', an estimate from past seasons' : ''}</small></span></li>`);
    }
    if (rows.length) {
      $('clDates').innerHTML = rows.join('');
      $('clDatesBox').hidden = false;
    }

    // past seasons
    if (hist.length) {
      const len = (h) => Math.round((utc(h.end) - utc(h.start)) / DAY);
      $('clPastAvg').textContent = `${Math.round(hist.reduce((n, h) => n + len(h), 0) / hist.length)} days on average`;
      $('clPast').innerHTML = hist
        .map((h) => `<li><span class="cl-past-n">S${+h.season}</span><span><b>${esc(h.name)}</b><small>${fmt(utc(h.start))} – ${fmt(utc(h.end), { year: 'numeric' })}</small></span><span class="cl-past-len">${len(h)}d</span></li>`)
        .join('');
      $('clPastBox').hidden = false;
    }
    $('season').hidden = false;
    rise($('season'));
  });

  /* ============================================================
     WORLD CHAMPIONSHIP: the earlier stages are typed in; the finals (dates, prize, teams, city) come from
     Liquipedia via /codm-feed.json (daily GitHub Action), so they stay right.
     ============================================================ */
  const STAGES = [
    { name: 'Summer Split Open Qualifiers', start: '2026-05-29T00:00:00-07:00', end: '2026-07-05T23:59:00-07:00' },
    { name: 'Points Major (Summer Invitational)', start: '2026-07-10T00:00:00-07:00', end: '2026-07-19T23:59:00-07:00' },
    { name: 'Fall Split Open Qualifiers', start: '2026-08-01T00:00:00-07:00', end: '2026-09-13T23:59:00-07:00' },
    { name: 'Regional Championship (Fall Invitational)', start: '2026-09-20T00:00:00-07:00', end: '2026-09-27T23:59:00-07:00' },
    { name: 'World Championship Finals', start: '2026-11-01T00:00:00-07:00', end: '2026-11-15T23:59:00-07:00' },
  ];
  const clock = {};
  $('clChClock').querySelectorAll('[data-u]').forEach((b) => (clock[b.dataset.u] = b));
  function champ() {
    const now = new Date();
    let marked = false;
    $('clStages').innerHTML = STAGES.map((s) => {
      const a = new Date(s.start), z = new Date(s.end);
      let state = now > z ? 'done' : now >= a ? 'live' : 'ahead';
      if (state === 'ahead' && !marked) state = 'next';
      if (state !== 'done') marked = true;
      const md = { month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' };
      const sameMonth = a.toLocaleDateString('en-US', { month: 'short', timeZone: 'America/Los_Angeles' }) === z.toLocaleDateString('en-US', { month: 'short', timeZone: 'America/Los_Angeles' });
      const when = a.toLocaleDateString('en-US', md) + ' – ' + (sameMonth ? z.toLocaleDateString('en-US', { day: 'numeric', timeZone: 'America/Los_Angeles' }) : z.toLocaleDateString('en-US', md));
      return `<li class="is-${state}"><i aria-hidden="true"></i><span>${esc(s.name)}</span><small>${when}</small></li>`;
    }).join('');
    const next = STAGES.find((s) => now <= new Date(s.end));
    if (!next) {
      $('clChKicker').textContent = '2026 season';
      $('clChNext').textContent = 'Complete';
      $('clChLive').hidden = true;
      Object.values(clock).forEach((b) => (b.textContent = '00'));
      return;
    }
    const live = now >= new Date(next.start);
    const diff = Math.max(0, (live ? new Date(next.end) : new Date(next.start)) - now);
    $('clChKicker').textContent = live ? 'Live now, ends in' : 'Next stage starts in';
    $('clChNext').textContent = next.name;
    $('clChLive').hidden = !live;
    clock.d.textContent = pad(Math.floor(diff / DAY));
    clock.h.textContent = pad(Math.floor((diff / 36e5) % 24));
    clock.m.textContent = pad(Math.floor((diff / 6e4) % 60));
    clock.s.textContent = pad(Math.floor((diff / 1e3) % 60));
  }

  /* ============================================================
     FEED: esports facts + Official Videos (/codm-feed.json)
     ============================================================ */
  const ago = (iso) => {
    const d = Math.floor((Date.now() - new Date(iso)) / DAY);
    return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? d + ' days ago' : new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };
  const ytUrl = (v) => `https://www.youtube.com/${v.short ? 'shorts/' : 'watch?v='}${encodeURIComponent(v.id)}`;
  json('/codm-feed.json').then((f) => {
    const e = f && f.esports;
    if (e && e.start) {
      const fin = STAGES[STAGES.length - 1];
      // Liquipedia gives calendar days; read them as Pacific days like the stages above (the label says so)
      fin.start = e.start + 'T00:00:00-08:00';
      fin.end = (e.end || e.start) + 'T23:59:00-08:00';
      const d = (x, o) => new Date(x + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
      const md = { month: 'short', day: 'numeric' };
      const yr = d(e.end || e.start, { year: 'numeric' });
      const dates = e.end && e.end !== e.start
        ? `${d(e.start, md)} – ${d(e.end, e.start.slice(0, 7) === e.end.slice(0, 7) ? { day: 'numeric' } : md)}, ${yr}`
        : `${d(e.start, md)}, ${yr}`;
      const facts = [
        e.prizeUsd ? ['Prize pool', '$' + e.prizeUsd.toLocaleString('en-US')] : null,
        e.teams ? ['Teams', e.teams] : null,
        ['Finals', dates],
        e.city ? ['City', e.city] : null,
      ].filter(Boolean);
      $('clChFacts').innerHTML = facts.map(([k, v], i) => `<div${i === 0 ? ' class="is-prize"' : ''}><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      if (/^https:\/\/liquipedia\.net\//.test(e.url || '')) $('clChLink').href = e.url;
    }
    champ();

    const vids = ((f && f.videos) || []).slice(0, 12);
    if (!vids.length) return lastSection();
    const lead = vids.find((v) => !v.short) || vids[0];
    const rest = vids.filter((v) => v !== lead).slice(0, 6);
    const L = $('clVidLead');
    L.href = ytUrl(lead);
    L.innerHTML =
      `<span class="cl-vid-thumb"><img src="https://i.ytimg.com/vi/${esc(lead.id)}/maxresdefault.jpg" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=this.src.replace('maxresdefault','hqdefault')">` +
      `<span class="cl-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></span>` +
      `<span class="cl-vid-badge">${ago(lead.published) === 'Today' || ago(lead.published) === 'Yesterday' ? 'New' : 'Latest'}</span></span>` +
      `<span class="cl-vid-body"><b>${esc(lead.title)}</b><small>${ago(lead.published)}</small></span>`;
    $('clVidList').innerHTML = rest
      .map(
        (v) => `<a class="cl-vid" href="${ytUrl(v)}" target="_blank" rel="noopener"><span class="cl-vid-thumb"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy" decoding="async">${v.short ? '<span class="cl-vid-badge">Short</span>' : ''}</span>` +
          `<span class="cl-vid-body"><b>${esc(v.title)}</b><small>${ago(v.published)}</small></span></a>`
      )
      .join('');
    $('videos').hidden = false;
    rise($('videos'));
  });
  champ();
  setInterval(champ, 1000);

  // the videos band is the last one; when it can't show, the band above it takes the bottom margin
  function lastSection() {
    $('esports').classList.add('cl-sec--last');
  }

  /* ============================================================
     MOTION: sections rise in as they scroll into view (only when the script can also take it off);
     touch screens lock onto a card once it's mostly on screen (hover can't).
     ============================================================ */
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const riser = !still && 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); riser.unobserve(e.target); } }), { threshold: 0.08, rootMargin: '0px 0px -40px 0px' })
    : null;
  function rise(el) {
    if (!riser || el.classList.contains('cl-rise')) return;
    // already on screen (a reload halfway down): no animation
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) return;
    el.classList.add('cl-rise');
    riser.observe(el);
  }
  document.querySelectorAll('.cl-sec:not([hidden])').forEach(rise);

  function touchLock(els) {
    if (!window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-lock'); io.unobserve(e.target); } }), { threshold: 0.7 });
    els.forEach((c) => io.observe(c));
  }
  touchLock(document.querySelectorAll('.cl-tool:not(.cl-tool--soon)'));
})();
