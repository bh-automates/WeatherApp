#!/usr/bin/env python3
"""Proves that a change left every screen as it was.

    python3 tools/screens.py record before.json     before the change (build and publish first)
    ... make the change, build and publish ...
    python3 tools/screens.py record after.json
    python3 tools/screens.py compare before.json after.json

It opens the published page with made-up weather services and a fixed clock, and writes down what every tab and the
Settings sheet hold, at three screen sizes, in light and dark: 48 screens. With the same code the record is the same
every time, so any difference between two records comes from the change. Use it for a change that should move or
rename code without changing what anyone sees. It does not look at how things are styled: check pictures for that.
"""
import datetime as dt
import json
import os
import socket
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check  # noqa: E402  the made-up services and the place
from playwright.sync_api import sync_playwright  # noqa: E402

SIZES = ((390, 844), (844, 390), (1440, 900))
TABS = ('24', '5', '7', 'radar', 'sky', 'my')


def record(path):
    check.NOW = dt.datetime(2026, 12, 28, 15, tzinfo=dt.timezone.utc)   # the same made-up week every time
    out = {}
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', check.ROOT],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            for w, h in SIZES:
                for look in ('light', 'dark'):
                    ctx = browser.new_context(viewport={'width': w, 'height': h}, color_scheme=look)
                    pg = ctx.new_page()
                    errors = []
                    pg.on('pageerror', lambda e: errors.append(str(e)[:200]))
                    pg.route('**/*', check.Net())
                    pg.clock.set_fixed_time(check.NOW + dt.timedelta(minutes=20))
                    saved = json.dumps(json.dumps({'places': [check.PLACE], 'at': 0}))
                    pg.add_init_script(f"if(!sessionStorage.seeded){{sessionStorage.seeded=1;localStorage.setItem({json.dumps(check.KEY)},{saved})}}")
                    pg.goto(f'http://127.0.0.1:{port}/index.html')
                    pg.wait_for_timeout(2500)
                    for tab in TABS:
                        pg.evaluate(f"location.hash='#{tab}'")
                        pg.wait_for_timeout(500)
                        out[f'{w}x{h} {look} {tab}'] = pg.inner_html('#app')
                    pg.evaluate("location.hash='#24'")
                    pg.wait_for_timeout(300)
                    pg.click('[data-do=settings]')
                    pg.wait_for_timeout(400)
                    out[f'{w}x{h} {look} settings'] = pg.inner_html('#set')
                    out[f'{w}x{h} {look} errors'] = json.dumps(errors)
                    ctx.close()
            browser.close()
    finally:
        server.terminate()
    json.dump(out, open(path, 'w'))
    bad = {k: v for k, v in out.items() if k.endswith('errors') and v != '[]'}
    print(f'{len(out)} screens recorded in {path}' + (f'. Errors on the page: {bad}' if bad else ''))


def compare(a, b):
    A, B = json.load(open(a)), json.load(open(b))
    changed = sorted(k for k in set(A) | set(B) if A.get(k) != B.get(k))
    if changed:
        print(f'{len(changed)} of {len(A)} screens differ: ' + ', '.join(changed[:12]))
        sys.exit(1)
    print(f'all {len(A)} screens are the same')


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'record':
        record(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare':
        compare(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
