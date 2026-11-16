"""Loading skeletons for the Genshin pages (Nov 14 2026): writes the <template data-gk> placeholder each list holds
while its JSON loads (site/genshin-skeleton.js puts it in; see the top of that file).

For every Genshin page but the Lobby, this opens the page in headless Chrome, lets it load, and has
_tools/genshin/skeleton-extract.js copy each list the page drew from JSON as blank markup. That goes back into the
HTML file as the list's only child, replacing an earlier template or a "Loading..." line. A list that is hidden in the
HTML and only shown when there is data (the weapon wish box) also gets data-gk-show, so it holds its place too, and a
list whose layout hangs on a class or style the page gives it as it draws (.is-flat, --n) gets data-gk-class /
data-gk-style, worn for the wait. A line of text the page rewrites (Klee's, a count) gets <template data-gk="swap">
with what the page wrote, standing in for the HTML's own words while the page loads. A box with its own HTML that the
page adds a run of things to (Tier list: the tiers, before "+ Add tier") gets a template of just that run, at its spot.

Rerun it after changing what a page draws into a list, or after adding a page:

    python _tools/genshin/skeletons.py                 every page
    python _tools/genshin/skeletons.py weapons codes   just these (file names under site/genshin-impact/, no .html)
    python _tools/genshin/skeletons.py --dry           report only, change nothing

Character pages are left alone: their kit is in the HTML already (scripts/genshin-characters.py writes them).
Needs Google Chrome (or Edge) installed.
"""
import http.server
import json
from html import escape
import os
import re
import socketserver
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent.parent / 'site'
PAGES = SITE / 'genshin-impact'
EXTRACT = HERE / 'skeleton-extract.js'
PORT = 8767
BROWSERS = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
]


class Handler(http.server.SimpleHTTPRequestHandler):
    """site/ with clean URLs; ?__gk adds the extractor to the page."""

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(SITE), **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        path, _, query = self.path.partition('?')
        if path == '/__gk-extract.js':
            return self.send(EXTRACT.read_bytes(), 'application/javascript')
        fs = Path(self.translate_path(path))
        if fs.is_dir():
            fs = fs / 'index.html'
        elif not fs.exists() and fs.with_name(fs.name + '.html').exists():
            fs = fs.with_name(fs.name + '.html')
        if fs.suffix == '.html' and fs.exists():
            html = fs.read_text(encoding='utf-8')
            if '__gk' in query:
                html = html.replace('</body>', '<script src="/__gk-extract.js"></script></body>', 1)
            return self.send(html.encode('utf-8'), 'text/html; charset=utf-8')
        return super().do_GET()

    def send(self, data, kind):
        self.send_response(200)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def browser():
    for b in BROWSERS:
        if os.path.exists(b):
            return b
    sys.exit('No Chrome / Edge found: add its path to BROWSERS.')


def extract(exe, url, profile):
    dom = subprocess.run(
        [exe, '--headless=new', '--hide-scrollbars', '--user-data-dir=' + profile, '--window-size=1440,1000',
         '--virtual-time-budget=20000', '--dump-dom', url],
        capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=180,
    ).stdout
    m = re.search(r'<script type="application/json" id="__gkOut">(.*?)</script>', dom, re.S)
    if not m:
        return {'error': 'the page never settled (no gk:ready)'}
    return json.loads(m.group(1))


def element(html, el_id):
    """(start tag start, start tag end, close tag start, close tag end) of the element with this id."""
    m = re.search(r'<([a-zA-Z][\w-]*)\b[^>]*\bid="%s"[^>]*>' % re.escape(el_id), html)
    if not m:
        return None
    tag = m.group(1)
    depth = 1
    for t in re.finditer(r'<(/?)%s\b[^>]*>|<!--.*?-->' % re.escape(tag), html[m.end():], re.S):
        if t.group(0).startswith('<!--'):
            continue
        depth += -1 if t.group(1) else 1
        if not depth:
            return m.start(), m.end(), m.end() + t.start(), m.end() + t.end()
    return None


VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}


def top_level_starts(fragment):
    """Offsets in an HTML fragment where each of its top-level elements starts."""
    starts, depth = [], 0
    for t in re.finditer(r'<!--.*?-->|<(/?)([a-zA-Z][\w-]*)\b[^>]*?(/?)>', fragment, re.S):
        if t.group(0).startswith('<!--'):
            continue
        if t.group(1):
            depth -= 1
            continue
        if depth == 0:
            starts.append(t.start())
        if t.group(2).lower() not in VOID and not t.group(3):
            depth += 1
    return starts


def write(path, lists):
    html = path.read_text(encoding='utf-8')
    before = html
    for el_id, item in lists.items():
        at = element(html, el_id)
        if not at:
            print(f'    ! {el_id}: not found in the file')
            continue
        s, se, cs, _ = at
        if item.get('at') is not None:  # a run the page adds to a box's own HTML: the template goes where the run goes
            own = re.sub(r'<template data-gk>.*?</template>', '', html[se:cs], flags=re.S)
            starts = top_level_starts(own)
            cut = starts[item['at']] if item['at'] < len(starts) else len(own.rstrip())
            html = html[:se] + own[:cut] + '<template data-gk>' + item['html'] + '</template>' + own[cut:] + html[cs:]
            continue
        if item.get('swap'):  # a rewritten line: the template goes before the HTML's own words, which stay
            own = re.sub(r'<template data-gk="swap">.*?</template>', '', html[se:cs], flags=re.S)
            html = html[:se] + '<template data-gk="swap">' + item['html'] + '</template>' + own + html[cs:]
            continue
        start = re.sub(r' data-gk-(show|class="[^"]*"|style="[^"]*")', '', html[s:se])
        extra = (' data-gk-show' if item['show'] else '') + ''.join(
            f' data-gk-{k}="{escape(item[v])}"' for k, v in (('class', 'addClass'), ('style', 'addStyle')) if item[v])
        start = start[:-1] + extra + '>'
        if item.get('showOnly'):  # its own HTML stays: it is only shown for the wait
            html = html[:s] + start + html[se:]
            continue
        html = html[:s] + start + '<template data-gk>' + item['html'] + '</template>' + html[cs:]
    if html != before:
        path.write_text(html, encoding='utf-8', newline='\n')
    return html != before


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry' in sys.argv
    files = sorted(p for p in PAGES.glob('*.html') if p.stem != 'index')
    files += [PAGES / 'characters' / 'index.html', PAGES / 'player' / 'index.html']
    if args:
        files = [f for f in files if f.stem in args or f.parent.name in args]
    exe = browser()
    server = Server(('127.0.0.1', PORT), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with tempfile.TemporaryDirectory() as profile:
        for f in files:
            rel = f.relative_to(SITE).as_posix()
            url = f'http://127.0.0.1:{PORT}/' + re.sub(r'(index)?\.html$', '', rel) + '?__gk'
            out = extract(exe, url, profile)
            if 'error' in out:
                print(f'{rel}: ERROR {out["error"]}')
                continue
            lists = out['lists']
            print(f'{rel}: {len(lists)} list(s)' + (' -- written' if not dry and lists and write(f, lists) else ''))
            for k, v in lists.items():
                note = (' [line swap]' if v.get('swap') else '') + (f' [added run, before child {v["at"]}]' if v.get('at') is not None else '') + (' [shown for the wait]' if v['show'] else '') + (' [no template]' if v.get('showOnly') else '') + (f' [+class {v["addClass"]}]' if v['addClass'] else '') + (
                    f' [+style {v["addStyle"]}]' if v['addStyle'] else '')
                print(f'    {k}: {len(v["html"]) / 1024:.1f} KB{note}')
            for k in out['skipped']:
                print(f'    - {k}')
    server.shutdown()


if __name__ == '__main__':
    main()
