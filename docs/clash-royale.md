# Clash Royale

Moved out of CLAUDE.md on Nov 1 2026, unchanged. Paths like `parcore.com/docs/x.md` are relative to the outer folder.

## Clash Royale (`/clash-royale/`, planned, not started)

📖 **Read [`parcore.com/docs/clash-royale-plan.md`](parcore.com/docs/clash-royale-plan.md) before
building any Clash Royale page or `cr-` file.** Tabs (Adrian, Oct 30 2026): Lobby / Meta (Decks, Cards) /
Players (Leaderboard, Clan + River Race, player page) / Tools (Deck builder, Upgrade calculator, Decks for
you). Look (Adrian, Oct 30 2026): CoC look "far more different" = outlined titles, fan kit art, a guide. **Oct 31 2026
(Adrian): titles = Orbitron Title on every CR page (Nov 12 2026; Tourney italic before) (Lilita One is gone: never bring it back); guide = the
GOLDEN KNIGHT** (replaced the Red King; label "Golden Knight", `.cv-face.cr-knight`, faces in `images/clash-royale/knight/`:
`face` smirk = default, `face-laugh` joke, `face-mew` a line about his looks, `face-shock` crying = "Oh no!" line, `full` =
his whole render; all baked by cr-assets.py). Voice = his card text ("luxurious hair and outstanding flexibility.
Demonstrates his aerobics skills on demand") + battle lines ("Oh hi!", sings "Golden Knight!", laughs): cheerful, vain about
hair / jawline / armor, stretches, dashes, never mean. Details: cr.css "THE GOLDEN KNIGHT". Still OPEN: own Worker. **Decks** (`/clash-royale/decks`, Oct 30 2026,
unlisted until Adrian QCs) = the first page: `cr.css` + `cr-core.js` shared, `cr-decks.css/.js`; pictures baked by
`python scripts/cr-assets.py`.
**Decks v2 + Deck Builder (Oct 31 2026, Adrian to QC):** a deck = a real hand (8 cards 4 x 2, 2 decks a row on desktop, 1 on
phones), named by `CR.name` (win condition + avg elixir / partner: "2.6 Hog", "Giant Graveyard"; check every name with
`node _tools/cr-names-test.mjs`), win rate with its 95% margin ("Winning / Coin flip / Losing"), elixir curve, the CoC army
card bar (flame like = Firestore `layoutLikes/cr-decks` keyed by `CR.key`, grey Copy deck, share = our Deck Builder link),
a pen into `/clash-royale/deck-builder` (`?deck=<ids>&slots=<0/1 evo/2 hero>&tt=`, `CR.builderLink`), playstyle chips
(`?style=`), a tap on a card = "decks with it". (The meta map was cut in the Oct 31 cleanup, below.)
Builder (`cr-builder.js/.css`, links cr-decks.css): max 2 evo / 2 hero / 3 special (from the battle data), "In our data" =
this exact deck's numbers or the meta decks sharing most cards; phones get a docked deck strip (`.crb-dock`).
**Decks v3 (Oct 31 2026, Adrian: "overall design buff", to QC):** every card `<img>` gets `CR.src(id, form)` = src + its
rarity frame (cr.css "RARITY FRAMES": drop-shadow rim on the picture's shape; rare orange, epic purple, evo purple glow,
hero gold). New on Decks: "The meta right now" (cr-decks.js `snapshot()`: Most used cards | Evolutions + heroes, grey
bars on one subgrid), the finder console `.crd-find` (`.lb-search` over deck + card names `?q=`, Filter by card, Sort
`?sort=`, playstyle, Reset), the win condition's art behind each deck name, crowns on #1-3, verdict colour on the top
edge, and Ask the King (FAQ + feedback box; `.crq` + the `.qa-*` copy in cr.css). Styles: cr-decks.css "v3".
**Cleanup (Oct 31 2026, Adrian: "doing too much", wants it cleaner + more professional):** removed the Surest winner hero
(it repeated the list on a thin sample), the meta map, the Speed filter (`?elixir=`), each deck's elixir curve (Adrian
dislikes it on the card), the "Coin flip ±8.3" verdict label and the 35-65% win rate strip (`.crd-strip`; Adrian couldn't read it: the edge
colour carries the verdict, the 95% range is a hover title on the win rate; FAQ / How it's counted talk about the edge), and the sort tray under the banner (sort = a finder row now). The rest of the
deck card (Games / Wins / Usage, art, verdict edge) is his pick: keep it. On a wide deck (container
>= 540px) the like / Copy deck / share bar sits in the bottom-right corner beside the hand (`.crd-body` areas). Red stays for the main keys only. Don't add
the removed pieces back without asking.
**Lobby `/clash-royale/` = "the Throne Room"** (Oct 31 2026, Adrian picked it from 3 pitches; to QC): `cr-lobby.css/.js`
(+ cr-decks.css for the hands). Hero art = `images/clash-royale/lobby/throne.webp` (Adrian's skeleton-reaching-for-the-crown
still, 1000px, not in the fan kit): desktop = top-right at about its own size, fading left + down, copy and the **Steal the
crown** console along the bottom (a full-bleed cover blurred it and hid the crown under the title); phones = art on top cropped
to the hand + crown. Steal = a random deck of the 12 most played, dealt as a hand (red key), Copy / pen beside it. Then Crown
decks (top 6, phones 3), **The Royal Court** (cr-top.json top 10 over the Champions art `lobby/court.webp`: podium 2 | 1 | 3
wearing 3 / 2 / 1 crowns, rows 4-10; a player whose last 30 battles had no ranked game has `deck: null` and says so), **The
Card Wall** (every card, brighter = more played, 3 full rows then "Show all", `?wall=wr|elixir`), Every page (game-nav.json
tabs as columns + the Golden Knight's render), Ask the Golden Knight (FAQ + feedback box). No player search until a CR Worker
exists (Adrian: front end only). The home tile is still "soon". **Live since Oct 30 2026:** the crawl -- `scripts/cr-meta.mjs` + `.github/workflows/cr-meta.yml` (daily 23:00 UTC, secret
`CR_API_KEY`, no key = a warning, no change) -> `data/cr/<day>.json` (private, 7 kept) -> `site/cr-decks.json`,
`cr-cards.json`, `cr-top.json` (no page reads them yet). API answers (evo/hero codes, tower ids, River Race
shape, no events endpoint): the plan's section 7.

**Nov 2 2026 (Adrian):** Crown decks = the 6 best win rates among the **30 most played** decks (`CROWN_POOL` in cr-lobby.js;
Adrian picked this over "highest win rate overall", which lets a thin 50-game deck top it); the rank badge is the win-rate
place, hover = its most-played rank. The Royal Court shows each player's win rate over the ranked games in their last 30
battles (cr-meta.mjs writes `games` / `wins` into cr-top.json; `games: 0` or missing = hidden). Decks page: "The meta right
now" removed (HTML, `snapshot()`, `.crs-*` CSS); don't bring it back. Every CR title (`.ct-title`, `.cb-title`, the hero) is
uppercase (cr.css TITLES). Lobby hero copy is vertically centred on desktop. **Nav icons** = the game's own menu icons from
the fan kit (`NAV` in cr-assets.py -> `images/clash-royale/nav/*.webp`, 96px; lobby = King tower, meta = battle swords, decks =
cards tab, cards = Book of Cards, players = friends, leaderboard = Path of Legends, river race = clan wars, tools = Builder's
Workshop, deck builder = golden elixir, upgrade = wild card, for you = star level); game-nav.json `img` (tabs) / `icon`
(pages). **Lobby v2 (Nov 13 2026, Adrian: "make it belong to the other pages", professional + clean; to QC):** the hero hugs its
content like /coc/ (no 100svh floor; 104px top pad because `.coc-main` starts under the fixed 64px bars), **every hero face is
Orbitron** (`.crh *` = 'Orbitron Title'; the one line of copy is Sora, never Oxanium), the fact tray (Battles / Decks / Top
rating / Updated) is **gone** (Adrian: "AI slop" tags; the battle count lives in the copy, the date in the kicker), the left
column is centred vertically and carries the Steal console, the throne art fills the right with the crown clear. /coc/'s
title finish (silver sheen + breathing red line, pulsing kicker dots). Order now: hero, **Every page** (moved up; live pages
= cards, "soon" = one quiet line, Golden Knight render dropped), Crown decks (cleaned: no art behind the name, no crown icons,
win rate beside the name, "games · elixir" line, pen beside Copy deck), **Win conditions** (a bar graph, Adrian: "more
technical": the 8 most played by share of the listed decks' games, most played first so the peak bar (brightest) is on the
left, y axis + gridlines every 2 / 5 / 10 %, win rate under each bar; decks without one = `hasWin: false` from `CR.name`,
skipped), The Card Wall (unchanged, Adrian loves it), FAQ. **The Royal Court and its replacement Champions' cards are both
cut** (Adrian: "useless, not discoverable"); the lobby no longer reads cr-top.json. **Every section talks through a Golden
Knight bubble** (no plain `.ct-sub` lines), and every line about the data says its window + how long ago (`[data-when]`,
filled by `when()` in cr-lobby.js from the file's from / to: " on Oct 29–30 (2 weeks ago)", calendar weeks starting Monday).
`lobby/court.webp` and `knight/full.webp` are unused by the lobby now.
**Cards `/clash-royale/cards` (Nov 13 2026, to QC):** `cards.html` + `cr-cards.css/.js` (on cr.css + cr-decks.css: the
finder console `.crd-find`, `.crd-st` chips, `.crd-cost` drops). game-nav.json Cards is live (no sidebar / search entry,
like Decks). Order: banner, **Every card** = finder (search `?q=` + a **Filters** key that unfolds Sort
`?sort=usage|wr|name` (Cheapest = the default), Rarity `?rarity=`, Type `?type=troop|building|spell|evo|hero`, Elixir `?elixir=1..7`, 7 = 7+) +
a Grid / Table switch (`?view=table`; table heads sort too). Tile = art in a mat, name + usage rank, Usage | Win rate; the
verdict (Decks' 95% rule, `MIN` = 100 games, fewer = grey) is the win rate's colour only. **Usage
vs win rate** = a scatter of every card with 100+ games (square-root x so the rare cards spread out, fixed domain so
filters never rescale), split at 50% and the average card's usage, corner words Hidden gems / Meta staples / Off-meta /
Overplayed; it follows the finder's filters. (Close cousin of the meta map cut from Decks on Oct 31: own section, easy to
drop.) Then How it's counted. **The card panel** = one `<dialog>` (`?card=<id>`, its own history
entry so Back closes it; phones = a bottom sheet): usage rank, Win rate (verdict + 95% range) / Usage ("about 1 in N
decks") / Games, How it's played (normal / evo / hero split bar, from `evoGames` / `heroGames`), Played most with (top 8
partners across the listed decks that run it), Its top decks (3 most played, Copy deck + pen), the red Every deck with
it (`decks?with=`) + Build with it (`deck-builder?deck=<id>&slots=<form>`); ← / → step through the grid's order.
**Leaderboard `/clash-royale/leaderboard` (Nov 14 2026, to QC):** `leaderboard.html` + `cr-board.css/.js` (on cr.css +
cr-decks.css: `.crd-find`, `.crd-st`, `.crd-pc` picker, `.crd-chip`, `.crd-card` hand). game-nav.json Leaderboard is live.
Data = **`cr-top.json`, now the whole top 1,000** (cr-meta.mjs; was the lobby's top 10, which no page read since the Court
was cut): rank, tag, name, elo, `level`, clan + `clanTag`, newest ranked deck + tower, ranked `games` / `wins` (draws out),
`form` (W/L of the newest 10 decided ranked games, newest first), `climb` (elo now minus `startingTrophies` of the oldest
ranked game in the log, over `span` ranked games), `seen` (newest ranked game). All from the logs the crawl already reads:
no extra calls. Every new field is optional in the page (the Oct 30 file has none of them: the Form column hides itself,
Climbing / Best record sorts hide, The climb + Clans need 100+ players). Order: banner v2, **The ladder** (finder: search
name / clan / #tag `?q=`, Filters = Sort `?sort=climb|record` (record = 5+ games) + "Plays" card picker `?with=<id>,<id>` with
per-card player counts; chips in the foot for `?clan=`, `?deck=<CR.key>`, `?elo=lo-hi`; 50 rows a page `?page=`; row = rank
(crown on 1-3) | name + clan (tap = that clan) | form (win up / loss down from a midline) | rating + climb | last deck as 8
thumbnails; a row opens its **drawer** `?player=<tag>`: the hand, deck name (CR.name) + evo/hero + avg + tower, "In our
data" = that exact deck's win rate on the Decks list (or "not listed"), "N others played this exact deck" (= `?deck=`),
record / climb / last ranked game / King level, red Copy deck + pen + Copy tag), **The climb** (players per 10 or 20 rating,
dashed start lines for No. 1 / top 10 / 100 / 1,000; a bar = `?elo=`), **Clans at the top** (9 clans with the most players:
count, best rank, average rating, a dot per member along #1 → #last; tap = `?clan=`), How it's counted. No FAQ / feedback.
Country boards + player search by tag still need the CR Worker.
**Nov 13 2026 round 2 (Adrian):** (1) **Banner v2** on Decks / Cards / Deck Builder (cr.css "BANNER v2"): shorter, no
fan-kit art, no Golden Knight well, no fact strip; kicker spans (Clash Royale · what the data is · `#cbWhen` "Updated
<day>") + title + one Sora line that says what the page is for (battle count `#cbBattles` in the line, like the lobby).
The Builder's avg elixir + 4-card cycle moved beside its Elixir curve (`.crb-curve-head`), its warnings ("deck is full",
"slots taken") show in `#crbVar` under the deck name. (2) Cards: no usage meters (tile or table) and no green / red top
edges on the tiles or table rows (Adrian hates both); the sort + filter rows are folded behind the Filters key (red count =
filters on); Cheapest is the default sort. (3) The elixir drop's number = **Luckiest Guy** (`.crd-cost`, `.crc-drop`),
loaded with only the digits (`&text=0123456789?+`) on every CR page; Supercell's font is licensed and Lilita One is
banned, so this is the nearest free face. (4) **No FAQ and no Ask the Golden Knight / feedback box on any CR page**
(removed from the lobby, Decks, Cards; the `.crq` / `.qa-*` CSS is gone from cr.css). Adrian: never add these to future
pages, on any game. (5) Decks: deck names 26px on desktop (were 21px, "so small"), the card bar = like | Copy deck |
share across the box (44px keys, Copy deck in the 10.5px `.cr-key` type), split off by a hairline on a narrow deck.
**Round 3 (Nov 13 2026, Adrian; cr-decks.css "ROUND 3"):** the finder search is 46px with 14px type (was 56 / 15.5;
`.crd-find .lb-search` + the Builder's `.crb-find`), keys beside it 46px. **Decks' filters fold behind a Filters key** too
(`#crdFilters`: Sort, Playstyle, Cards = the card picker with a one-line note instead of the Knight's bubble; red count =
cards + playstyle on); on both pages the foot (chips, count, Reset) shows only while something narrows the list. Phones:
search fills the row, Filters is an icon key; on Cards the Grid / Table pair becomes one tick key (`#crcVT`, on = table)
and the table drops its # column. **Deck rail:** a deck 360px+ wide (content box; phones ~340 keep the foot strip) stands
tower + avg + cycle in a 78px column on the mat's right; at 360-539px the win rate + Games / Wins / Usage sit in one row.
Cards' sheet (phones): pull it down to close, from its head or once its content is at the top (GI.sheetDrag's rules,
copied into cr-cards.js).
**Deck Builder perf:** the card pool is drawn once and filters / taps only flip `hidden` / `aria-pressed` (never
rebuild it with innerHTML); common cards skip the 5-drop-shadow rarity chain; `.coc-main`'s background layers are all
`local` (a `scroll` layer made Chrome repaint the whole page on every scroll frame). Don't run prettier over the cr- files:
they aren't prettier-formatted and it rewrites hundreds of lines.
