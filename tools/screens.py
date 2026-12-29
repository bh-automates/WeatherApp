#!/usr/bin/env python3
"""Proves that a change left every screen as it was.

    python3 tools/screens.py record before.json     before the change (build and publish first)
    ... make the change, build and publish ...
    python3 tools/screens.py record after.json
    python3 tools/screens.py compare before.json after.json

    python3 tools/screens.py pictures before/       144 pictures: every tab and sheet, three sizes, light and dark
    python3 tools/screens.py compare-pictures before/ after/

It opens the published page with made-up weather services and a fixed clock, and writes down what every tab and the
Settings sheet hold, at three screen sizes, in light and dark: 48 screens. With the same code the record is the same
every time, so any difference between two records comes from the change. Use it for a change that should move or
rename code without changing what anyone sees. `record` does not look at how things are styled. `pictures` does: use it for any change to the style files, and
for a change to how something looks, to see exactly which screens it touched.
"""
import datetime as dt
import json
import os
import re
import socket
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check  # noqa: E402  the made-up services and the place
from playwright.sync_api import sync_playwright  # noqa: E402

SIZES = ((390, 844), (844, 390), (1440, 900))


def steady_version(pg):
    """The version changes with every publish. Here the page is served with one made-up version, so that two records or two sets of
    pictures differ only where the app itself does."""
    def serve(route):
        answer = route.fetch()
        route.fulfill(response=answer, body=re.sub(r"const APP_VERSION = '[^']*';", "const APP_VERSION = '0000-00-00 a';", answer.text()))
    pg.route('**/index.html', serve)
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
                    steady_version(pg)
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


def pictures(folder):
    """A picture of every tab, and of Settings, the editors, About, the tour, the page editor, Add more and a storm
    warning, at three screen sizes in light and dark. For a change to how things look, or to the style files."""
    check.NOW = dt.datetime(2026, 12, 28, 15, tzinfo=dt.timezone.utc)
    os.makedirs(folder, exist_ok=True)
    stamp = lambda h: (check.NOW + dt.timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S+00:00')
    warning = {'features': [{'id': 'w1', 'properties': {
        'id': 'w1', 'event': 'Winter Storm Warning', 'status': 'Actual', 'messageType': 'Alert', 'severity': 'Severe', 'sent': stamp(-1),
        'effective': stamp(-1), 'onset': stamp(0), 'expires': stamp(6), 'ends': stamp(12), 'headline': 'Winter Storm Warning until tomorrow',
        'description': '* WHAT...Heavy snow. Total snow of 6 to 9 inches.\n\n* WHERE...Ramsey County.\n\n* WHEN...Until noon tomorrow.',
        'instruction': 'Slow down.', 'senderName': 'NWS Twin Cities MN'}}]}
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', check.ROOT],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    n = 0
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            for w, h in SIZES:
                for look in ('light', 'dark'):
                    ctx = browser.new_context(viewport={'width': w, 'height': h}, color_scheme=look)
                    pg = ctx.new_page()
                    pg.route('**/*', check.Net(alerts=warning, radar=True))
                    steady_version(pg)
                    pg.clock.set_fixed_time(check.NOW + dt.timedelta(minutes=20))
                    saved = json.dumps(json.dumps({'places': [check.PLACE], 'at': 0}))
                    pg.add_init_script(f"if(!sessionStorage.seeded){{sessionStorage.seeded=1;localStorage.setItem({json.dumps(check.KEY)},{saved})}}")
                    pg.goto(f'http://127.0.0.1:{port}/index.html')
                    pg.wait_for_timeout(2500)
                    js = pg.evaluate

                    def shot(name, whole=False):
                        nonlocal n
                        pg.wait_for_timeout(350)
                        pg.screenshot(path=os.path.join(folder, f'{w}x{h}-{look}-{name}.png'), full_page=whole, animations='disabled', caret='hide')
                        n += 1

                    for tab in TABS:
                        js(f"location.hash='#{tab}'")
                        shot('tab-' + tab, whole=True)
                    js("location.hash='#7';state.span=14;draw()")
                    shot('14-days', whole=True)
                    js("state.span=7;draw()")
                    js("location.hash='#sky';state.dark=1;state.moon=1;draw()")
                    shot('sky-at-night', whole=True)
                    js("state.dark=0;state.moon=0;location.hash='#radar'")
                    pg.wait_for_timeout(400)
                    js("document.querySelector('#app button[data-rv=map]').click()")
                    shot('weather-map', whole=True)
                    js("document.querySelector('#app button[data-rv=radar]').click();location.hash='#24'")
                    pg.wait_for_timeout(300)
                    for name, steps in (
                            ('settings', "document.querySelector('.ib[data-do=settings]').click()"),
                            ('settings-open', "document.querySelectorAll('#set details').forEach(d=>d.open=true);settingsDialog().querySelector('.sheet').scrollTop=600"),
                            ('about-row', "document.querySelector('#set [data-do=update]').scrollIntoView({block:'center'})"),
                            ('bands', "tempBandsOpen=true;stepEditorOpen='w';paintSheet();document.querySelectorAll('#set details').forEach(d=>d.open=true);"
                                      "document.querySelector('#set details[data-k=wbands]').scrollIntoView()"),
                            ('reset-armed', "setSteps('w',[9,12,19]);paintSheet();document.querySelectorAll('#set details').forEach(d=>d.open=true);"
                                            "document.querySelector('#set details[data-k=wbands]').scrollIntoView();document.querySelector('#set [data-reset=w]').click()"),
                            ('reset-done', "document.querySelector('#set [data-reset=w]').click()"),
                            ('activity', "stepEditorOpen='';tempBandsOpen=false;activityEditorOpen='walk';paintSheet();document.querySelectorAll('#set details').forEach(d=>d.open=true);"
                                         "document.querySelector('#set [data-lims=walk]').scrollIntoView()"),
                            ('add-more', "activityEditorOpen='';document.querySelector('#set [data-own=\"more:0\"]').click()"),
                            ('own-form', "document.querySelector('#set [data-own=new]').click()"),
                            ('tour', "settingsDialog().close();document.querySelector('.ib[data-do=settings]').click();document.querySelectorAll('#set details').forEach(d=>d.open=true);"
                                     "document.querySelector('#set [data-do=tour]').click()"),
                            ('about', "settingsDialog().close();document.querySelector('#app .inf').click()"),
                            ('edit-page', "settingsDialog().close();openEdit(MY_PAGE_TAB)"),
                            ('warning', "settingsDialog().close();document.querySelector('#app [data-do=alerts]').click()"),
                            ('note', "settingsDialog().close();showToast('A note that pops up at the bottom')")):
                        js(steps)
                        shot(name)
                    ctx.close()
                    # the same page when no service answers
                    ctx = browser.new_context(viewport={'width': w, 'height': h}, color_scheme=look)
                    pg = ctx.new_page()
                    pg.route('**/*', check.Net(mode='down'))
                    steady_version(pg)
                    pg.add_init_script(f"if(!sessionStorage.seeded){{sessionStorage.seeded=1;localStorage.setItem({json.dumps(check.KEY)},{saved})}}")
                    pg.goto(f'http://127.0.0.1:{port}/index.html')
                    pg.wait_for_timeout(2500)
                    shot('services-down')
                    ctx.close()
            browser.close()
    finally:
        server.terminate()
    print(f'{n} pictures saved in {folder}')


def compare_pictures(a, b):
    A, B = sorted(os.listdir(a)), sorted(os.listdir(b))
    changed = [f for f in sorted(set(A) | set(B)) if f not in A or f not in B or open(os.path.join(a, f), 'rb').read() != open(os.path.join(b, f), 'rb').read()]
    if changed:
        print(f'{len(changed)} of {len(A)} pictures differ: ' + ', '.join(changed[:14]))
        sys.exit(1)
    print(f'all {len(A)} pictures are the same, dot for dot')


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
    elif len(sys.argv) == 3 and sys.argv[1] == 'pictures':
        pictures(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == 'compare-pictures':
        compare_pictures(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
