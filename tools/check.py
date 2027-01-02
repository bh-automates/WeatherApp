#!/usr/bin/env python3
"""Checks that the published app still works, in a real browser, with made-up weather services.

    python3 tools/check.py

Needs Playwright once:  pip install playwright  &&  python3 -m playwright install chromium
GitHub runs this by itself after every push (.github/workflows/check.yml).

No real weather service is contacted. Every request the page makes is answered here, so each check can
make the services work, fail, hang or answer nonsense, and then look at what the page shows.

What is checked:
  1. the published files match src/ (python3 build.py --check)
  2. the page is not much bigger than it was
  3. a first open shows a forecast on every tab, and only talks to the services listed in ALLOWED
  4. the address of a place's forecast is kept, and asked for again when weather.gov retires it
  5. services that are down: a clear message, and the saved forecast stays on screen
  6. retries slow down during an outage
  7. damaged data saved on the device never leaves a blank page
  8. a forecast that can't be drawn gives a message, not a blank page
  9. odd answers from weather.gov and from the other services cause no errors
 10. wind and cloud bands can be changed in Settings, are kept, and can be put back with two taps on Reset
 11. taps: tabs, the wheel, folds, Settings, places, holding to edit, dragging to reorder, swiping, sharing, the tour,
     a storm warning, house jobs, your own activities, installing, the radar's frames and views
 12. every tab opens whole at every hour of the day, the 14 days included
 13. the 7-day / 14-day switch: 14 plain rows, today counting only what is left of it, a whole phone screen with no scrolling at four phone sizes, the two
     weeks side by side on a phone on its side, and no switch at all when days 8 to 14 did not come
 14. on My page the 7 days keep every box inside its cell, on every screen shape
 15. the version: publishing gives a new one when the page has changed and only then, Settings shows it, and Check for update
     says when it is the latest, says when it can't check, and opens the app again when the site has a newer one
 16. in the UV chart the band names stand clear of the line, the highest number and the "now" line, and no tall band
     loses its name, on five kinds of day
"""
import base64
import contextlib
import datetime as dt, gzip, json, math, os, re, shutil, socket, subprocess, sys, tempfile, time, zoneinfo
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('CHECK_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # CHECK_ROOT: check another copy of the repo
KEY = 'bh-weather-v1'                      # where the app keeps its data on a device
PLACE = {'lat': 45.07, 'lon': -93.08, 'name': 'Vadnais Heights, MN', 'zip': '55127'}
PK = '45.07,-93.08'                        # how the app names that place in its saved data
MAX_GZIP_KB = 260                          # the page was 190 KB over the wire in December 2026

# Every service the app may contact. A new one belongs here, in the README's privacy paragraph and in the app's
# "About this app", and its terms should allow calls straight from a browser (MET Norway's do not).
ALLOWED = {'api.weather.gov', 'api.open-meteo.com', 'marine-api.open-meteo.com', 'api.tidesandcurrents.noaa.gov', 'air-quality-api.open-meteo.com', 'geocoding-api.open-meteo.com',
           'data.rcc-acis.org', 'mesonet.agron.iastate.edu', 'mapservices.weather.noaa.gov', 'nowcoast.noaa.gov'}

NOW = dt.datetime.now(dt.timezone.utc).replace(minute=0, second=0, microsecond=0)


def series(fn, step=1, hours=180, start=0, uom='wmoUnit:degC'):
    """One weather.gov forecast field: a value for each block of `step` hours."""
    stamp = lambda h: (NOW + dt.timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S+00:00')
    return {'uom': uom, 'values': [{'validTime': f'{stamp(start + i * step)}/PT{step}H', 'value': fn(i)} for i in range(hours // step)]}


def forecast(**k):
    """A week from weather.gov that warms from about 10 to 45 degrees F, with day and night."""
    temp = lambda i: -9 + i * 0.085 + 6 * math.sin((i - 9) / 24 * 2 * math.pi)
    return {'elevation': {'value': 280}, 'temperature': series(temp, **k), 'dewpoint': series(lambda i: -12, **k),
            'skyCover': series(lambda i: (i * 5) % 100, **k), 'probabilityOfPrecipitation': series(lambda i: (i * 3) % 70, **k),
            'windSpeed': series(lambda i: 10 + i % 9, uom='wmoUnit:km_h-1', **k), 'windGust': series(lambda i: 25, uom='wmoUnit:km_h-1', **k),
            'windDirection': series(lambda i: (i * 20) % 360, **k), 'relativeHumidity': series(lambda i: 70, **k),
            'snowfallAmount': series(lambda i: 10, step=6, uom='wmoUnit:mm', **{x: k[x] for x in k if x != 'step'}),
            'quantitativePrecipitation': series(lambda i: 1, step=6, uom='wmoUnit:mm', **{x: k[x] for x in k if x != 'step'})}


def points(cell):
    return {'properties': {'forecastGridData': f'https://api.weather.gov/gridpoints/MPX/{cell}', 'timeZone': 'America/Chicago',
                           'relativeLocation': {'properties': {'city': 'Vadnais Heights', 'state': 'MN'}}}}


STATIONS = {'features': [{'properties': {'stationIdentifier': 'KANE', 'distance': {'value': 13000}, 'elevation': {'value': 275}}}]}


SECOND_WEEK = [(41, 28, 20), (38, 25, 45), (33, 19, 60), (29, 14, 30), (31, 17, 10), (36, 22, 15), (40, 27, 35)]   # days 8 to 14: high, low, rain chance


def open_meteo_days(url):
    """Open-Meteo's answer to daily=...: one value a day for 16 days, counted in the place's own days. Days 8 to 14 are SECOND_WEEK."""
    query = parse_qs(urlparse(url).query)
    try:
        today = NOW.astimezone(zoneinfo.ZoneInfo(query.get('timezone', ['America/Chicago'])[0])).date()
    except Exception:
        today = (NOW - dt.timedelta(hours=6)).date()
    day = lambda i: SECOND_WEEK[i - 7] if 7 <= i < 14 else (30 + i, 18 + i, 5 * i)
    lists = {'temperature_2m_max': [day(i)[0] + 0.4 for i in range(16)], 'temperature_2m_min': [day(i)[1] - 0.4 for i in range(16)],
             'precipitation_probability_max': [day(i)[2] for i in range(16)]}
    return {'daily': {'time': [(today + dt.timedelta(days=i)).isoformat() for i in range(16)],
                      **{a: lists.get(a, [None] * 16) for a in query['daily'][0].split(',')}}}


UV_BY_HOUR = None                          # None: the UV index is 2 all day. Or a function of the hour in Minnesota, 0 to 23


def lake_days(url, weather=None):
    """Open-Meteo's answer to the lake ice request: one average temperature and one snowfall a day, for 92 days back and
    7 ahead, in the place's own days, with each day's rain and evaporation. `weather` gives a day's average in Fahrenheit,
    or (average, inches of snow), or (average, snow, inches of rain, inches of evaporation), from how many days ago it
    was (0 is today, below 0 is ahead). With none: mild until two weeks ago, then 20 degrees, which
    by the app's estimate is about 5 inches of ice."""
    weather = weather or (lambda ago: 45 if ago > 40 else 34 if ago > 14 else 20)
    query = parse_qs(urlparse(url).query)
    try:
        today = NOW.astimezone(zoneinfo.ZoneInfo('America/Chicago')).date()
    except Exception:
        today = (NOW - dt.timedelta(hours=6)).date()
    back = int(query.get('past_days', ['92'])[0])
    days = [weather(ago) for ago in range(back, -7, -1)]
    days = [tuple(d) + (0, 0, 0.02)[len(d) - 1:] if isinstance(d, tuple) else (d, 0, 0, 0.02) for d in days]   # average, snow, rain, evaporation
    return {'timezone': 'America/Chicago', 'daily_units': {'temperature_2m_mean': '°F', 'snowfall_sum': 'inch'},
            'daily': {'time': [(today - dt.timedelta(days=ago)).isoformat() for ago in range(back, -7, -1)],
                      'temperature_2m_max': [d[0] + 6 for d in days], 'temperature_2m_min': [d[0] - 6 for d in days],
                      'temperature_2m_mean': [d[0] for d in days], 'snowfall_sum': [d[1] for d in days],
                      'precipitation_sum': [d[2] for d in days], 'et0_fao_evapotranspiration': [d[3] for d in days]}}


def open_meteo(url):
    """Open-Meteo answers with one list for each thing asked for in hourly=..., or in daily=..."""
    if 'daily=' in url:
        return open_meteo_days(url)
    asked = parse_qs(urlparse(url).query).get('hourly', [''])[0].split(',')
    day0 = NOW.replace(hour=0)
    times = [(day0 + dt.timedelta(hours=i)).strftime('%Y-%m-%dT%H:%M') for i in range(8 * 24)]
    value = {'pressure_msl': lambda i: 1016 + 6 * math.sin(i / 20), 'us_aqi': lambda i: 40,
             'uv_index': (lambda i: UV_BY_HOUR((i - 6) % 24)) if UV_BY_HOUR else (lambda i: 2),
             'snow_depth': lambda i: 0.1, 'precipitation': lambda i: 0}
    return {'hourly': {'time': times, **{a: [round(value.get(a, lambda i: 40)(i), 1) for i in range(len(times))] for a in asked if a}}}


def read_qr(rows):
    """Reads a QR code the way a phone does, from its rows of '1' (dark) and '0' (light), and gives the text in it.
    Raises ValueError saying what is wrong when a reader could not trust it: a corner target or timing line out of
    shape, format bits that disagree, or a message whose error correction does not add up. Written apart from
    tools/qr.py, which makes the square, so that one catches the other's mistakes. Sizes 1 to 6, level M, byte mode."""
    size = len(rows)
    version = (size - 17) // 4
    if size != 17 + 4 * version or version not in range(1, 7) or any(len(r) != size or set(r) - {'0', '1'} for r in rows):
        raise ValueError(f'not a square this reader knows: {size} rows')
    dark = [[c == '1' for c in r] for r in rows]
    fixed = [[False] * size for _ in range(size)]

    def expect(row, col, want, what):
        fixed[row][col] = True
        if dark[row][col] != want:
            raise ValueError(f'{what} is out of shape at row {row}, column {col}')
    for top, left in ((0, 0), (0, size - 7), (size - 7, 0)):
        for r in range(-1, 8):
            for c in range(-1, 8):
                if 0 <= top + r < size and 0 <= left + c < size:
                    edge = max(abs(r - 3), abs(c - 3))
                    expect(top + r, left + c, edge in (0, 1, 3), 'a corner target')
    for i in range(8, size - 8):
        expect(6, i, i % 2 == 0, 'a timing line')
        expect(i, 6, i % 2 == 0, 'a timing line')
    if version > 1:
        for r in range(-2, 3):
            for c in range(-2, 3):
                expect(size - 7 + r, size - 7 + c, max(abs(r), abs(c)) != 1, 'the small target')
    expect(size - 8, 8, True, 'the always-dark square')
    copies = ([(i, 8) for i in range(6)] + [(7, 8), (8, 8), (8, 7)] + [(8, 14 - i) for i in range(9, 15)],
              [(8, size - 1 - i) for i in range(8)] + [(size - 15 + i, 8) for i in range(8, 15)])
    words = []
    for copy in copies:
        words.append(sum(dark[r][c] << i for i, (r, c) in enumerate(copy)) ^ 0x5412)
        for r, c in copy:
            fixed[r][c] = True
    check = words[0] >> 10
    for _ in range(10):
        check = (check << 1) ^ ((check >> 9) * 0x537)
    if words[0] != words[1] or (words[0] >> 10) << 10 | check != words[0]:
        raise ValueError('the format bits are damaged')
    level, mask = words[0] >> 13, words[0] >> 10 & 7
    if level != 0:
        raise ValueError(f'error correction level {level}, not M')
    flips = [lambda r, c: (r + c) % 2 == 0, lambda r, c: r % 2 == 0, lambda r, c: c % 3 == 0, lambda r, c: (r + c) % 3 == 0,
             lambda r, c: (r // 2 + c // 3) % 2 == 0, lambda r, c: r * c % 2 + r * c % 3 == 0,
             lambda r, c: (r * c % 2 + r * c % 3) % 2 == 0, lambda r, c: ((r + c) % 2 + r * c % 3) % 2 == 0][mask]
    bits, col, up = [], size - 1, True
    while col > 0:
        if col == 6:
            col -= 1
        for row in (range(size - 1, -1, -1) if up else range(size)):
            for c in (col, col - 1):
                if not fixed[row][c]:
                    bits.append(dark[row][c] != flips(row, c))
        col, up = col - 2, not up
    stream = [sum(b << (7 - i) for i, b in enumerate(bits[k:k + 8])) for k in range(0, len(bits) - len(bits) % 8, 8)]
    blocks, each, extra = {1: (1, 16, 10), 2: (1, 28, 16), 3: (1, 44, 26), 4: (2, 32, 18), 5: (2, 43, 24), 6: (4, 27, 16)}[version]
    if len(stream) != blocks * (each + extra):
        raise ValueError(f'{len(stream)} bytes in the square, {blocks * (each + extra)} expected')
    power, log, x = [0] * 512, [0] * 256, 1                # the same field arithmetic the standard uses, built here again
    for i in range(255):
        power[i], log[x] = x, i
        x = x << 1 ^ (0x11D if x & 0x80 else 0)
    for i in range(255, 512):
        power[i] = power[i - 255]
    message = []
    for b in range(blocks):
        block = stream[b:blocks * each:blocks] + stream[blocks * each + b::blocks]
        for root in range(extra):                           # a clean block gives zero at every root of the standard's polynomial
            total = 0
            for byte in block:
                total = (power[log[total] + root] if total else 0) ^ byte
            if total:
                raise ValueError('the message and its error correction do not agree')
        message.append(block[:each])
    data = ''.join(format(byte, '08b') for i in range(each) for byte in [m[i] for m in message])
    if data[:4] != '0100':
        raise ValueError('not a message in bytes')
    count = int(data[4:12], 2)
    return bytes(int(data[12 + 8 * i:20 + 8 * i], 2) for i in range(count)).decode('utf-8')


class Net:
    """Answers every request the page makes. `mode` says how the services behave."""

    def __init__(self, mode='ok', grid=None, others=None, radar=False, alerts=None, second_week=True, lake=None, coast=None):
        self.mode = mode                   # ok | down | 503 | junk
        self.grid = grid or forecast()     # what weather.gov's forecast holds
        self.others = others               # None: sensible answers. Anything else: every service but the forecast answers this
        self.alerts = alerts or {'features': []}   # what weather.gov says about warnings for the place
        self.second_week = second_week     # False: the request for days 8 to 14 fails, as when Open-Meteo has none to give
        self.radar = radar                 # True: the radar service says when its pictures were made, so the radar has frames to step through
        # the sea: None for a place far from it (no waves, so the tides are never asked for), 'down' when the marine forecast
        # fails, or {'miles': to the nearest tide station, 'tides': [(hours from now, feet, 'H' or 'L'), ...],
        # 'waves': feet, or a function of the hours from now, 'sea': water temperature, 'tides_down': True when NOAA fails,
        # 'lat': where the place is when it is not the usual one, so that the station still stands beside it}
        self.coast = coast
        self.lake = lake                   # the days for the lake ice estimate: None for the usual cold spell, 'down' when the request fails, or a function (see lake_days)
        self.cell = '114,76'               # the address weather.gov gives for the place
        self.retired = set()               # addresses weather.gov no longer knows
        self.log = []                      # the requests since the last count
        self.hosts = set()                 # every service asked, from the start

    def __call__(self, route, _request=None):
        u = route.request.url
        if u.startswith('http://127.0.0.1'):
            return route.continue_()
        self.log.append(u)
        host = urlparse(u).hostname
        self.hosts.add(host)
        if self.mode == 'down':
            return route.abort()
        if self.mode == '503':
            return route.fulfill(status=503, body='x')
        if self.mode == 'junk':
            return route.fulfill(json={})
        if host == 'api.weather.gov':
            if '/gridpoints/' in u:
                return route.fulfill(status=404, body='x') if u.rsplit('/', 1)[1] in self.retired else route.fulfill(json={'properties': self.grid})
            if '/alerts/' in u:
                return route.fulfill(json=self.alerts)
            if '/points/' in u and not u.endswith('/stations'):
                return route.fulfill(json=points(self.cell))
        if self.others is not None:
            if self.others == 500:
                return route.fulfill(status=500, body='x')
            return route.fulfill(status=200, content_type='application/json', body=json.dumps(self.others))
        if host == 'api.weather.gov' and u.endswith('/stations'):
            return route.fulfill(json=STATIONS)
        if host == 'api.weather.gov' and '/observations' in u:
            return route.fulfill(json={'features': []})
        if self.radar and host == 'mesonet.agron.iastate.edu' and u.split('?')[0].endswith('.json'):
            when = NOW.strftime('%Y-%m-%dT%H:%M:%SZ')
            return route.fulfill(json={'model_init_utc': when, 'meta': {'valid': when}})
        if host == 'api.tidesandcurrents.noaa.gov':
            c = self.coast if isinstance(self.coast, dict) else {}
            if c.get('tides_down'):
                return route.fulfill(status=503, body='x')
            if 'stations.json' in u:
                return route.fulfill(json={'stations': [
                    {'id': '9999001', 'name': 'Made-up Harbor', 'lat': c.get('lat', PLACE['lat']) + c.get('miles', 2) / 69.09, 'lng': PLACE['lon'], 'type': 'R'},
                    {'id': '9999002', 'name': 'Far Away Point', 'lat': PLACE['lat'] + 3, 'lng': PLACE['lon'] + 3, 'type': 'S'}]})
            when = lambda h: (NOW + dt.timedelta(hours=h)).strftime('%Y-%m-%d %H:%M')
            return route.fulfill(json={'predictions': [{'t': when(h), 'v': f'{ft:.3f}', 'type': kind} for h, ft, kind in c.get('tides', [])]})
        if host and host.endswith('open-meteo.com'):
            if host == 'marine-api.open-meteo.com':
                if self.coast == 'down':
                    return route.fulfill(status=503, body='x')
                waves = (self.coast or {}).get('waves')
                wave = (lambda i: None) if self.coast is None else waves if callable(waves) else (lambda i: waves)
                hours = range(-NOW.hour, 24 * 5 - NOW.hour)                # whole days, in Greenwich time, as the service gives them
                return route.fulfill(json={'hourly': {
                    'time': [int((NOW + dt.timedelta(hours=i)).timestamp()) for i in hours], 'wave_height': [wave(i) for i in hours],
                    'wave_period': [None if self.coast is None else 12 for i in hours], 'wave_direction': [None if self.coast is None else 290 for i in hours],
                    'sea_surface_temperature': [None if self.coast is None else self.coast.get('sea', 63) for i in hours]}})
            if 'temperature_2m_mean' in u and 'past_days=' in u:
                return route.fulfill(status=503, body='x') if self.lake == 'down' else route.fulfill(json=lake_days(u, self.lake))
            if 'daily=' in u and not self.second_week:
                return route.fulfill(status=503, body='x')
            return route.fulfill(json=open_meteo(u))
        return route.abort()               # the rest are treated as down: the app has to cope with that too

    def asks(self, text):
        """How many requests so far had this text in their address."""
        return sum(text in u for u in self.log)

    def lake_asks(self):
        """How many times the days for the lake ice estimate have been asked for."""
        return sum('temperature_2m_mean' in u and 'past_days=' in u for u in self.log)

    def count(self):
        """How many of each kind of weather.gov request since the last count."""
        c = {'points': 0, 'stations': 0, 'gridpoints': 0}
        for u in self.log:
            if '/points/' in u:
                c['stations' if u.split('?')[0].endswith('/stations') else 'points'] += 1
            elif '/gridpoints/' in u:
                c['gridpoints'] += 1
        self.log = []
        return c


class Checks:
    def __init__(self, browser, base):
        self.browser, self.base, self.failed, self.n = browser, base, [], 0

    def page(self, net, saved=None, path='', clock=False, fixed=None, touch=False):
        """A fresh browser with `saved` as the app's data on the device (default: one place, nothing else).
        `fixed` holds the page's clock at one moment."""
        ctx = self.browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=touch)
        pg = ctx.new_page()
        pg.errors = []
        pg.on('pageerror', lambda e: pg.errors.append(str(e)[:160]))
        pg.route('**/*', net)
        if clock:
            pg.clock.install()
        if fixed:
            pg.clock.set_fixed_time(fixed)
        if saved is None:
            saved = {'places': [PLACE], 'at': 0}
        text = saved if isinstance(saved, str) else json.dumps(saved)
        pg.add_init_script(f"if(!sessionStorage.seeded){{sessionStorage.seeded=1;localStorage.setItem({json.dumps(KEY)},{json.dumps(text)})}}")
        pg.goto(self.base + path)
        return pg

    def ok(self, name, good, detail=''):
        self.n += 1
        print(('  ok   ' if good else '  FAIL ') + name + ('' if good else f'\n         {detail}'))
        if not good:
            self.failed.append(name)

    @staticmethod
    def text(pg):
        return pg.inner_text('#app')

    def settle(self, pg, ms=2500):
        pg.wait_for_timeout(ms)

    def tabs(self, pg, which=('24', '5', '7', 'radar', 'sky', 'my'), wait=300):
        """The length of the text on each tab: a blank tab has none."""
        out = {}
        for tab in which:
            pg.evaluate(f"location.hash='#{tab}'")
            pg.wait_for_timeout(wait)
            out[tab] = len(self.text(pg))
        return out

    # ---- 3 and 4 ----
    def first_open(self):
        net = Net()
        pg = self.page(net)
        self.settle(pg)
        seen = net.count()
        t = self.text(pg)
        self.ok('a first open shows the forecast', 'Vadnais Heights' in t and '°' in t and not pg.errors, f'errors {pg.errors}, text {t[:120]!r}')
        self.ok('a first open asks weather.gov where the place is once, and for nearby stations once at most',
                seen['points'] == 1 and seen['stations'] <= 1 and seen['gridpoints'] == 1, seen)
        sizes = self.tabs(pg)
        self.ok('every tab has something on it', min(sizes.values()) > 150 and not pg.errors, f'{sizes} errors {pg.errors}')
        self.ok('the page only talks to the services in ALLOWED', net.hosts <= ALLOWED,
                f'not in ALLOWED: {sorted(net.hosts - ALLOWED)}. Check its terms allow browser calls, then add it to ALLOWED, the README and About')
        net.count()
        pg.evaluate("location.hash=''")
        pg.reload()
        self.settle(pg)
        seen = net.count()
        self.ok('a second open uses the kept address: no lookup, one forecast request', seen['points'] == 0 and seen['gridpoints'] == 1, seen)
        net.retired.add('114,76')
        net.cell = '115,77'
        pg.reload()
        self.settle(pg, 3500)
        kept = pg.evaluate(f"((JSON.parse(localStorage.getItem('{KEY}')).grid||{{}})['{PK}']||{{}}).u||''")
        self.ok('an address weather.gov retired is asked for again, and the forecast still shows',
                kept.endswith('115,77') and 'updated' in self.text(pg) and not pg.errors, f'kept {kept!r}, errors {pg.errors}')
        saved = pg.evaluate(f"localStorage.getItem('{KEY}')")
        pg.context.close()
        return saved

    # ---- taps ----
    def taps(self):
        """What a finger does: tabs, the wheel, folds, Settings, places, holding to edit, dragging to reorder, swiping,
        sharing, the tour. Each is done the way a person does it, then the app's own record of it is read back."""
        net = Net()
        pg = self.page(net, touch=True)
        pg.set_default_timeout(5000)
        self.settle(pg)
        js = pg.evaluate
        saved = lambda: json.loads(js(f"localStorage.getItem('{KEY}')"))
        sheet_open = lambda: js("settingsDialog().open")

        def settings():
            if not sheet_open():
                pg.click('.ib[data-do=settings]')
                pg.wait_for_timeout(200)

        def close():
            if sheet_open():
                js("settingsDialog().close()")
                pg.wait_for_timeout(100)

        @contextlib.contextmanager
        def part(name):
            """One group of taps. If the page is so broken that the taps cannot even be made, that is a failure of this group, not a crash of the checks."""
            try:
                yield
            except Exception as e:
                self.ok(name, False, 'the taps could not be made: ' + str(e).splitlines()[0][:170])
                try:
                    close()
                except Exception:
                    pass

        # tabs
        with part('a tap on each tab opens it'):
            went = []
            for i in js("[...document.querySelectorAll('button[data-tab]')].map(b=>+b.dataset.tab)"):
                pg.click(f'button[data-tab="{i}"]')
                pg.wait_for_timeout(250)
                went.append((i, js("state.tab"), len(self.text(pg))))
            self.ok('a tap on each tab opens it', len(went) >= 5 and all(i == t and n > 150 for i, t, n in went) and not pg.errors, f'{went} errors {pg.errors}')
            pg.click('button[data-tab="0"]')
            pg.wait_for_timeout(250)

        # the wheel: a tap picks an hour, a second tap lets go, and the arrow keys walk the hours
        with part('the wheel: a tap picks an hour, a second tap lets go, arrow keys walk the hours, Escape lets go'):
            hour = "document.querySelector('.hr[data-i=\"3\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));state.sel"
            a, b = js(hour), js(hour)
            pg.focus('.wheel')
            pg.keyboard.press('ArrowRight')
            c = js("state.sel")
            pg.keyboard.press('ArrowRight')
            d = js("state.sel")
            pg.keyboard.press('Escape')
            self.ok('the wheel: a tap picks an hour, a second tap lets go, arrow keys walk the hours, Escape lets go',
                    [a, b, c, d, js("state.sel")] == [3, None, 0, 1, None] and not pg.errors, f'{[a, b, c, d]} errors {pg.errors}')

        # a fold closes and opens, and is kept
        with part('a tap on a heading folds it, the fold is kept, and a second tap opens it'):
            fold = None
            for tab in ('24', '5', '7', 'sky', 'my'):
                js(f"location.hash='#{tab}'")
                pg.wait_for_timeout(250)
                fold = js("(document.querySelector('#app button[data-fold]')||{dataset:{}}).dataset.fold||null")
                if fold:
                    break
            if fold:
                was = fold in js("state.shut")
                pg.click(f'#app button[data-fold="{fold}"]')
                pg.wait_for_timeout(200)
                flipped, kept = (fold in js("state.shut")) != was, (fold in saved().get('shut', [])) != was
                pg.click(f'#app button[data-fold="{fold}"]')
                pg.wait_for_timeout(200)
                back = (fold in js("state.shut")) == was
            self.ok('a tap on a heading folds it, the fold is kept, and a second tap opens it', bool(fold) and flipped and kept and back and not pg.errors,
                    f'fold {fold}, errors {pg.errors}')
            js("location.hash='#24'")
            pg.wait_for_timeout(250)

        # Settings: opens, a switch flips and flips back, light and dark by hand, closes on a tap outside
        with part('Settings opens, a switch flips and flips back, dark and light can be set by hand, and a tap outside closes it'):
            settings()
            opened = sheet_open()
            key = js("settingsDialog().querySelector('button[data-sw]').dataset.sw")
            state_of = lambda: js(f"settingsDialog().querySelector('button[data-sw=\"{key}\"]').getAttribute('aria-checked')")
            s0 = state_of()
            pg.click(f'#set button[data-sw="{key}"]')
            pg.wait_for_timeout(200)
            s1 = state_of()
            pg.click(f'#set button[data-sw="{key}"]')
            pg.wait_for_timeout(200)
            s2 = state_of()
            looks = []
            for v in ('dark', 'light', 'auto'):
                pg.click(f'#set button[data-set=look][data-v={v}]')
                pg.wait_for_timeout(200)
                looks.append(js("IS_DARK"))
            pg.mouse.click(5, 5)                              # outside the sheet
            pg.wait_for_timeout(200)
            self.ok('Settings opens, a switch flips and flips back, dark and light can be set by hand, and a tap outside closes it',
                    opened and s0 != s1 and s2 == s0 and looks[:2] == [True, False] and not sheet_open() and not pg.errors,
                    f'opened {opened}, switch {key} {s0}>{s1}>{s2}, dark {looks}, still open {sheet_open()}, errors {pg.errors}')

        # places: add one by zip code, go back to the first, remove the new one with two taps
        with part('a place is added by zip code, the first one is picked again, and a place is removed only on a second tap'):
            settings()
            pg.fill('#set form.add input[name=q]', '55082')
            pg.keyboard.press('Enter')
            pg.wait_for_timeout(1500)
            added = js("state.places.length"), js("state.at")
            settings()
            pg.click('#set button[data-place="0"]')
            pg.wait_for_timeout(600)
            first = js("state.at")
            settings()
            pg.click('#set button[data-rm="1"]')
            pg.wait_for_timeout(150)
            armed = js("state.places.length"), js("settingsDialog().querySelector('button[data-rm=\"1\"]').textContent")
            pg.click('#set button[data-rm="1"]')
            pg.wait_for_timeout(400)
            left = js("state.places.length"), len(saved()['places'])
            close()
            self.ok('a place is added by zip code, the first one is picked again, and a place is removed only on a second tap',
                    added == (2, 1) and first == 0 and armed == (2, 'Tap to remove') and left == (1, 1) and not pg.errors,
                    f'added {added}, back to {first}, after one tap {armed}, after two {left}, errors {pg.errors}')

        # the i on a part opens its About, and Done closes it
        with part('the i on a part opens About, and its button closes it'):
            pg.click('#app .inf >> nth=0')
            pg.wait_for_timeout(250)
            info = sheet_open(), js("SHEET_NOW")
            pg.click('#set [data-do=close] >> nth=0')
            pg.wait_for_timeout(150)
            self.ok('the i on a part opens About, and its button closes it', info == (True, 'info') and not sheet_open() and not pg.errors, f'{info} errors {pg.errors}')

        # holding the edit button for two seconds opens the page's editor. A plain tap only says so
        with part('a tap on the edit button only says to hold it, and holding it for two seconds opens the editor'):
            js("location.hash='#my'")
            pg.wait_for_timeout(300)
            if not js("document.querySelectorAll('button.ed').length"):
                js("state.ed=1;shownHtml='';draw()")
            # My page's Edit button stands at the end of the page, as on the other tabs, so it is brought into view first
            pg.locator('button.ed >> nth=0').scroll_into_view_if_needed()
            pg.wait_for_timeout(300)
            box = pg.locator('button.ed >> nth=0').bounding_box()
            x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
            pg.mouse.click(x, y)
            pg.wait_for_timeout(150)
            tapped = sheet_open(), js("(document.querySelector('.toast')||{}).textContent||''")
            pg.mouse.move(x, y)
            pg.mouse.down()
            pg.wait_for_timeout(2300)
            pg.mouse.up()
            pg.wait_for_timeout(250)
            held = sheet_open(), js("SHEET_NOW")
            self.ok('a tap on the edit button only says to hold it, and holding it for two seconds opens the editor',
                    tapped[0] is False and 'Hold' in tapped[1] and held == (True, 'edit:5') and not pg.errors, f'tap {tapped}, hold {held}, errors {pg.errors}')

        # in the editor of My page: drag the first part below the second, then move it back up with its button
        with part('parts of My page are reordered by dragging, the order is kept, and the up button moves one back'):
            order = lambda: js("[...settingsDialog().querySelectorAll('.er')].map(r=>r.dataset.id)")
            o0 = order()
            g = pg.locator('#set .er >> nth=0').locator('.gr').bounding_box()
            r2 = pg.locator('#set .er >> nth=1').bounding_box()
            pg.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2)
            pg.mouse.down()
            for k in range(1, 7):
                pg.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2 + (r2['y'] + r2['height'] * 0.8 - g['y']) * k / 6)
            pg.mouse.up()
            pg.wait_for_timeout(300)
            o1, kept = order(), saved().get('ord', [])[:2]
            pg.click(f'#set button[data-up="{o0[0]}"]')
            pg.wait_for_timeout(300)
            o2 = order()
            close()
            self.ok('parts of My page are reordered by dragging, the order is kept, and the up button moves one back',
                    len(o0) > 3 and o1[:2] == [o0[1], o0[0]] and kept == o1[:2] and o2 == o0 and not pg.errors,
                    f'before {o0[:3]}, dragged {o1[:3]}, saved {kept}, after up {o2[:3]}, errors {pg.errors}')

        # a swipe left goes to the next tab, a swipe right comes back
        with part('a swipe left opens the next tab, a swipe right comes back, and a small move does nothing'):
            js("location.hash='#24'")
            pg.wait_for_timeout(300)
            swipe = """(x0,x1)=>{const el=document.getElementById('app'),mk=(type,x)=>{const t=new Touch({identifier:1,target:el,clientX:x,clientY:400});
                el.dispatchEvent(new TouchEvent(type,{touches:type=='touchend'?[]:[t],changedTouches:[t],bubbles:true}))};mk('touchstart',x0);mk('touchend',x1);return state.tab}"""
            t0 = js("state.tab")
            t1 = pg.evaluate(f"({swipe})(300,100)")
            t2 = pg.evaluate(f"({swipe})(100,300)")
            small = pg.evaluate(f"({swipe})(200,170)")           # too short to count
            shown_tabs = js("tabsShown()")
            self.ok('a swipe left opens the next tab, a swipe right comes back, and a small move does nothing',
                    t1 == shown_tabs[shown_tabs.index(t0) + 1] and t2 == t0 and small == t0 and not pg.errors, f'{t0} > {t1} > {t2}, small {small}, errors {pg.errors}')

        # share: one PNG picture goes to the phone's share sheet
        with part('the share button hands one PNG picture to the share sheet'):
            js("""Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});
                  Object.defineProperty(navigator,'share',{value:async d=>{window._shared={n:d.files.length,type:d.files[0].type,size:d.files[0].size,title:d.title}},configurable:true})""")
            pg.click('[data-do=share] >> nth=0')
            try:
                pg.wait_for_function("window._shared", timeout=8000)
            except Exception:
                pass
            sh = js("window._shared||null")
            self.ok('the share button hands one PNG picture to the share sheet', bool(sh) and sh['n'] == 1 and sh['type'] == 'image/png' and sh['size'] > 20000 and not pg.errors,
                    f'{sh}, note {js("(document.querySelector(\'.toast\')||{}).textContent||\'\'")!r}, errors {pg.errors}')

        # the tour opens from Settings and its arrow goes to the next picture
        with part('the tour opens from Settings and its arrow shows the next picture'):
            settings()
            pg.click('#set button[data-do=tour]')
            pg.wait_for_timeout(300)
            s0 = js("SHEET_NOW"), js("tourOn(settingsDialog())")
            pg.click('#set button[data-tour="1"]')
            pg.wait_for_timeout(400)
            s1 = js("tourOn(settingsDialog())")
            close()
            self.ok('the tour opens from Settings and its arrow shows the next picture', s0 == ('tour', 0) and s1 == 1 and not pg.errors, f'{s0} then {s1}, errors {pg.errors}')

        # a second page with a storm warning out, for the warning sheet, the house jobs, your own activities and installing
        stamp = lambda h: (NOW + dt.timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%S+00:00')
        warning = {'features': [{'id': 'w1', 'properties': {
            'id': 'w1', 'event': 'Winter Storm Warning', 'status': 'Actual', 'messageType': 'Alert', 'severity': 'Severe', 'sent': stamp(-1),
            'effective': stamp(-1), 'onset': stamp(0), 'expires': stamp(6), 'ends': stamp(12), 'headline': 'Winter Storm Warning until tomorrow',
            'description': '* WHAT...Heavy snow. Total snow of 6 to 9 inches.\n\n* WHERE...Ramsey County.\n\n* WHEN...Until noon tomorrow.',
            'instruction': 'Slow down.', 'senderName': 'NWS Twin Cities MN'}}]}
        wp = self.page(Net(alerts=warning))
        wp.set_default_timeout(5000)
        self.settle(wp)
        wsaved = lambda: json.loads(wp.evaluate(f"localStorage.getItem('{KEY}')"))

        with part('a storm warning shows in a bar, and a tap on it opens the warning in full'):
            bar = wp.evaluate("(document.querySelector('#app [data-do=alerts]')||{}).textContent||''")
            wp.click('#app [data-do=alerts]')
            wp.wait_for_timeout(250)
            sheet = wp.evaluate("[settingsDialog().open,settingsDialog().getAttribute('aria-label'),settingsDialog().innerText]")
            wp.evaluate("settingsDialog().close()")
            self.ok('a storm warning shows in a bar, and a tap on it opens the warning in full',
                    'Winter Storm Warning' in bar and sheet[0] and sheet[1] == 'Weather warnings' and 'Heavy snow' in sheet[2] and not wp.errors,
                    f'bar {bar[:60]!r}, sheet {sheet[:2]} {sheet[2][:80]!r}, errors {wp.errors}')

        with part('a house job is ticked off, the tick is kept, and Undo brings it back'):
            jobs = wp.evaluate("[...document.querySelectorAll('#app [data-job]')].map(b=>b.dataset.job)")
            job = [j for j in jobs if j != 'undo'][0]
            wp.click(f'#app [data-job="{job}"]')
            wp.wait_for_timeout(300)
            ticked = [k for k in wsaved()['done'] if k.endswith('|' + job)], wp.evaluate("[...document.querySelectorAll('#app [data-job]')].map(b=>b.dataset.job)")
            wp.click('#app [data-job="undo"]')
            wp.wait_for_timeout(300)
            undone = wsaved()['done'], wp.evaluate("[...document.querySelectorAll('#app [data-job]')].map(b=>b.dataset.job)")
            self.ok('a house job is ticked off, the tick is kept, and Undo brings it back',
                    len(ticked[0]) == 1 and job not in ticked[1] and 'undo' in ticked[1] and undone[0] == {} and job in undone[1] and not wp.errors,
                    f'jobs {jobs}, after the tick {ticked}, after Undo {undone}, errors {wp.errors}')

        with part('a ready-made activity is added from Add more, and it is kept'):
            wp.click('.ib[data-do=settings]')
            wp.wait_for_timeout(250)
            wp.evaluate("document.querySelectorAll('#set details').forEach(d=>d.open=true)")
            wp.click('#set [data-own="more:0"]')
            wp.wait_for_timeout(300)
            page = wp.evaluate("SHEET_NOW")
            wp.click('#set [data-own="add:golf"]')
            wp.wait_for_timeout(300)
            own = wp.evaluate("state.own.act.map(a=>a.n)"), [a.get('n') for a in wsaved()['own']['act']]
            self.ok('a ready-made activity is added from Add more, and it is kept', page == 'more' and own[0] == ['Golf'] and own[1] == ['Golf'] and not wp.errors,
                    f'page {page}, activities {own}, errors {wp.errors}')

        with part('Install as an app asks the phone to install it'):
            wp.evaluate("settingsDialog().close()")
            wp.evaluate("""const e=new Event('beforeinstallprompt');e.prompt=()=>{window._asked=1;return Promise.resolve()};
                           e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)""")
            wp.click('.ib[data-do=settings]')
            wp.wait_for_timeout(250)
            wp.evaluate("document.querySelectorAll('#set details').forEach(d=>d.open=true)")
            wp.click('#set [data-do=install]')
            wp.wait_for_timeout(300)
            self.ok('Install as an app asks the phone to install it', wp.evaluate("window._asked") == 1 and not wp.errors, f'asked {wp.evaluate("window._asked||0")}, errors {wp.errors}')

        # Check for update: Settings shows the version, the site is asked which one it serves, and a newer one opens the app again
        name = 'Check for update says when the app is the latest, says when it can’t check, and opens the app again when the site has a newer version'
        with part(name):
            said = "document.querySelector('#set [data-do=update]').parentElement.querySelector('.msg').textContent"

            def check_for_update():
                if not wp.evaluate("settingsDialog().open"):
                    wp.click('.ib[data-do=settings]')
                    wp.wait_for_timeout(250)
                wp.click('#set [data-do=update]')
                wp.wait_for_timeout(700)

            version = wp.evaluate("APP_VERSION")
            served = json.load(open(os.path.join(ROOT, 'version.json'), encoding='utf-8'))['version']
            check_for_update()
            shown = wp.evaluate("document.querySelector('#set [data-do=update]').closest('.fold').innerText")
            latest = wp.evaluate(said)
            wp.route('**/version.json*', lambda route: route.abort())                 # the site can't be reached
            check_for_update()
            offline = wp.evaluate(said)
            wp.unroute('**/version.json*')
            wp.route('**/version.json*', lambda route: route.fulfill(json={'version': '2099-01-01 a'}))    # the site has a newer one
            wp.evaluate("window._same_page=1")
            check_for_update()
            wp.wait_for_timeout(1500)
            opened_again = wp.evaluate("window._same_page") is None and '°' in self.text(wp)
            wp.unroute('**/version.json*')
            self.ok(name, bool(re.fullmatch(r'\d{4}-\d\d-\d\d [a-z]+', version)) and version == served and f'Version {version}' in shown and
                    latest == 'You have the latest version.' and 'online' in offline and opened_again and not wp.errors,
                    f'version in the page {version!r}, in version.json {served!r}; latest: {latest!r}; offline: {offline!r}; opened again: {opened_again}; errors {wp.errors}')
        wp.context.close()

        # radar: step to a frame, play and stop, and switch between the radar and the weather map
        with part('the radar steps to a frame, plays and stops, and switches to the weather map and back'):
            rnet = Net(radar=True)
            rp = self.page(rnet)
            rp.set_default_timeout(5000)
            self.settle(rp)
            rp.evaluate("location.hash='#radar'")
            rp.wait_for_timeout(1500)
            frames = rp.evaluate("[...document.querySelectorAll('#app button[data-frame]')].map(b=>+b.dataset.frame)")
            rp.click(f'#app button[data-frame="{frames[-1]}"]')
            rp.wait_for_timeout(200)
            stepped = rp.evaluate("state.frame")
            rp.click('#app button[data-play]')
            rp.wait_for_timeout(1000)
            playing = bool(rp.evaluate("playTimer")), rp.evaluate("state.frame")
            rp.click('#app button[data-play]')
            rp.wait_for_timeout(200)
            stopped = not rp.evaluate("playTimer")
            views = rp.evaluate("[...document.querySelectorAll('#app button[data-rv]')].map(b=>b.dataset.rv)")
            was = rp.evaluate("state.rv")
            other = [v for v in views if v != was][0]
            rp.click(f'#app button[data-rv="{other}"]')
            rp.wait_for_timeout(500)
            switched = rp.evaluate("state.rv")
            rp.click(f'#app button[data-rv="{was}"]')
            rp.wait_for_timeout(500)
            back = rp.evaluate("state.rv")
            self.ok('the radar steps to a frame, plays and stops, and switches to the weather map and back',
                    len(frames) > 2 and stepped == frames[-1] and playing[0] and playing[1] != stepped and stopped and switched == other and back == was and not rp.errors,
                    f'frames {frames}, stepped to {stepped}, playing {playing}, stopped {stopped}, views {views}: {was} > {switched} > {back}, errors {rp.errors}')
            rp.context.close()

        # the refresh button asks weather.gov again
        with part('the refresh button asks for the forecast again'):
            net.count()
            pg.click('#app [data-do=refresh] >> nth=0')
            pg.wait_for_timeout(1200)
            seen = net.count()
            self.ok('the refresh button asks for the forecast again', seen['gridpoints'] == 1 and not pg.errors, f'{seen} errors {pg.errors}')

        pg.context.close()

    # ---- every hour of the day ----
    def every_hour(self):
        """The 24 hours of a day, one at a time. The page's clock and the made-up forecast both start at that hour,
        and every tab has to open whole: no errors, nothing blank, no part replaced by its "can't be drawn" note.
        This is here because the Sky tab and My page once failed from dawn to noon and worked the rest of the day."""
        global NOW
        real, bad = NOW, []
        try:
            for hour in range(24):
                NOW = real.replace(hour=0) + dt.timedelta(hours=hour)
                pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20))
                self.settle(pg, 1200)
                when = (NOW - dt.timedelta(hours=6)).strftime('%-I %p') + ' in Minnesota'
                for tab in ('24', '5', '7', 'radar', 'sky', 'my'):
                    pg.evaluate(f"location.hash='#{tab}'")
                    pg.wait_for_timeout(150)
                    t = self.text(pg)
                    broken = pg.locator('#app .oops').count()
                    if len(t) <= 150 or broken or 'be shown right now' in t:
                        bad.append(f'{when}, tab {tab}: ' + ('blank' if len(t) <= 150 else f'{broken} part(s) not drawn' if broken else 'the forecast was not shown'))
                    if tab == '7':                        # the 14 days: a row for every day, whatever the hour
                        rows = pg.evaluate("state.span=14;draw();rows=document.querySelectorAll('#seven .g14 tbody tr').length;state.span=7;draw();rows")
                        if rows != 14 or pg.locator('#app .oops').count():
                            bad.append(f'{when}, the 14 days: {rows} rows, not 14')
                if pg.errors:
                    bad.append(f'{when}: {pg.errors[0]}')
                pg.context.close()
        finally:
            NOW = real
        self.ok('every tab opens whole at every hour of the day', not bad, f'{len(bad)} problem(s). ' + '; '.join(bad[:5]))

    # ---- 13 ----
    def fourteen_days(self):
        """The switch in the corner of the 7 days. It shows 14 plain days, which fill a phone screen and never need scrolling,
        and it is not there at all when days 8 to 14 did not come."""
        rows = "[...document.querySelectorAll('#seven .g14 tbody tr')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())"
        parts = "document.querySelectorAll('#seven td.hs').length"       # the cells of the 7 days by time of day
        switch = '#seven button[data-span]'

        def open_7_days(net, size=None):
            # the page's clock is held at the hour the made-up services start from. Left on the real clock, a run that began
            # before midnight in Minnesota and reached this check after it saw a different "today" than the services did,
            # and days 8 to 14 came out a day late. Found at midnight on 2027-01-02
            pg = self.page(net, fixed=NOW + dt.timedelta(minutes=20), touch=True)
            pg.set_default_timeout(5000)
            if size:
                pg.set_viewport_size({'width': size[0], 'height': size[1]})
                pg.reload()
            self.settle(pg, 2000)
            pg.evaluate("location.hash='#7'")
            pg.wait_for_timeout(400)
            return pg

        def flip(pg):
            pg.click(switch)
            pg.wait_for_timeout(300)

        @contextlib.contextmanager
        def group(name):
            """If the switch is not there to tap, that is a failure of this check, not a crash of the checks."""
            try:
                yield
            except Exception as e:
                self.ok(name, False, 'the taps could not be made: ' + str(e).splitlines()[0][:170])

        name = 'the 7-day / 14-day switch shows 14 plain days, with days 8 to 14 from Open-Meteo, and a second tap brings the 7 days back'
        with group(name):
            pg = open_7_days(Net())
            js = pg.evaluate
            before = js(parts)
            flip(pg)
            got, heat = js(rows), pg.locator('#heat').count()
            week = [f'{d}°' for d in js("shownModel.days.map(d=>Math.round(d.hi))")]
            want = [f'{hi}° {lo}° {chance}%' for hi, lo, chance in SECOND_WEEK]
            flip(pg)
            after = js(parts)
            self.ok(name, before > 20 and len(got) == 14 and got[0].startswith('Today') and all(w in g for w, g in zip(week, got)) and
                    all(g.endswith(w) for w, g in zip(want, got[7:])) and heat == 0 and after == before and not pg.errors,
                    f'cells before {before} and after {after}, heat maps still shown {heat}, rows {got}, errors {pg.errors}')
        name = 'with one of days 8 to 14 missing, the switch goes and the 7 days show'
        with group(name):                                               # no table with a gap in it
            js("state.span=14;state.week2['%s'].days.splice(9,1);shownHtml='';draw()" % PK)
            gap = [pg.locator(switch).count(), pg.locator('#seven .g14').count(), js(parts)]
            self.ok(name, gap == [0, 0, before] and not pg.errors, f'switch, 14 days, cells: {gap} errors {pg.errors}')
            pg.context.close()

        # in the evening, after a wet morning: today's chance is what is still to come, not what is over
        name = "in the 14 days, today's chance of rain or snow counts only the parts of the day still to come"
        with group(name):
            global NOW
            real = NOW
            try:
                NOW = real.replace(hour=1)                              # 7 PM in Minnesota in winter, 8 PM in summer
                wet_then_dry = {**forecast(start=-13, hours=193), 'probabilityOfPrecipitation': series(lambda i: 90 if i < 12 else 5, start=-13, hours=193)}
                pg = self.page(Net(grid=wet_then_dry), fixed=NOW + dt.timedelta(minutes=20), touch=True)
                pg.set_default_timeout(5000)
                self.settle(pg, 2000)
                pg.evaluate("location.hash='#7'")
                pg.wait_for_timeout(400)
                over = pg.evaluate("shownModel.days[0].per.filter(p=>p&&p.past&&!p.empty).map(p=>p.pop)")
                flip(pg)
                today = pg.evaluate(rows)[0]
                self.ok(name, 90 in over and today.startswith('Today') and today.endswith(' 5%') and not pg.errors, f'parts that are over {over}, the row {today!r}, errors {pg.errors}')
                pg.context.close()
            finally:
                NOW = real

        # the 14 days on a phone: the whole screen, no more. Four phones, the last one with the browser's own bars showing
        name = 'the 14 days fill a phone screen and need no scrolling, at four phone sizes, and the switch does not move'
        with group(name):
            bad = []
            for w, h in ((390, 844), (430, 932), (375, 667), (375, 548)):
                pg = open_7_days(Net(), (w, h))
                for view in ('7-day', '14-day'):
                    if view == '14-day':
                        flip(pg)
                    m = pg.evaluate("""(()=>{const r=e=>e.getBoundingClientRect(),R=[...document.querySelectorAll('#seven .g14 tbody tr')].map(e=>r(e).height),
                        L=document.querySelector('#seven .g14.far tbody tr:last-child'),s=r(document.querySelector('#seven button[data-span]'));
                        return {tall:document.documentElement.scrollHeight-innerHeight,wide:document.documentElement.scrollWidth-innerWidth,
                        gap:L?r(document.querySelector('nav')).top-r(L).bottom:0,rows:R.length,uneven:R.length?Math.max(...R)-Math.min(...R):0,
                        cut:[...document.querySelectorAll('#seven .g14 td, #seven .g14 tbody th')].filter(c=>c.scrollWidth>c.clientWidth+1).length,
                        sw:[Math.round(s.x),Math.round(s.y),Math.round(s.width),Math.round(s.height)]}})()""")
                    if view == '7-day':
                        corner = m['sw']
                        if m['wide'] > 0 or corner[2] < 40 or corner[3] < 40:
                            bad.append(f'{w}x{h} 7-day: wider than the screen by {m["wide"]}, or a switch too small to tap {corner}')
                    elif m['tall'] > 0 or m['wide'] > 0 or m['gap'] < 0 or m['rows'] != 14 or m['uneven'] > 1.5 or m['cut'] or m['sw'] != corner:
                        bad.append(f'{w}x{h} 14-day: {m}, the switch was at {corner}')
                if pg.errors:
                    bad.append(f'{w}x{h}: {pg.errors[0]}')
                pg.context.close()
            self.ok(name, not bad, '; '.join(bad[:4]))

        name = 'on a phone on its side the two weeks stand next to each other, on one screen'
        with group(name):
            pg = open_7_days(Net(), (844, 390))
            flip(pg)
            m = pg.evaluate("""(()=>{const T=[...document.querySelectorAll('#seven .g14')].map(t=>t.getBoundingClientRect());
                return {tables:T.length,beside:T.length==2&&T[1].left>T[0].right&&Math.abs(T[1].top-T[0].top)<2,below:T.length==2?Math.round(T[1].bottom-innerHeight):0,
                wide:document.documentElement.scrollWidth-innerWidth}})()""")
            self.ok(name, m['beside'] and m['below'] <= 0 and m['wide'] <= 0 and not pg.errors, f'{m} errors {pg.errors}')
            pg.context.close()

        # days 8 to 14 did not come: no switch, and the tab is the 7 days
        name = 'when days 8 to 14 do not come there is no switch, and the 7 days and the heat maps show as before'
        with group(name):
            net = Net(second_week=False)
            pg = open_7_days(net)
            asked = any('daily=' in u for u in net.log)
            pg.evaluate("state.span=14;shownHtml='';draw()")            # even if 14 days was picked before the data went
            t = self.text(pg)
            none = [pg.locator(switch).count(), pg.locator('#seven .g14').count(), pg.locator('#heat').count(), pg.evaluate(parts)]
            self.ok(name, asked and none[:3] == [0, 0, 1] and none[3] > 20 and 'Morning' in t and not pg.errors,
                    f'days 8 to 14 asked for: {asked}. Switch, 14 days, heat maps, cells: {none}, errors {pg.errors}')
            pg.context.close()

    # ---- 14 ----
    def seven_days_on_my_page(self):
        """On My page the 7 days stand in one column among others. Whatever the screen shape, every box has to keep
        inside its own cell. This is here because on a phone on its side the boxes once ran into each other.
        The band over days 8 to 14 is left out: its words are meant to run across the empty cells beside it."""
        bad = []
        for w, h in ((390, 844), (844, 390), (740, 360), (667, 375), (1440, 900)):
            pg = self.page(Net(), touch=True)
            pg.set_viewport_size({'width': w, 'height': h})
            pg.reload()
            self.settle(pg, 2000)
            pg.evaluate("location.hash='#my'")
            pg.wait_for_timeout(400)
            for span in (7, 14):
                pg.evaluate(f"state.span={span};draw()")
                pg.wait_for_timeout(200)
                m = pg.evaluate("""(()=>{const C=[...document.querySelectorAll('#seven .grid tbody th, #seven .grid td, #seven .grid:not(.far) thead th')],
                    out=C.filter(c=>{const r=c.getBoundingClientRect();return c.scrollWidth>c.clientWidth+1||[...c.querySelectorAll('div,b,i,small,button')].some(e=>{
                    const q=e.getBoundingClientRect();return q.width&&(q.left<r.left-1.5||q.right>r.right+1.5)})}).map(c=>c.innerText.replace(/\\s+/g,' ').trim().slice(0,24));
                    return {cells:C.length,out:out.slice(0,3),count:out.length,wide:document.documentElement.scrollWidth-innerWidth}})()""")
                if m['cells'] < 30 or m['count'] or m['wide'] > 0:
                    bad.append(f"{w}x{h}, {span} days: {m['count']} of {m['cells']} boxes spill out of their cell, such as {m['out']}; page wider than the screen by {m['wide']}")
            if pg.errors:
                bad.append(f'{w}x{h}: {pg.errors[0]}')
            pg.context.close()
        self.ok('on My page the 7 days and the 14 days keep every box inside its cell, upright, on its side and on a wide screen', not bad, '; '.join(bad[:3]))

    # ---- 5 ----
    def services_down(self, good_saved):
        for mode in ('down', '503', 'junk'):
            pg = self.page(Net(mode))
            self.settle(pg, 4000)
            t = self.text(pg)
            self.ok(f'first open, services {mode}: a message and a Try again button', 'didn’t answer' in t and 'Try again' in t and not pg.errors,
                    f'errors {pg.errors}, text {t[:120]!r}')
            pg.context.close()
        old = json.loads(good_saved)
        old['data'][PK]['at'] -= 5 * 3600 * 1000          # the saved forecast is five hours old
        old.get('grid', {}).pop(PK, None)
        pg = self.page(Net('down'), saved=old)
        self.settle(pg, 4000)
        t = self.text(pg)
        self.ok('services down with a forecast saved: it stays on screen, with a note', 'isn’t answering' in t and '°' in t and not pg.errors,
                f'errors {pg.errors}, text {t[:160]!r}')
        pg.context.close()
        return old

    # ---- 6 ----
    def retry_pacing(self, old_saved):
        net = Net('down')
        pg = self.page(net, saved=old_saved, clock=True)
        bursts, last = 0, -999
        for second in range(0, 20 * 60, 5):               # twenty minutes on the page's clock, five seconds at a time
            pg.clock.run_for(5000)
            pg.wait_for_timeout(15)                       # real time, for the failed requests to come back
            asked = [u for u in net.log if '/points/' in u.split('?')[0] and not u.split('?')[0].endswith('/stations') or '/gridpoints/' in u]
            net.log = []
            if asked:
                if second - last > 30:
                    bursts += 1
                last = second
        # at once, then after 1, 2, 5 and 10 minutes: five tries in twenty minutes. Before pacing it was one a minute
        self.ok('during an outage the forecast is asked for less and less often', 3 <= bursts <= 6, f'{bursts} tries in 20 minutes (expected about 5)')
        pg.context.close()

    # ---- 7 ----
    def damaged_saved_data(self, good_saved):
        now = int(time.time() * 1000)
        cases = {'not JSON at all': '{not json', 'hours is not a list': {'places': [PLACE], 'at': 0, 'data': {PK: {'hours': 'oops', 'tz': 'America/Chicago', 'at': now}}},
                 'a time zone that does not exist': {'places': [PLACE], 'at': 0, 'data': {PK: {'hours': [{'ms': now, 't': 20, 'd': '2026-12-28', 'h': 3}], 'tz': 'Nowhere/Zone', 'at': now}}},
                 'a place with no position': {'places': [{'name': 5}], 'at': 0},
                 'settings of the wrong kind': {'places': [PLACE], 'at': 0, 'own': 'x', 'act': 3, 'job': 'q', 'bands': 'z', 'off': 7, 'ord': 'x', 'shut': 5, 'grid': 'x', 'wb': 'x', 'sb': [90, 50, 10]}}
        junk = [7, 'x', [], {'at': now}, {'at': now, 'v': 'x', 'L': 'x', 'h': 5, 'p': {}, 's': 3, 'st': 'x', 'near': 5, 'd': 1, 't': 'x', 'days': 'x'},
                {'at': now, 'v': [], 'L': [{}], 'h': [None], 'p': [None], 's': {'v': 'x'}, 'st': [{}], 'near': [{}], 't': now, 'lo': [1], 'hi': [1], 'md': [1], 'r': [1],
                 'days': [None, {}, {'d': 5, 'hi': 'x'}]}, None]
        for key in ('al', 'air', 'gnd', 'obs', 'past', 'met', 'stn', 'norm', 'spc', 'grid', 'week2', 'lake', 'coast'):
            for i, j in enumerate(junk):
                s = json.loads(good_saved)
                s[key] = {PK: j}
                cases[f'saved "{key}" in odd shape {i + 1}'] = s
        bad = []
        pg = self.page(Net('down'))
        for name, saved in cases.items():                 # one browser page: put the data in place, open the app again, look at two tabs
            del pg.errors[:]
            pg.evaluate("v=>{location.hash='';localStorage.setItem('%s',v)}" % KEY, saved if isinstance(saved, str) else json.dumps(saved))
            pg.reload()
            pg.wait_for_timeout(350)
            sizes = self.tabs(pg, ('24', 'my'), 150)
            if min(sizes.values()) < 40 or pg.errors:
                bad.append(f'{name}: {sizes} {pg.errors[:1]}')
        pg.context.close()
        self.ok(f'damaged data saved on the device never leaves a blank page ({len(cases)} kinds)', not bad, '; '.join(bad[:4]))

    # ---- 8 ----
    def cannot_draw(self):
        net = Net()
        pg = self.page(net)
        self.settle(pg)
        pg.evaluate("window._view=view;let n=0;view=function(){if(n++<1)throw new Error('made to fail once');return _view()};shownHtml='';draw()")
        self.settle(pg, 2500)
        self.ok('a forecast that fails to draw once is dropped, fetched again and shown', 'updated' in self.text(pg) and '°' in self.text(pg), self.text(pg)[:120])
        pg.evaluate("view=function(){throw new Error('made to fail always')};shownHtml='';mendAt=0;draw()")
        self.settle(pg, 2500)
        t = self.text(pg)
        places = pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).places.length")
        self.ok('a forecast that can never be drawn gives a message, and places are kept', 'can’t be shown' in t and 'Try again' in t and places == 1, t[:120])
        pg.evaluate("view=_view")
        pg.click('button[data-do=refresh]')
        self.settle(pg, 2500)
        self.ok('Try again brings the forecast back', '°' in self.text(pg) and 'can’t be shown' not in self.text(pg), self.text(pg)[:120])
        pg.context.close()

    # ---- 9 ----
    def odd_answers(self):
        f = forecast
        cases = {'only three hours': f(hours=3), 'only temperatures': {'temperature': series(lambda i: -5)}, 'starts two days ahead': f(start=48),
                 'ends in two hours': f(start=-30, hours=32), 'temperatures as text': {**f(), 'temperature': series(lambda i: '-5')},
                 'weather words missing': {**f(), 'weather': series(lambda i: [{'weather': None, 'coverage': None}])},
                 'no elevation': {k: v for k, v in f().items() if k != 'elevation'}, 'a field that cannot be read': {**f(), 'skyCover': {'uom': 'x', 'values': [{'validTime': 'garbage', 'value': 5}]}}}
        bad = []
        for name, grid in cases.items():
            pg = self.page(Net(grid=grid))
            self.settle(pg, 1000)
            sizes = self.tabs(pg, wait=150)
            if min(sizes.values()) < 40 or pg.errors:
                bad.append(f'{name}: {sizes} {pg.errors[:1]}')
            pg.context.close()
        self.ok(f'odd forecasts from weather.gov cause no errors ({len(cases)} kinds)', not bad, '; '.join(bad[:4]))
        others = {'an empty object': {}, 'an empty list': [], 'null': None, 'plain text': 'maintenance', 'a server error': 500,
                  'empty lists inside': {'properties': {'timeseries': []}, 'data': [], 'features': [], 'hourly': {}, '@graph': [], 'results': [], 'meta': {}},
                  'hollow items': {'data': [{}], 'features': [{}], 'hourly': {'time': ['2026-12-27T00:00'], 'us_aqi': [None], 'uv_index': [None], 'snow_depth': [None], 'pressure_msl': [None]}, '@graph': [{}], 'meta': [{}]},
                  'empty fields': {'properties': None, 'data': None, 'features': [{'properties': None}], 'hourly': None, '@graph': None, 'meta': None},
                  'wrong kinds': {'data': 'none', 'features': 'none', 'hourly': {'time': 'now', 'us_aqi': 5, 'uv_index': 'x', 'snow_depth': {}, 'pressure_msl': 'high'}, '@graph': 5, 'meta': {'valid': 7}}}
        bad = []
        for name, body in others.items():
            pg = self.page(Net(others=body))
            self.settle(pg, 1500)
            sizes = self.tabs(pg, wait=150)
            if min(sizes.values()) < 150 or pg.errors:
                bad.append(f'{name}: {sizes} {pg.errors[:1]}')
            pg.context.close()
        self.ok(f'odd answers from the other services cause no errors ({len(others)} kinds)', not bad, '; '.join(bad[:4]))


    # ---- 16 ----
    def uv_chart(self):
        """The UV chart on My page: the name of each band (Low, Moderate, High...) stands clear of the line, of the
        highest number and of the dashed "now" line, and the number is not on the "now" line either. A band tall enough
        for a name above or below the line always has its name. Tried with five kinds of day (the same all day, a dull
        winter day, a winter day, a spring day, a summer day) at five times of day. This is here because the names were
        always at the left edge, where "now" is in the morning and where the line starts, and because the first fix
        left "Low" off a real December day: the line ran along the bottom of the band, where the name used to go."""
        global NOW, UV_BY_HOUR
        days = {'the same all day': lambda h: 2,
                'a dull winter day': lambda h: 0.7 * math.sin((h - 8) / 8.6 * math.pi) if 8 < h < 16.6 else 0,     # the line stays along the bottom
                'a winter day': lambda h: 1.6 * math.sin((h - 7.5) / 9.5 * math.pi) if 7.5 < h < 17 else 0,
                'a spring day': lambda h: 4.4 * math.sin((h - 6.5) / 12.5 * math.pi) if 6.5 < h < 19 else 0,
                'a summer day': lambda h: 9 * math.sin((h - 5.5) / 15.5 * math.pi) if 5.5 < h < 21 else 0}
        measure = """(() => { const s = document.querySelector('svg.uvs'); if (!s) return null;
            const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] };
            const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
            const names = [...s.querySelectorAll('text.bn')], number = s.querySelector('text.pk'), now = s.querySelector('path.nw');
            const line = s.querySelector('path.li'), m = s.getScreenCTM(), long = line.getTotalLength(), dots = [], on = [];
            for (let i = 0; i <= 200; i++) { const p = line.getPointAtLength(long * i / 200).matrixTransform(m); dots.push([p.x, p.y]) }
            for (const name of names) {
                const b = box(name), letters = [b[0], b[1] + 3, b[2], b[3] - 2];      // the box of a line of text is taller than its letters
                if (number && hit(letters, box(number))) on.push(name.textContent + ' under the highest number');
                if (now && hit(letters, box(now))) on.push(name.textContent + ' under the now line');
                if (dots.some(p => p[0] > letters[0] && p[0] < letters[2] && p[1] > letters[1] && p[1] < letters[3])) on.push(name.textContent + ' under the line');
            }
            if (number && now && hit(box(number), box(now))) on.push('the highest number on the now line');
            const named = names.map(n => +n.getAttribute('y')), words = ['Low', 'Moderate', 'High', 'Very high', 'Extreme'];
            [...s.querySelectorAll('rect.ab0')].forEach((band, i) => {     // the chart is 100 units tall: 30 is room for a name and the line
                const top = +band.getAttribute('y'), tall = +band.getAttribute('height');
                if (tall >= 30 && !named.some(y => y > top && y <= top + tall)) on.push(words[i] + ' has no name');
            });
            return { names: names.length, on } })()"""
        real, bad, charts, names = NOW, [], 0, 0
        try:
            for day, uv in days.items():
                UV_BY_HOUR = uv
                for hour in (7, 8, 10, 11, 20):                        # the hour in Minnesota
                    NOW = real.replace(hour=0) + dt.timedelta(hours=hour + 6)
                    pg = self.page(Net(), path='#my', fixed=NOW + dt.timedelta(minutes=20))
                    self.settle(pg, 1200)
                    got = pg.evaluate(measure)
                    when = f'{day}, {hour}:20'
                    if got is None:
                        bad.append(f'{when}: no UV chart')
                    else:
                        charts += 1
                        names += got['names']
                        if got['names'] < 2:
                            bad.append(f"{when}: only {got['names']} band name(s)")
                        bad += [f'{when}: {x}' for x in got['on']]
                    if pg.errors:
                        bad.append(f'{when}: {pg.errors[0]}')
                    pg.context.close()
        except Exception as e:
            bad.append('the chart could not be measured: ' + str(e).splitlines()[0][:170])
        finally:
            NOW, UV_BY_HOUR = real, None
        self.ok('in the UV chart the band names stand clear of the line, the highest number and the "now" line',
                not bad and charts == 25, f'{charts} charts, {names} names, {len(bad)} problem(s). ' + '; '.join(bad[:6]))

    # ---- 10 ----
    def bands(self):
        pg = self.page(Net())
        self.settle(pg, 2000)
        saved = lambda: json.loads(pg.evaluate(f"localStorage.getItem('{KEY}')"))
        pg.click('[data-do=settings]')
        pg.evaluate("document.querySelector('details[data-k=wbands]').open=true;document.querySelector('details[data-k=sbands]').open=true")
        pg.click('[data-do=wEd]')
        pg.click('[data-st=w0][data-by="1"]')
        pg.fill('[data-sn=w2]', '30')
        pg.keyboard.press('Enter')
        pg.click('[data-do=sEd]')
        pg.fill('[data-sn=s0]', '10')
        pg.keyboard.press('Tab')
        pg.wait_for_timeout(200)
        self.ok('wind and cloud bands change in Settings and are saved', saved().get('wb') == [9, 11, 30] and saved().get('sb') == [10, 45, 75] and not pg.errors,
                f"wind {saved().get('wb')}, cloud {saved().get('sb')}, errors {pg.errors}")
        pg.reload()
        self.settle(pg, 1500)
        live = pg.evaluate("[WIND_STARTS,CLOUD_STARTS,windLevel(9),windLevel(8),cloudLevel(12),cloudLevel(9)]")
        self.ok('the changed bands are used after the app is opened again', live == [[9, 11, 30], [10, 45, 75], 1, 0, 1, 0] and not pg.errors, f'{live} errors {pg.errors}')
        pg.click('[data-do=settings]')
        pg.evaluate("document.querySelector('details[data-k=wbands]').open=true;document.querySelector('details[data-k=sbands]').open=true")
        pg.click('[data-do=wEd]')
        pg.click('.rs')                                   # one tap only warns
        pg.wait_for_timeout(150)
        warned = pg.evaluate("(document.querySelector('.toast')||{}).textContent||''")
        self.ok('one tap on Reset warns and changes nothing', saved().get('wb') == [9, 11, 30] and 'will be removed' in warned and not pg.errors,
                f"wind {saved().get('wb')}, warning {warned!r}, errors {pg.errors}")
        pg.click('.rs')                                   # the second tap resets
        pg.click('[data-do=sEd]')
        pg.click('.rs')
        pg.click('.rs')
        pg.wait_for_timeout(200)
        s = saved()
        self.ok('a second tap on Reset puts the default bands back', s.get('wb') is None and s.get('sb') is None and pg.evaluate("[WIND_STARTS,CLOUD_STARTS]") == [[8, 11, 18], [25, 45, 75]] and not pg.errors,
                f"wind {s.get('wb')}, cloud {s.get('sb')}, errors {pg.errors}")
        pg.context.close()

    # ---- numbers that can be read, cards that fit, a wheel that can be heard ----
    def numbers_on_bands(self):
        """The numbers written on the default temperature bands keep the look Brad chose: white, or dark on the four light
        colors (Cold, Brisk, Warmer, Hot). White on Chilly and Refreshing measures 2.9 and 3.4 to 1, under the usual 4.5 line
        for text. That is known. Dark numbers were tried on 29 December 2026 and he chose white back, on the wheel, the tour,
        the 5-day bars and the band list. So this does not measure contrast on the defaults: it keeps them as chosen, so that
        a later audit cannot quietly change them. A color someone picks themselves is still measured."""
        days = forecast()
        days['temperature'] = series(lambda i: 2 if i < 60 else 15)      # 36 F for two and a half days (Chilly), then 59 F (Refreshing)
        pg = self.page(Net(grid=days))
        self.settle(pg, 2000)
        dark = {'Cold', 'Brisk', 'Warmer', 'Hot'}
        table = pg.evaluate("DEFAULT_TEMP_BANDS.map(b=>[b[1],inkOnColor(b[2])])")
        wrong = [f'{name} has {ink}' for name, ink in table if ink != ('#1a1a1a' if name in dark else '#fff')]
        picked = pg.evaluate("[inkOnColor('#ffee55'),inkOnColor('#123a7a')]")
        self.ok('the default temperature bands keep their chosen numbers (white, dark on the four light colors), and a picked color gets the easier one to read',
                len(table) == 10 and not wrong and picked == ['#1a1a1a', '#fff'] and not pg.errors,
                f'{len(table)} bands; not as chosen: {wrong}; on a picked yellow and a picked navy: {picked}; errors {pg.errors}')
        hex_of = "const hex=c=>'#'+c.match(/[\\d.]+/g).slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');"
        wheel = pg.evaluate("(()=>{" + hex_of + """const T=[...document.querySelectorAll('#wh .wheel text.tt')];
            return shownModel.n24.map((x,i)=>[tempBandOf(x.t)[1],T[i]?hex(getComputedStyle(T[i]).fill):''])})()""")
        pg.evaluate("location.hash='#5'")
        pg.wait_for_timeout(400)
        bars = pg.evaluate("(()=>{" + hex_of + """return [...document.querySelectorAll('#app .bar')].map(b=>{const s=getComputedStyle(b),c=hex(s.backgroundColor),
              low=b.querySelector('.lw b'),hill=deeperShade(c);
            return [(DEFAULT_TEMP_BANDS.find(x=>x[2]==c)||[0,c])[1],hex(s.color),+contrastRatio(hill,hex(getComputedStyle(low).color)).toFixed(2)]})})()""")
        seen = {name for name, ink in wheel} | {name for name, ink, low in bars}
        not_white = ([f'wheel, {name} has {ink}' for name, ink in wheel if ink != '#ffffff'][:2]
                     + [f'5-day bar, {name} has {ink}' for name, ink, low in bars if ink != '#ffffff'][:2])
        dim = [f'{name} low {low} to 1' for name, ink, low in bars if low < 4.5]
        self.ok('on Chilly and Refreshing days the wheel and the 5-day bars show white numbers, and the low on the hill of a bar is easy to read',
                len(wheel) == 24 and len(bars) >= 5 and {'Chilly', 'Refreshing'} <= seen and not not_white and not dim and not pg.errors,
                f'{len(wheel)} hours, {len(bars)} bars, bands shown {sorted(seen)}; not white: {not_white}; low too faint: {dim[:2]}; errors {pg.errors}')
        pg.context.close()

    def today_cards_on_narrow_phones(self):
        """Today's four cards with the longest words they can hold (Cloudy, WNW 25, 100%, -20 and 100 degrees), on phones
        from 320 wide: what is written in a column has to stop before the next column starts. This is here because at
        320 wide the rain box once covered the end of the sky word and the wind speed."""
        global NOW
        real, bad = NOW, []
        measure = r"""(()=>{const out=[],ink=el=>{let l=1e9,r=-1e9;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
            for(let n;n=w.nextNode();){if(!n.nodeValue.trim()||n.parentElement.closest('.vh'))continue;const g=document.createRange();g.selectNodeContents(n);
              for(const q of g.getClientRects()){l=Math.min(l,q.left);r=Math.max(r,q.right)}}
            for(const v of el.querySelectorAll('svg')){const q=v.getBoundingClientRect();l=Math.min(l,q.left);r=Math.max(r,q.right)}return[l,r]};
            const cards=[...document.querySelectorAll('#today .big4 .p')].filter(c=>c.querySelector('.m'));
            for(const card of cards){const cols=[...card.children].filter(e=>!e.classList.contains('shp')),box=card.getBoundingClientRect();
              cols.forEach((el,i)=>{const r=ink(el)[1],next=cols[i+1],limit=next?(next.tagName=='I'?next.getBoundingClientRect().left:ink(next)[0]):box.right-2;
                if(r>limit+0.5)out.push('"'+el.textContent.replace(/\s+/g,' ').trim().slice(0,22)+'" runs '+Math.round(r-limit)+'px into the next column')})}
            return{cards:cards.length,out,wide:document.documentElement.scrollWidth-innerWidth,words:cards.map(c=>c.querySelector('.m').textContent).join(' ')}})()"""
        try:
            NOW = real.replace(hour=13)                               # 7 AM in Minnesota: the morning has begun and all four parts of the day are still to come
            for name, celsius in (('20 below', -29), ('100 degrees', 38)):
                day = forecast()
                day.update(temperature=series(lambda i: celsius), skyCover=series(lambda i: 100), probabilityOfPrecipitation=series(lambda i: 100),
                           windSpeed=series(lambda i: 40, uom='wmoUnit:km_h-1'), windDirection=series(lambda i: 292.5))
                for w, h in ((320, 568), (330, 700), (344, 882), (360, 800), (390, 844)):
                    pg = self.page(Net(grid=day), fixed=NOW + dt.timedelta(minutes=20), touch=True)
                    pg.set_viewport_size({'width': w, 'height': h})
                    pg.reload()
                    self.settle(pg, 1500)
                    m = pg.evaluate(measure)
                    if m['cards'] != 4 or 'Cloudy' not in m['words'] or 'WNW 25' not in m['words'] or m['out'] or m['wide'] > 0 or pg.errors:
                        bad.append(f"{w} wide, {name}: {m['cards']} cards; {'; '.join(m['out'][:2]) or 'nothing runs over'}; page wider than the screen by {m['wide']}; "
                                   f"words {m['words'][:40]!r}; errors {pg.errors}")
                    pg.context.close()
        finally:
            NOW = real
        self.ok("today's four cards keep every word inside its column on phones from 320 wide, with the longest words", not bad, ' | '.join(bad[:3]))

    def wheel_by_keyboard(self):
        """The arrow keys step the wheel's hours. Someone who cannot see it has to hear each hour: the wheel's spoken
        name has to say the hour that is picked, the wheel has to keep the keyboard, and Escape has to go back to now.
        This is here because the name once stayed the same whatever hour was picked."""
        pg = self.page(Net())
        self.settle(pg, 2000)
        pg.focus('#wh .wheel')
        resting = pg.get_attribute('#wh .wheel', 'aria-label')
        said = []
        for step in range(3):
            pg.keyboard.press('ArrowRight')
            pg.wait_for_timeout(120)
            said.append(pg.evaluate("""(()=>{const w=document.querySelector('#wh .wheel'),x=shownModel.n24[state.sel];
                return {name:w.getAttribute('aria-label'),hour:shortDay(x.d)+', '+hourLabel(x.h),temp:degreesText(x.t,'')+' degrees',sel:state.sel,held:document.activeElement==w}})()"""))
        pg.keyboard.press('ArrowLeft')
        pg.wait_for_timeout(120)
        back = pg.evaluate("state.sel")
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(120)
        after = pg.evaluate("({name:document.querySelector('#wh .wheel').getAttribute('aria-label'),sel:state.sel,held:document.activeElement==document.querySelector('#wh .wheel')})")
        good = ([x['sel'] for x in said] == [0, 1, 2] and all(x['held'] and x['name'].startswith(x['hour'] + ': ' + x['temp']) and f"Hour {x['sel'] + 1} of 24" in x['name'] for x in said)
                and len({x['name'] for x in said}) == 3 and 'chance of rain or snow' in said[0]['name'] and 'wind' in said[0]['name']
                and back == 1 and after['sel'] is None and after['held'] and after['name'] == resting and 'arrow keys' in resting and not pg.errors)
        self.ok('each arrow key on the wheel gives it a spoken name for the picked hour, the wheel keeps the keyboard, and Escape goes back to now', good,
                f"said {[x['name'][:60] for x in said]}, wanted to start {[x['hour'] + ': ' + x['temp'] for x in said]}, picked {[x['sel'] for x in said]}, "
                f"kept the keyboard {[x['held'] for x in said]}, after Escape {after}, errors {pg.errors}")
        pg.context.close()

    def lake_ice(self):
        """The lake ice estimate, under Best times outside. Each made-up month is one that can be worked out by hand:
        every day adds 32 minus its average to a running total, 50 of the total go to freezing the lake over, and the
        inches are half the square root of the rest (four tenths once 6 inches of snow lie on the ice), rounded down.
        "Ice fishing offered" means some hour of the forecast suits ice fishing. It is asked of the forecast itself and not
        read off Best times outside, which names only a few activities and changes with the time of day. Each page also says
        whether the made-up week has an hour whose weather alone would suit, so a week with none cannot pass by accident."""
        months = {
            # name: (the weather, inches, rungs of the ladder reached, what the one line says, ice fishing offered)
            '31 days at 14 degrees: 558, less 50, root 22.5, half is 11': (lambda ago: 45 if ago > 30 else 14, 11, 4, 'about 11 inches, up to a small car', True),
            'the same under snow: four tenths of 22.5 is 9': (lambda ago: 45 if ago > 30 else (14, 1 if ago <= 20 else 0), 9, 3, 'about 9 inches, up to a side-by-side', True),
            '15 days at 20 degrees after a mild spell: 180, less 50, root 11.4, half is 5': (None, 5, 1, 'about 5 inches, on foot only', True),
            '10 days at 22 degrees: 100, less 50, root 7, half is 3': (lambda ago: 40 if ago > 9 else 22, 3, 0, 'stay off, about 3 inches', False),
            'a week at 29 degrees: 21, not the 50 it takes to freeze over': (lambda ago: 44 if ago > 6 else 29, 0, 0, 'stay off, no ice yet', False),
            'four days at 37 degrees this week, on 8 inches': (lambda ago: 45 if ago > 28 else 37 if 2 <= ago <= 5 else 18, 8, 0, 'stay off after the thaw', False),
        }
        read = r"""(()=>{const b=document.querySelector('[data-fold=lake]'),L=shownModel.lake;
            return{line:b?b.innerText.replace(/\s+/g,' ').replace(/^Lake ice /,''):null,inches:L?L.inches:null,
              fishing:shownModel.H.some(x=>hourFits(shownModel,ACTIVITIES.find(a=>a.k=='icefish'),x)),
              weather:shownModel.H.some(x=>hourFits(shownModel,{...ACTIVITIES.find(a=>a.k=='icefish'),ice:null},x))}})()"""
        opened = r"""(()=>{const f=document.querySelector('[data-fold=lake]').closest('.fs');
            return{ticked:f.querySelectorAll('.rg.ok').length,rungs:f.querySelectorAll('.rg').length,text:f.innerText.replace(/\s+/g,' '),bars:f.querySelectorAll('.lic rect').length}})()"""
        wrong, words = [], []
        for name, (weather, inches, rungs, line, fishing) in months.items():
            pg = self.page(Net(lake=weather), fixed=NOW + dt.timedelta(minutes=20), touch=True)
            self.settle(pg)
            got = pg.evaluate(read)
            if got['line'] is None:
                wrong.append(f'{name}: no Lake ice line under Best times outside')
            else:
                pg.click('[data-fold=lake]')
                pg.wait_for_timeout(200)
                box = pg.evaluate(opened)
                words.append(box['text'])
                if (got['line'], got['inches'], box['ticked'], box['rungs'], got['fishing']) != (line, inches, rungs, 4, fishing) or not got['weather'] or box['bars'] != 30 or pg.errors:
                    wrong.append(f'{name}: says "{got["line"]}", {got["inches"]} in, {box["ticked"]} of {box["rungs"]} rungs reached, ice fishing offered {got["fishing"]} (the week has an hour of weather for it: {got["weather"]}), '
                                 f'{box["bars"]} days drawn, errors {pg.errors[:1]}')
            pg.context.close()
        self.ok('lake ice: six made-up months give the inches worked out by hand, the right rungs of the ladder, and stay off when thin, open or thawed',
                not wrong, '; '.join(wrong[:3]))

        # a thaw in the forecast: the estimate still stands today, says the thaw is coming, and ice fishing stops on the day it starts
        pg = self.page(Net(lake=lambda ago: 45 if ago > 24 else 39 if ago < -1 else 16), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        pg.click('[data-fold=lake]')
        pg.wait_for_timeout(200)
        ahead = pg.evaluate("""(()=>{const L=shownModel.lake,a=ACTIVITIES.find(a=>a.k=='icefish'),days=a=>[...new Set(shownModel.H.filter(x=>hourFits(shownModel,a,x)).map(x=>x.d))].sort();
            return{state:L.state,thaw:L.thawAhead,offered:days(a),weather:days({...a,ice:null}),said:/A thaw is forecast/.test(document.querySelector('[data-fold=lake]').closest('.fs').innerText)}})()""")
        thaw_day = (NOW.astimezone(zoneinfo.ZoneInfo('America/Chicago')).date() + dt.timedelta(days=2)).isoformat()
        # the days whose weather suits ice fishing: offered before the thaw, never from the thaw on. The week must have such a day after the thaw, or nothing is tested
        self.ok('lake ice: with a thaw in the forecast it says so, and ice fishing is offered up to the day before the thaw and not after',
                ahead['state'] == 'reached' and ahead['thaw'] == thaw_day and ahead['said'] and ahead['offered'] == [d for d in ahead['weather'] if d < thaw_day]
                and any(d >= thaw_day for d in ahead['weather']) and not pg.errors,
                f'{ahead}, thaw day {thaw_day}, errors {pg.errors[:1]}')
        pg.context.close()

        # a month that never froze has nothing to say; the real answer recorded from Open-Meteo on Dec 30, 2026 says stay off
        pg = self.page(Net(lake=lambda ago: 45), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        mild = pg.evaluate("({fold:!!document.querySelector('[data-fold=lake]'),tab:document.querySelector('#app main').innerText.length})")
        mild_errors = list(pg.errors)
        pg.context.close()
        recorded = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'recorded', 'lake-days-2026-12-30.json')))
        at = recorded['daily']['time'].index('2026-12-30')
        today = NOW.astimezone(zoneinfo.ZoneInfo('America/Chicago')).date()
        recorded['daily']['time'] = [(today + dt.timedelta(days=i - at)).isoformat() for i in range(len(recorded['daily']['time']))]
        usual = Net()

        def played_back(route, _request=None):
            u = route.request.url
            return route.fulfill(json=recorded) if 'temperature_2m_mean' in u and 'past_days=' in u else usual(route)
        pg = self.page(played_back, fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        real = pg.evaluate(read)
        real_errors = list(pg.errors)
        pg.context.close()
        self.ok('lake ice: a month that never froze shows nothing, and the real answer recorded on Dec 30, 2026 reads as stay off, about 3 inches',
                not mild['fold'] and mild['tab'] > 200 and real['line'] == 'stay off, about 3 inches' and not real['fishing'] and not mild_errors and not real_errors,
                f'mild month shows the fold: {mild["fold"]}; recorded answer says "{real["line"]}", ice fishing offered {real["fishing"]}; errors {mild_errors[:1]} {real_errors[:1]}')

        # the days don't come: a note where the estimate would be, the rest of the tab still there, no ice fishing
        net = Net(lake='down')
        pg = self.page(net, fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        down = pg.evaluate(read)
        sizes = self.tabs(pg, ('24', 'my'), 200)
        self.ok('lake ice: when its days do not come it says "no estimate right now", offers no ice fishing, and the tabs still draw',
                down['line'] == 'no estimate right now' and not down['fishing'] and min(sizes.values()) > 200 and not pg.errors,
                f'says "{down["line"]}", ice fishing offered {down["fishing"]}, tabs {sizes}, errors {pg.errors[:1]}')
        pg.context.close()

        # the switch in Settings: off hides it and stays off; the days are still asked for while ice fishing is on, and not once that is off too
        net = Net()
        pg = self.page(net, fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        first = net.lake_asks()
        pg.reload()
        self.settle(pg)
        again = net.lake_asks() - first                       # opened again the same hour: the kept days are used
        flip = "t=>{const b=[...settingsDialog().querySelectorAll('button[data-sw]')].find(x=>x.querySelector('span').textContent==t);b.click();return b.dataset.sw}"
        on = "t=>[...settingsDialog().querySelectorAll('button[data-sw]')].find(x=>x.querySelector('span').textContent==t).getAttribute('aria-checked')"
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        was = pg.evaluate(on, 'Lake ice estimate')
        pg.evaluate(flip, 'Lake ice estimate')
        pg.wait_for_timeout(300)
        now = pg.evaluate(on, 'Lake ice estimate')
        pg.evaluate("settingsDialog().close()")
        pg.wait_for_timeout(300)
        hidden = pg.evaluate(read)
        pg.reload()
        self.settle(pg)
        kept = pg.evaluate(read)
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        for other in ('Ice fishing', 'Paddling', 'Boating', 'On the water', 'Dry ground'):     # everything else that goes by the past days
            pg.evaluate(flip, other)
            pg.wait_for_timeout(200)
        pg.evaluate("settingsDialog().close()")
        pg.evaluate("localStorage.setItem('%s',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('%s')),{lake:{}})))" % (KEY, KEY))
        before = net.lake_asks()
        pg.reload()
        self.settle(pg)
        unasked = net.lake_asks() - before
        gone = pg.evaluate("({fold:!!document.querySelector('[data-fold=lake]'),lake:shownModel.lake})")
        self.ok('lake ice: its switch in Settings hides it and stays off, ice fishing still gets its estimate, and with everything that uses the past days off they are not asked for',
                (first, again, was, now) == (1, 0, 'true', 'false') and hidden['line'] is None and kept['line'] is None and kept['weather'] and kept['fishing'] and kept['inches'] == 5
                and unasked == 0 and not gone['fold'] and gone['lake'] is None and not pg.errors,
                f'asked {first} time(s) at first and {again} more on opening again; switch {was}>{now}; line after switching off "{hidden["line"]}", after opening again '
                f'"{kept["line"]}" with ice fishing {kept["fishing"]} at {kept["inches"]} in; asked {unasked} time(s) with both off; errors {pg.errors[:1]}')
        pg.context.close()

        # the words: stay off or thick enough by estimate. "Safe" only ever in "never safe" and "never 100% safe"
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        pg.evaluate("activityEditorOpen='icefish';paintSheet();settingsDialog().querySelectorAll('details').forEach(d=>d.open=true)")
        pg.wait_for_timeout(200)
        words.append(pg.evaluate("settingsDialog().innerText.replace(/\\s+/g,' ')"))
        pg.evaluate("settingsDialog().close()")
        pg.click('#app .inf')
        pg.wait_for_timeout(300)
        words.append(pg.evaluate("document.querySelector('dialog[open]').innerText.replace(/\\s+/g,' ')"))
        pg.context.close()
        said = [w[max(0, m.start() - 30):m.end() + 12] for w in words for m in re.finditer(r'safe', re.sub(r'never (100% )?safe', 'never', w), re.I)]
        self.ok('lake ice: nothing it writes calls the ice safe, and every state says the ice is never 100% safe',
                not said and all('never 100% safe' in w for w in words[:len(months)]) and len(words) == len(months) + 2
                and 'Lake ice estimate' in words[-2] and 'never safe' in words[-2] and 'Lake ice by estimate' in words[-2] and 'never 100% safe' in words[-1],
                f'{said[:3]} ({len(words)} texts read; Settings holds its words: {"never safe" in words[-2]}; About holds its words: {"never 100% safe" in words[-1]})')

        # it fits: opened, on each screen shape, light and dark, nothing wider than its box and the red words readable
        fits = r"""(()=>{const f=document.querySelector('[data-fold=lake]').closest('.fs'),box=f.getBoundingClientRect(),out=[];
            for(const e of f.querySelectorAll('.rg > *, .jb span > *, .liw li, .cap, .lil'))if(e.scrollWidth>e.clientWidth+1)out.push('"'+e.textContent.slice(0,24)+'" is cut off');
            for(const e of f.querySelectorAll('.lic, .lad, .lic text')){const r=e.getBoundingClientRect();if(r.right>box.right+1||r.left<box.left-1)out.push(e.tagName+' runs outside the fold')}
            const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]},
              a=lum(getComputedStyle(f.querySelector('strong.bad')).color),b=lum(getComputedStyle(document.body).backgroundColor);
            return{out,wide:document.documentElement.scrollWidth-innerWidth,contrast:(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05),chart:f.querySelector('.lic').getBoundingClientRect().width}})()"""
        bad = []
        for w, h in ((390, 844), (844, 390), (1440, 900), (320, 568)):
            for look in ('light', 'dark'):
                pg = self.page(Net(lake=months['10 days at 22 degrees: 100, less 50, root 7, half is 3'][0]), saved={'places': [PLACE], 'at': 0, 'look': look},
                               fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
                pg.set_viewport_size({'width': w, 'height': h})
                pg.reload()
                self.settle(pg, 1800)
                pg.evaluate("document.querySelector('[data-fold=lake]').click()")
                pg.wait_for_timeout(250)
                m = pg.evaluate(fits)
                dark = pg.evaluate('IS_DARK')
                if m['out'] or m['wide'] > 0 or m['contrast'] < 4.5 or m['chart'] > 560 or dark != (look == 'dark') or pg.errors:
                    bad.append(f'{w}x{h} {look}: {m["out"][:2]}, page {m["wide"]}px too wide, red words {m["contrast"]:.1f} to 1, chart {m["chart"]:.0f}px wide, dark {dark}, errors {pg.errors[:1]}')
                pg.context.close()
        self.ok('lake ice: opened, it fits every screen shape in light and dark, the red words can be read and the chart of the month is never stretched', not bad, '; '.join(bad[:3]))

    def winter_activities(self):
        """Snowshoeing and snowmobiling go by snow on the ground like skiing, and are in the list with ice fishing. Each
        has a drawing of its own, limits that can be changed, and ice fishing's editor says what the estimate is now."""
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        table = pg.evaluate("""ACTIVITIES.filter(a=>['snowshoe','snowmobile','icefish'].includes(a.k)).map(a=>({k:a.k,n:a.n,icon:a.i.length>20,snow:a.snow,ice:a.ice,
            sameIcon:ACTIVITIES.filter(b=>b.i==a.i).length}))""")
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        listed = pg.evaluate("[...settingsDialog().querySelectorAll('button[data-sw] span')].map(x=>x.textContent)")
        editors = {}
        for k in ('snowshoe', 'snowmobile', 'icefish'):
            pg.evaluate(f"activityEditorOpen='{k}';paintSheet();settingsDialog().querySelectorAll('details').forEach(d=>d.open=true)")
            pg.wait_for_timeout(200)
            editors[k] = pg.evaluate("settingsDialog().innerText.replace(/\\s+/g,' ')")
        want = {'snowshoe': ('Snowshoeing', 6, None), 'snowmobile': ('Snowmobiling', 4, None), 'icefish': ('Ice fishing', None, 4)}
        got = {a['k']: (a['n'], a.get('snow'), a.get('ice')) for a in table}
        good = (got == want and all(a['icon'] and a['sameIcon'] == 1 for a in table) and all(n in listed for n, _, _ in want.values())
                and all('Snow on the ground, at least' in editors[k] for k in ('snowshoe', 'snowmobile'))
                and 'Lake ice by estimate, at least' in editors['icefish'] and 'Lake ice now: about 5 inches by estimate' in editors['icefish'] and not pg.errors)
        self.ok('snowshoeing, snowmobiling and ice fishing are activities with their own drawings and limits, and ice fishing shows the estimate it goes by', good,
                f'table {got}; in Settings {[n for n in listed if n in ("Snowshoeing", "Snowmobiling", "Ice fishing")]}; '
                f'ice fishing editor mentions the estimate: {"Lake ice now" in editors["icefish"]}; errors {pg.errors[:1]}')
        pg.context.close()

    def share_this_app(self):
        """Settings, Share this app: a QR code of the app's address, the address in words, and one button that sends or
        copies the link. The QR code is read back here the way a phone reads it, as it is drawn on the screen."""
        address = open(os.path.join(ROOT, 'README.md'), encoding='utf-8').read().split('\n')[1].strip()
        drawn = r"""(()=>{const d=document.querySelector('#set details[data-k=shareapp]');if(!d)return null;
            const shut=!d.open,head=d.querySelector('summary').innerText.replace(/\s+/g,' ');
            d.open=true;d.scrollIntoView({block:'start'});
            const q=d.querySelector('.qr'),box=q.viewBox.baseVal,across=box.width,grid=[...Array(across)].map(()=>Array(across).fill('0')),
              sheet=d.closest('.sheet').getBoundingClientRect(),at=q.getBoundingClientRect(),path=q.querySelector('path'),back=q.querySelector('rect');
            for(const m of path.getAttribute('d').matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g))for(let i=0;i<+m[3];i++)grid[+m[2]][+m[1]+i]='1';
            let edge=0;while(edge<across/2&&!grid.some((row,r)=>[row[edge],row[across-1-edge],grid[edge][r],grid[across-1-edge][r]].includes('1')))edge++;
            return{shut,head,edge,rows:grid.slice(edge,across-edge).map(r=>r.slice(edge,across-edge).join('')),
              ink:getComputedStyle(path).fill,paper:getComputedStyle(back).fill,plain:[q,path,back].every(e=>getComputedStyle(e).opacity=='1'&&getComputedStyle(e).filter=='none'),
              squarePx:at.width/across,inside:at.left>=sheet.left&&at.right<=sheet.right&&Math.abs(at.width-at.height)<1,
              words:d.innerText.replace(/\s+/g,' '),link:APP_LINK,shown:APP_LINK_SHOWN,button:d.querySelector('[data-do=sharelink]').textContent,
              wide:document.documentElement.scrollWidth-innerWidth}})()"""
        bad, read, seen = [], None, 0
        for w, h, look in ((390, 844, 'light'), (390, 844, 'dark'), (320, 568, 'dark'), (844, 390, 'light'), (1440, 900, 'dark')):
            pg = self.page(Net(), saved={'places': [PLACE], 'at': 0, 'look': look}, fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
            pg.set_viewport_size({'width': w, 'height': h})
            pg.reload()
            self.settle(pg, 1500)
            pg.click('[data-do=settings]')
            pg.wait_for_timeout(300)
            m = pg.evaluate(drawn)
            if not m:
                bad.append(f'{w}x{h} {look}: Settings has no Share this app section')
                pg.context.close()
                continue
            try:
                read = read_qr(m['rows'])
            except ValueError as e:
                read = f'unreadable: {e}'
            seen += 1
            if (read != address or m['link'] != address or m['shown'] not in m['words'] or 'https' in m['shown'] or not m['shut'] or m['head'] != 'Share this app QR code and link'
                    or m['edge'] < 4 or (m['ink'], m['paper']) != ('rgb(0, 0, 0)', 'rgb(255, 255, 255)') or not m['plain'] or m['squarePx'] < 4 or not m['inside']
                    or m['wide'] > 0 or pg.evaluate('IS_DARK') != (look == 'dark') or pg.errors):
                bad.append(f'{w}x{h} {look}: the QR code reads "{read}", the app says {m["link"]}, the README says {address}; starts shut {m["shut"]}; heading "{m["head"]}"; '
                           f'white margin {m["edge"]} squares; drawn {m["ink"]} on {m["paper"]}, untouched by any style {m["plain"]}; each square {m["squarePx"]:.1f}px; '
                           f'inside the sheet {m["inside"]}; page {m["wide"]}px too wide; errors {pg.errors[:1]}')
            pg.context.close()
        self.ok('share this app: Settings has it, shut at first, and its QR code reads as the app\'s address, black on white with a clear margin, on every screen shape in light and dark',
                not bad and seen == 5, '; '.join(bad[:2]))

        # the one button: the phone's share list gets the link; with no share list the link is copied; with neither it is written out
        tap = """async how=>{const sent=[],copied=[];
            if(how=='list')Object.defineProperty(navigator,'share',{value:async x=>{sent.push(x)},configurable:true});
            else Object.defineProperty(navigator,'share',{value:undefined,configurable:true});
            Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{if(how=='nothing')throw new Error('no');copied.push(t)}},configurable:true});
            paintSheet();const d=document.querySelector('#set details[data-k=shareapp]');d.open=true;
            const b=d.querySelector('[data-do=sharelink]'),label=b.textContent;b.click();await new Promise(r=>setTimeout(r,150));
            return{label,sent,copied,said:d.querySelector('.msg').textContent,qrStill:!!d.querySelector('.qr')}}"""
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        got = {how: pg.evaluate(tap, how) for how in ('list', 'copy', 'nothing')}
        good = (got['list']['label'] == 'Send the link' and [x.get('url') for x in got['list']['sent']] == [address] and not got['list']['copied']
                and got['copy']['label'] == 'Copy the link' and got['copy']['copied'] == [address] and 'copied' in got['copy']['said']
                and got['nothing']['said'] == address and all(g['qrStill'] for g in got.values()) and not pg.errors)
        self.ok('share this app: its button hands the link to the phone\'s share list, copies it where there is none, and writes it out when it can do neither', good,
                f'{ {how: (g["label"], [x.get("url") for x in g["sent"]], g["copied"], g["said"]) for how, g in got.items()} }, errors {pg.errors[:1]}')
        pg.context.close()

    def local_statuses(self):
        """On the water, Heat and Dry ground: the lines under Best times outside that show only when they apply. Every
        made-up day here can be worked out by hand from the tables in src/3-tables/statuses.js."""
        zone = zoneinfo.ZoneInfo('America/Chicago')
        real = globals()['NOW']
        to_c = lambda f: (f - 32) / 1.8
        kmh = lambda mph: mph * 1.609344

        def hour_there(i):                                            # the hour of the day in Minnesota, i hours from now
            return (NOW.astimezone(zone).hour + i) % 24

        def summer(wind, feels=lambda h: 76, thunder=()):
            """A warm week: `wind` gives (wind, gusts) in mph for an hour of the day, `feels` the weather service's feels-like."""
            g = forecast()
            g.update(temperature=series(lambda i: to_c(feels(hour_there(i)) - 1)), apparentTemperature=series(lambda i: to_c(feels(hour_there(i)))),
                     dewpoint=series(lambda i: to_c(55)), skyCover=series(lambda i: 20), probabilityOfPrecipitation=series(lambda i: 40 if hour_there(i) in thunder else 5),
                     windSpeed=series(lambda i: kmh(wind(hour_there(i))[0]), uom='wmoUnit:km_h-1'), windGust=series(lambda i: kmh(wind(hour_there(i))[1]), uom='wmoUnit:km_h-1'),
                     weather=series(lambda i: [{'coverage': 'chance', 'weather': 'thunderstorms'}] if hour_there(i) in thunder else []),
                     quantitativePrecipitation=series(lambda i: 0, step=6, uom='wmoUnit:mm'))
            g.pop('snowfallAmount')
            return g
        steps = lambda h: (6, 9) if h < 12 else (12, 18) if h < 16 else (18, 26)          # calm morning, breezy afternoon, windy evening
        mild = lambda ago: (74, 0, 0.3 if ago % 4 == 0 else 0, 0.18)                       # a summer with rain every fourth day: the ground stays moist
        read = r"""(()=>{const line=k=>{const b=document.querySelector('[data-fold='+k+']');return b?b.innerText.replace(/\s+/g,' ').replace(/^(On the water|Heat|Dry ground|Lake ice) /,''):null},
            M=shownModel,paddle=ACTIVITIES.find(a=>a.k=='paddle'),fits=a=>M.H.some(x=>hourFits(M,a,x));
            return{water:line('water'),hot:line('hot'),dry:line('dry'),lake:line('lake'),
              rungs:M.water?M.water.rungs.map(r=>[r.now,r.from,r.until]):null,temp:M.water?M.water.water:null,
              levels:M.hot?M.hot.levels.map(L=>L.spans.map(s=>[M.hot.hours[s[0]].h,(M.hot.hours[s[1]-1].h+1)%24])):null,top:M.hot?[M.hot.top,M.hot.peak.h]:null,
              full:M.dry?Math.round(M.dry.full*1000)/1000:null,paddling:fits(paddle),paddlingWeather:fits({...paddle,water:false})}})()"""

        def look(net, hour, saved=None):
            """Open the 24 hours tab as if it were `hour` o'clock in Minnesota. `net` makes the services once the clock is
            set, because a made-up forecast is written in hours from now."""
            globals()['NOW'] = real.astimezone(zone).replace(hour=hour).astimezone(dt.timezone.utc)
            pg = self.page(net(), saved=saved or {'places': [PLACE], 'at': 0}, fixed=NOW + dt.timedelta(minutes=20), touch=True)
            self.settle(pg)
            return pg
        try:
            # ---- on the water
            wrong = []
            days = {'calm morning, breezy afternoon, windy evening, at 9 AM': (lambda: summer(steps), mild, 9, 'paddling until noon', [[True, 9, 12], [True, 9, 16], [True, 9, None]], 74, True),
                    'the same day with thunder from 5 to 7 PM': (lambda: summer(steps, thunder=(17, 18)), mild, 9, 'paddling until noon', [[True, 9, 12], [True, 9, 16], [True, 9, 17]], 74, True),
                    'the same day at 1 PM': (lambda: summer(steps), mild, 13, 'small boats until 4p', [[False, None, None], [True, 13, 16], [True, 13, None]], 74, True),
                    'a steady 12 mph with gusts of 13, where the wind alone rules out paddling': (lambda: summer(lambda h: (12, 13)), mild, 9, 'small boats all day', [[False, None, None], [True, 9, None], [True, 9, None]], 74, False),
                    '8 mph with gusts of 17, where the gusts alone rule it out': (lambda: summer(lambda h: (8, 17)), mild, 9, 'small boats all day', [[False, None, None], [True, 9, None], [True, 9, None]], 74, False),
                    'a gale all day': (lambda: summer(lambda h: (25, 40)), mild, 9, 'too windy', [[False, None, None]] * 3, 74, False),
                    'the same calm day at 9 PM, when the day is over': (lambda: summer(steps), mild, 21, 'tomorrow, paddling until noon', [[True, 6, 12], [True, 6, 16], [True, 6, None]], 74, True),
                    'a warm week three weeks after the ice went out': (lambda: summer(steps), lambda ago: (30 if ago > 20 else 56, 0, 0, 0.1), 9, None, None, None, False),
                    'a warm week whose past days did not come': (lambda: summer(steps), 'down', 9, 'paddling until noon', [[True, 9, 12], [True, 9, 16], [True, 9, None]], None, True)}
            for name, (grid, past, hour, line, rungs, temp, paddling) in days.items():
                pg = look(lambda: Net(grid=grid(), lake=past), hour)
                got = pg.evaluate(read)
                # paddling's own weather limits must suit some hour, or "not offered" proves nothing. In the gale they can't
                if (got['water'], got['rungs'], got['temp'], got['paddling']) != (line, rungs, temp, paddling) or got['paddlingWeather'] != ('rule' not in name and 'gale' not in name) or pg.errors:
                    wrong.append(f'{name}: says "{got["water"]}", rungs {got["rungs"]}, water {got["temp"]}, paddling offered {got["paddling"]} '
                                 f'(an hour of weather for it: {got["paddlingWeather"]}), errors {pg.errors[:1]}')
                pg.context.close()
            pg = look(lambda: Net(), 9)                                       # the usual cold week: lake ice speaks, the water does not
            cold = pg.evaluate(read)
            pg.context.close()
            self.ok('on the water: nine made-up days give the windows worked out by hand, thunder ends them, it waits a month after ice-out, and it is quiet in the cold',
                    not wrong and cold['water'] is None and cold['lake'] is not None and not cold['paddling'], '; '.join(wrong[:2]) or f'cold week: {cold}')

            # ---- heat: feels like 91 at 5 AM, 103 or more from 10 AM to 9 PM, 112 at 2 PM
            hot = [96, 95, 94, 93, 92, 91, 92, 95, 99, 102, 105, 108, 110, 111, 112, 112, 112, 111, 109, 107, 104, 102, 100, 98]
            calm = lambda h: (5, 8)
            wrong = []
            for name, feels, hour, line, levels, top in (
                    ('a desert day at 8 AM', lambda h: hot[h], 8, 'dangerous 10a to 9p', [[], [[8, 10], [21, 8]], [[10, 21]], []], [112, 14]),
                    ('the same day at 3 PM', lambda h: hot[h], 15, 'dangerous until 9p', [[], [[21, 10]], [[15, 21], [10, 15]], []], [112, 15]),
                    ('93 in the afternoon', lambda h: 93 if 12 <= h < 18 else 84, 9, 'hot noon to 6p', [[[9, 12], [18, 9]], [[12, 18]], [], []], [93, 12]),
                    ('89 at most', lambda h: 89 if 12 <= h < 18 else 70, 9, None, None, None)):
                pg = look(lambda: Net(grid=summer(calm, feels), lake=mild), hour)
                got = pg.evaluate(read)
                if (got['hot'], got['levels'], got['top']) != (line, levels, top) or pg.errors:
                    wrong.append(f'{name}: says "{got["hot"]}", hours at each level {got["levels"]}, top {got["top"]}, errors {pg.errors[:1]}')
                pg.context.close()
            self.ok('heat: the hours at each of the weather service\'s levels come out as on the made-up days, and it says nothing under 90 degrees', not wrong, '; '.join(wrong[:2]))

            # ---- dry ground: 2 inches of rain fill the bucket, each later day at 0.2 inches of drying leaves nine tenths: 1.8 x 0.9^days, out of 2
            wrong = []
            for name, past, line, full in (
                    ('2 in of rain 10 days ago, none since: 1.8 x 0.9^10 = 0.63 in, 31% full', lambda ago: (75, 0, 2 if ago == 10 else 0, 0.2), 'dry, 10 days since a soaking', round(1.8 * 0.9 ** 10 / 2, 3)),
                    ('16 days ago: 1.8 x 0.9^16 = 0.33 in, 17% full', lambda ago: (75, 0, 2 if ago == 16 else 0, 0.2), 'hard, 16 days since a soaking', round(1.8 * 0.9 ** 16 / 2, 3)),
                    ('6 days ago: 48% full is only drying, so it says nothing', lambda ago: (75, 0, 2 if ago == 6 else 0, 0.2), None, round(1.8 * 0.9 ** 6 / 2, 3)),
                    ('1.2 in yesterday and today: full, less a day of drying, 90%', lambda ago: (70, 0, 1.2 if ago in (0, 1) else 0, 0.2), 'soaked after 2.4 in of rain', 0.9),
                    ('the same dry spell with a frost last week', lambda ago: (30 if ago == 5 else 75, 0, 2 if ago == 10 else 0, 0.2), None, None),
                    ('days that came without rain or evaporation', lambda ago: (75, 0, None, None), None, None)):
                pg = look(lambda: Net(grid=summer(calm), lake=past), 9)
                got = pg.evaluate(read)
                if (got['dry'], got['full']) != (line, full) or pg.errors:
                    wrong.append(f'{name}: says "{got["dry"]}", {got["full"]} full, expected "{line}", {full}; errors {pg.errors[:1]}')
                pg.context.close()
            self.ok('dry ground: the bucket is as full as worked out by hand, it speaks when dry, hard or soaked, and not in the cold or without rain figures', not wrong, '; '.join(wrong[:2]))

            # ---- each can be turned off where it shows, in two taps, and Settings says the same
            pg = look(lambda: Net(grid=summer(steps, lambda h: hot[h]), lake=lambda ago: (80, 0, 2 if ago == 10 else 0, 0.2)), 9)
            first = pg.evaluate(read)
            steps_taken = []
            tap = "sel=>{const e=document.querySelector(sel);if(e)e.click();return !!e}"      # a tap that says when there was nothing to tap
            for k, name in (('water', 'On the water'), ('hot', 'Heat'), ('dry', 'Dry ground')):
                pg.evaluate(tap, f'[data-fold={k}]')
                pg.wait_for_timeout(200)
                pg.evaluate(tap, f'.sto [data-do=statusoff][data-k={k}]')
                pg.wait_for_timeout(150)
                asked = pg.evaluate(f"(()=>{{const b=document.querySelector('[data-fold={k}]');return b&&state.warn.{k}?b.closest('.fs').querySelector('.sto').innerText:''}})()")
                pg.evaluate(tap, f'.sto [data-do=statuskeep][data-k={k}]')
                kept = pg.evaluate(f"!!document.querySelector('[data-fold={k}]')&&state.warn.{k}&&!!document.querySelector('.sto [data-do=statusoff][data-k={k}]')")
                pg.evaluate(tap, f'.sto [data-do=statusoff][data-k={k}]')
                pg.evaluate(tap, f'.sto [data-do=statusoff2][data-k={k}]')
                pg.wait_for_timeout(300)
                gone = pg.evaluate(f"!document.querySelector('[data-fold={k}]')&&state.warn.{k}===false&&JSON.parse(localStorage.getItem('{KEY}')).warn.{k}===false")
                steps_taken.append((name, f'Turn off {name}?' in asked and 'Settings' in asked, kept, gone))
            pg.click('[data-do=settings]')
            pg.wait_for_timeout(300)
            switches = pg.evaluate("Object.fromEntries([...settingsDialog().querySelectorAll('button[data-sw^=\"w:\"]')].map(b=>[b.querySelector('span').textContent,b.getAttribute('aria-checked')]))")
            pg.evaluate("[...settingsDialog().querySelectorAll('button[data-sw]')].find(b=>b.dataset.sw=='w:hot').click()")
            pg.wait_for_timeout(300)
            pg.evaluate("settingsDialog().close()")
            pg.wait_for_timeout(300)
            back = pg.evaluate(read)
            self.ok('a local status is turned off where it shows in two taps, the first saying where it comes back, and its switch in Settings turns it on again',
                    all(v is not None for v in (first['water'], first['hot'], first['dry'])) and all(a and b and c for _, a, b, c in steps_taken)
                    and [switches.get(n) for n in ('On the water', 'Heat', 'Dry ground', 'Lake ice estimate')] == ['false', 'false', 'false', 'true']
                    and back['hot'] is not None and back['water'] is None and not pg.errors,
                    f'at first {first["water"]} | {first["hot"]} | {first["dry"]}; asked, kept, gone: {steps_taken}; switches {switches}; heat back on: {back["hot"]}; errors {pg.errors[:1]}')
            pg.context.close()

            # ---- they fit: all three opened, on each screen shape, light and dark
            fits = r"""(()=>{const out=[];for(const b of document.querySelectorAll('[data-fold=water],[data-fold=hot],[data-fold=dry]')){const f=b.closest('.fs'),box=f.getBoundingClientRect();
                for(const e of f.querySelectorAll('.rg > *, .jb span > *, .liw li, .cap, .lil, .stsc span, h3 span'))if(e.scrollWidth>e.clientWidth+1)out.push('"'+e.textContent.slice(0,24)+'" is cut off');
                for(const e of f.querySelectorAll('.stc, .lad, .stsc, .stc text')){const r=e.getBoundingClientRect();if(r.right>box.right+1||r.left<box.left-1)out.push(b.dataset.fold+': '+e.tagName+' "'+e.textContent.slice(0,12)+'" runs outside')}
                const c=f.querySelector('.stc');if(c&&c.getBoundingClientRect().width>560)out.push(b.dataset.fold+': its chart is stretched')}
                return{out,folds:document.querySelectorAll('[data-fold=water] ~ .fb, .fs .stc').length,wide:document.documentElement.scrollWidth-innerWidth}})()"""
            bad = []
            for w, h in ((390, 844), (844, 390), (1440, 900), (320, 568)):
                for dark in ('light', 'dark'):
                    pg = look(lambda: Net(grid=summer(steps, lambda h: hot[h], thunder=(17, 18)), lake=lambda ago: (80, 0, 2 if ago == 10 else 0.8 if ago == -2 else 0, 0.2)), 9,
                              saved={'places': [PLACE], 'at': 0, 'look': dark})
                    pg.set_viewport_size({'width': w, 'height': h})
                    pg.reload()
                    self.settle(pg, 1800)
                    for k in ('water', 'hot', 'dry'):
                        pg.evaluate(f"document.querySelector('[data-fold={k}]').click()")
                        pg.wait_for_timeout(200)
                    m = pg.evaluate(fits)
                    if m['out'] or m['wide'] > 0 or m['folds'] != 3 or pg.errors:
                        bad.append(f'{w}x{h} {dark}: {m["out"][:2]}, page {m["wide"]}px too wide, {m["folds"]} charts drawn, errors {pg.errors[:1]}')
                    pg.context.close()
            self.ok('the local statuses, all three opened, fit every screen shape in light and dark', not bad, '; '.join(bad[:3]))
        finally:
            globals()['NOW'] = real

    def tides_and_surf(self):
        """Tides and surf: for a place near a NOAA tide station, the next high and low, the waves and the water, and the
        tide as a line on the 5 days tab. The made-up sea has a low of 0.5 ft and a high of 5 ft every six hours."""
        zone = zoneinfo.ZoneInfo('America/Chicago')

        def sea(next_low_in=3, **more):
            """Lows and highs six hours apart, the next low `next_low_in` hours from now. 4 ft waves, 63 degree water, station 2 miles off."""
            tides = [(next_low_in + 6 * k, 0.5 if k % 2 == 0 else 5.0, 'L' if k % 2 == 0 else 'H') for k in range(-8, 30)]
            return {'miles': 2, 'tides': tides, 'waves': 4, 'sea': 63, **more}

        def clock(hours):
            t = (NOW + dt.timedelta(hours=hours)).astimezone(zone)
            return f"{t.hour % 12 or 12}:{t.minute:02d}{'a' if t.hour < 12 else 'p'}"
        read = r"""(()=>{const b=document.querySelector('[data-fold=coast]'),C=shownModel.coast,s=ACTIVITIES.find(a=>a.k=='surfing'),
            any=a=>shownModel.H.some(x=>hourFits(shownModel,{...a,f:[-99,199],w:[0,99],g:99,p:100},x));
            return{line:b?b.innerText.replace(/\s+/g,' ').replace(/^Tides and surf /,''):null,red:b?!!b.querySelector('b.bad'):null,
              next:C?[C.next.hi,C.next.v]:null,size:C?C.size.name:null,station:C?[C.station.name,C.station.mi]:null,surfing:any(s)}})()"""

        def look(coast, alerts=None):
            net = Net(coast=coast, alerts=alerts)
            pg = self.page(net, fixed=NOW + dt.timedelta(minutes=20), touch=True)
            self.settle(pg)
            return pg, net
        high_surf = {'features': [{'id': 'b1', 'properties': {
            'id': 'b1', 'event': 'High Surf Warning', 'status': 'Actual', 'messageType': 'Alert', 'severity': 'Severe', 'sent': NOW.isoformat(),
            'effective': NOW.isoformat(), 'onset': NOW.isoformat(), 'expires': (NOW + dt.timedelta(hours=6)).isoformat(), 'ends': (NOW + dt.timedelta(hours=12)).isoformat(),
            'headline': 'High Surf Warning', 'description': 'Large breaking waves.', 'instruction': 'Stay off rocks and jetties.', 'senderName': 'NWS'}}]}
        wrong = []
        for name, coast, alerts, line, red, nxt, size, surfing in (
                ('a low in 3 hours, 4 ft waves', sea(), None, f'low {clock(3)} · waves 4 ft', False, [False, 0.5], 'moderate', True),
                ('a high in 2 hours', sea(8), None, f'high {clock(2)} · waves 4 ft', False, [True, 5], 'moderate', True),
                ('12 ft waves', sea(waves=12), None, f'low {clock(3)} · waves 12 ft', True, [False, 0.5], 'very big', False),
                ('1 ft waves: too small to surf', sea(waves=1), None, f'low {clock(3)} · waves 1 ft', False, [False, 0.5], 'small', False),
                ('4 ft waves under a High Surf Warning', sea(), high_surf, f'low {clock(3)} · waves 4 ft', True, [False, 0.5], 'moderate', False),
                ('the tide station exactly 10 miles off', sea(miles=10), None, f'low {clock(3)} · waves 4 ft', False, [False, 0.5], 'moderate', True),
                ('the tide station 12 miles off', sea(miles=12), None, None, None, None, None, False),
                ('waves, but NOAA does not answer', sea(tides_down=True), None, None, None, None, None, False),
                ('the marine forecast does not answer', 'down', None, None, None, None, None, False),
                ('a place far from the sea', None, None, None, None, None, None, False)):
            pg, net = look(coast, alerts)
            got = pg.evaluate(read)
            sizes = self.tabs(pg, ('24', '5'), 200)
            if (got['line'], got['red'], got['next'], got['size'], got['surfing']) != (line, red, nxt, size, surfing) or min(sizes.values()) < 200 or pg.errors:
                wrong.append(f'{name}: says "{got["line"]}", red {got["red"]}, next tide {got["next"]}, waves "{got["size"]}", surfing offered {got["surfing"]}, tabs {sizes}, errors {pg.errors[:1]}')
            if coast is None and (net.asks('tidesandcurrents') or net.asks('marine-api') != 1):
                wrong.append(f'a place far from the sea: the tide service was asked {net.asks("tidesandcurrents")} times, the marine forecast {net.asks("marine-api")}')
            pg.context.close()
        self.ok('tides and surf: the next tide, the waves in words and in red, and surfing come out as on ten made-up coasts, and a place far from the sea never asks NOAA',
                not wrong, '; '.join(wrong[:2]))

        # opened: the station, the facts and the curve. The list of stations is asked for once, then the station is kept
        pg, net = look(sea())
        pg.click('[data-fold=coast]')
        pg.wait_for_timeout(250)
        labels_of = r"""(()=>{const f=document.querySelector('[data-fold=coast]').closest('.fs'),box=f.querySelector('.stc').getBoundingClientRect(),
            labels=[...f.querySelectorAll('.stc .hl')].map(t=>{const r=t.getBoundingClientRect();return{say:t.textContent,l:r.left,r:r.right,t:r.top,b:r.bottom}}),
            now=f.querySelector('.stc .nw').getBoundingClientRect(),C=shownModel.coast,span=COAST.chartHours*36e5,on=C.tides.filter(t=>t.ms>=C.start&&t.ms<=C.start+span),
            view=f.querySelector('.stc').viewBox.baseVal,px=t=>box.left+((t.ms-C.start)/span*(view.x+view.width)-view.x)/view.width*box.width;
            return{text:f.innerText.replace(/\s+/g,' '),labels:labels.map(x=>x.say),outside:labels.filter(x=>x.l<box.left-1||x.r>box.right+1).map(x=>x.say),
              onNow:labels.filter(x=>x.l<now.right&&x.r>now.left).map(x=>x.say),
              // a tide that is past has its label before the now line, and one to come after it
              future:labels.filter((x,i)=>on[i]&&(on[i].ms<Date.now())!=((x.l+x.r)/2<now.left)).map(x=>x.say),
              // a label that stands nearer another high (or low) than its own would be read as that one's
              astray:labels.filter((x,i)=>{const own=on[i],c=(x.l+x.r)/2;return !own||on.some(o=>o!=own&&o.hi==own.hi&&Math.abs(px(o)-c)<Math.abs(px(own)-c))}).map(x=>x.say),
              touching:labels.filter((a,i)=>labels.some((b,k)=>k>i&&a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t)).map(x=>x.say),off:!!f.querySelector('.sto [data-do=statusoff][data-k=coast]')}})()"""
        opened = pg.evaluate(labels_of)
        first = (net.asks('stations.json'), net.asks('datagetter'))
        pg.reload()
        self.settle(pg)
        pg.evaluate(f"(()=>{{const s=JSON.parse(localStorage.getItem('{KEY}'));s.coast[Object.keys(s.coast)[0]].at=0;localStorage.setItem('{KEY}',JSON.stringify(s))}})()")
        pg.reload()                                                   # opened again with old tides: they are asked for again, the station list is not
        self.settle(pg)
        again = (net.asks('stations.json'), net.asks('datagetter'))
        want = ['Tide is falling', f'Low at {clock(3).replace("a", " AM").replace("p", " PM")}, 0.5 ft', 'Then rising to 5.0 ft', 'Waves 4 ft every 12 s, from WNW moderate',
                'Water 63° cool', 'Made-up Harbor, 2 miles away', 'Wind and storms shift them', 'Turn this off']
        missing = [w for w in want if w not in opened['text']]
        self.ok('tides and surf: opened, it names the station, the next tides, the waves and the water, its curve\'s labels stand clear, and the station list is asked for once',
                not missing and len(opened['labels']) >= 4 and not opened['outside'] and not opened['onNow'] and not opened['touching'] and not opened['astray'] and not opened['future'] and opened['off']
                and first == (1, 1) and again == (1, 2) and not pg.errors,
                f'missing {missing}; labels {opened["labels"]}, outside {opened["outside"]}, on the now line {opened["onNow"]}, touching {opened["touching"]}, nearer another tide {opened["astray"]}, on the wrong side of now {opened["future"]}; '
                f'asked (stations, tides) {first} then {again}; errors {pg.errors[:1]}')

        # early morning, with a high at midnight: its whole label has no room left of the "now" line. It becomes the
        # time alone and stays left of "now", with a little room made at the chart's left edge, and no other label
        # is pushed over a tide that is not its own. Found at 3 in the morning on 2027-01-01
        pg.context.close()
        real, small = NOW, []
        try:
            for local in (1, 2, 3, 4, 5, 6, 7, 8, 21):
                globals()['NOW'] = next(real.replace(hour=h) for h in range(24) if real.replace(hour=h).astimezone(zone).hour == local)
                pg, net = look(sea(6 - local) if local < 12 else sea(3))
                pg.click('[data-fold=coast]')
                pg.wait_for_timeout(250)
                got = pg.evaluate(labels_of)
                said, words = got['labels'], ['High', 'Low', 'High', 'Low', 'High', 'Low', 'High']
                if local > 12:
                    # 9 in the evening, with a low at midnight and the last of four lows at the right edge: the label of the low
                    # to come must stay right of "now" however little room the row has. Found at 9 in the evening on 2027-01-01
                    wrong_words = [x.split(' ')[-1] for x in said] != ['12:00a', '6:00a', '12:00p', '6:00p', '12:00a', '6:00a', '12:00p']
                else:
                    # a label is its word and its time, or the time alone: at most one of the highs and one of the lows, the one just past
                    wrong_words = ([x.split(' ')[-1] for x in said] != ['12:00a', '6:00a', '12:00p', '6:00p', '12:00a', '6:00a', '12:00p'] or any(' ' in x and x.split(' ')[0] != w for x, w in zip(said, words))
                                   or sum(' ' not in x for x in said[0::2]) > 1 or sum(' ' not in x for x in said[1::2]) > 1 or any(' ' not in x for x in said[3:]))
                if (wrong_words
                        or got['outside'] or got['onNow'] or got['touching'] or got['astray'] or got['future'] or pg.errors):
                    small.append(f'{local}:00: labels {got["labels"]}, outside {got["outside"]}, on the now line {got["onNow"]}, touching {got["touching"]}, nearer another tide {got["astray"]}, on the wrong side of now {got["future"]}, errors {pg.errors[:1]}')
                pg.context.close()
        finally:
            globals()['NOW'] = real
        self.ok('tides and surf: from 1 to 8 in the morning with a high at midnight, and at 9 in the evening with a low at midnight, the labels on the tide curve stand clear of the "now" line, of each other and of the edges, each nearest its own tide and on its own side of "now"',
                not small, '; '.join(small[:2]))

        # it fits: opened, on each screen shape, light and dark, with big waves and a warning
        fits = r"""(()=>{const out=[];for(const k of ['coast','tides']){const b=document.querySelector('[data-fold='+k+']');if(!b){out.push(k+' is missing');continue}const f=b.closest('.fs'),box=f.getBoundingClientRect();
            for(const e of f.querySelectorAll('.stf div > *, .jb span > *, .liw li, .cap, .lil, .tdw, h3 span'))if(e.scrollWidth>e.clientWidth+1)out.push('"'+e.textContent.slice(0,24)+'" is cut off');
            for(const e of f.querySelectorAll('.stc, .stf, .tcv svg, .tcv .tdt, .tcv .tdh, .tcv .sv, .stc text')){const r=e.getBoundingClientRect();if(r.right>box.right+1||r.left<box.left-1)out.push(k+': "'+e.textContent.slice(0,14)+'" runs outside')}
            // the day names under the tide line come from the axis every 96-hour chart shares. Like theirs they may stand a few pixels past the chart's edge, so they are held to the screen
            for(const e of f.querySelectorAll('.tcv text')){const r=e.getBoundingClientRect();if(r.right>innerWidth||r.left<0)out.push(k+': "'+e.textContent.slice(0,14)+'" runs off the screen')}
            const c=f.querySelector('.stc');if(c&&c.getBoundingClientRect().width>560)out.push('the tide curve is stretched');if(k=='tides'&&!f.querySelector('.tcv .tdl'))out.push('the tide line is missing')}
            return{out,wide:document.documentElement.scrollWidth-innerWidth}})()"""
        bad = []
        for w, h in ((390, 844), (844, 390), (1440, 900), (320, 568)):
            for dark in ('light', 'dark'):
                pg = self.page(Net(coast=sea(waves=12), alerts=high_surf), saved={'places': [PLACE], 'at': 0, 'look': dark}, fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
                pg.set_viewport_size({'width': w, 'height': h})
                pg.reload()
                self.settle(pg, 1800)
                pg.evaluate("location.hash='#my'")
                pg.wait_for_timeout(600)
                pg.evaluate("(()=>{const b=document.querySelector('[data-fold=coast]');if(b)b.click()})()")
                pg.wait_for_timeout(250)
                m = pg.evaluate(fits)
                if m['out'] or m['wide'] > 0 or pg.errors:
                    bad.append(f'{w}x{h} {dark}: {m["out"][:2]}, page {m["wide"]}px too wide, errors {pg.errors[:1]}')
                pg.context.close()
        self.ok('tides and surf and the tide line of the 5 days tab fit every screen shape in light and dark, on My page', not bad, '; '.join(bad[:3]))

    def tide_line(self):
        """The tide on the 5 days tab: one line over the same 96 hours as the charts under it, the nights shaded, and the time
        and height written on the tides in daylight. The made-up sea has a low of 0.5 ft and a high of 5 ft every six hours."""
        zone = zoneinfo.ZoneInfo('America/Chicago')

        def sea(next_low_in=3, **more):
            tides = [(next_low_in + 6 * k, 0.5 if k % 2 == 0 else 5.0, 'L' if k % 2 == 0 else 'H') for k in range(-8, 30)]
            return {'miles': 2, 'tides': tides, 'waves': 4, 'sea': 63, **more}

        def look(coast, alerts=None):
            net = Net(coast=coast, alerts=alerts)
            pg = self.page(net, fixed=NOW + dt.timedelta(minutes=20), touch=True)
            self.settle(pg)
            return pg, net

        # the 5 days tab: the tide as one line over the same 96 hours as the charts under it. The lows of this made-up
        # sea fall at noon and at midnight, which are day and night in Minnesota all year, so the noon lows must carry
        # their time and the midnight lows must not
        to_noon = next(h for h in range(24) if (NOW + dt.timedelta(hours=h)).astimezone(zone).hour == 12)
        noon_sea = sea(to_noon, waves=lambda i: 2 if i < 30 else 6)
        pg, net = look(noon_sea)
        pg.evaluate("location.hash='#5'")
        pg.wait_for_timeout(500)
        pg.evaluate("(()=>{const b=document.querySelector('[data-fold=tides]');if(b&&b.getAttribute('aria-expanded')=='false')b.click()})()")
        pg.wait_for_timeout(250)
        curve = r"""(()=>{const b=document.querySelector('[data-fold=tides]');if(!b)return null;const f=b.closest('.fs'),C=shownModel.coast,H=shownModel.H.slice(0,HOURS_AHEAD),
            t0=H[0].ms,t1=t0+(H.length-1)*36e5,shown=C.tides.filter(t=>t.ms>=t0&&t.ms<=t1),box=e=>{const r=e.getBoundingClientRect();return{say:e.textContent,l:r.left,r:r.right,t:r.top,b:r.bottom}},
            svg=f.querySelector('.tcv svg');if(!svg)return{none:1,text:f.innerText};
            const plot=box(svg.querySelector('.tdb')),frame={l:plot.l,r:plot.r,t:box(svg).t,b:box(svg).b},times=[...svg.querySelectorAll('.tdt')].map(box),heights=[...svg.querySelectorAll('.tdh')].map(box),words=times.concat(heights),
            // a time and the height under it are one piece of writing: its box holds both
            pairs=times.map((a,i)=>{const b=heights[i]||a;return{say:a.say,l:Math.min(a.l,b.l),r:Math.max(a.r,b.r),t:Math.min(a.t,b.t),b:Math.max(a.b,b.b)}}),
            lines=k=>[...svg.querySelectorAll('.gl.'+k)].map(e=>box(e).l),nights=[...svg.querySelectorAll('.tng')].map(box),dark=x=>nights.some(n=>x>n.l&&x<n.r),
            under=document.querySelector('#ahead .cv svg');
            return{times:times.map(x=>x.say),heights:heights.map(x=>x.say),dots:svg.querySelectorAll('.tdo').length,tides:shown.length,
              up:shown.filter(t=>t.up).map(t=>tideClock(t,1)),daylight:shown.some(t=>t.up),
              touching:pairs.filter((a,i)=>pairs.some((b,k)=>k>i&&a.l<b.r-0.5&&a.r>b.l+0.5&&a.t<b.b-0.5&&a.b>b.t+0.5)).map(x=>x.say),
              outside:words.filter(x=>x.l<frame.l-1||x.r>frame.r+1||x.t<frame.t-1||x.b>frame.b+1).map(x=>x.say),
              days:lines('dl'),below:under?[...under.querySelectorAll('.gl.dl')].map(e=>box(e).l):null,
              dotsOff:lines('dl').concat(lines('nl')).filter(x=>![...svg.querySelectorAll('.tdo')].some(d=>{const r=d.getBoundingClientRect();return Math.abs((r.left+r.right)/2-x-0.5)<1.2})).length,
              // the first whole night's ends, in hours after the app's other sunset and sunrise sum (the one the wheel uses)
              sun:(()=>{const S=shownModel.src,z=inTimeZone(S.tz),n=C.nights.find(n=>n[0]>t0);if(!n||n[1]>=t1)return null;const a=z(n[0]),b=z(n[1]),
                lz=z(Date.parse(a.d+'T12:00Z')),off=lz.h+lz.m/60-12;return[a.h+a.m/60-sunTimes(a.d,S.lat,S.lon,off)[1],b.h+b.m/60-sunTimes(b.d,S.lat,S.lon,off)[0]]})(),
              lit:lines('dl').filter(x=>!dark(x)).length,shaded:lines('nl').filter(x=>dark(x)).length,nights:nights.length,scale:[...svg.querySelectorAll('.sv')].map(e=>e.textContent),
              label:svg.getAttribute('aria-label'),text:f.innerText.replace(/\s+/g,' '),waves:(f.querySelector('.tdw')||{}).textContent||'',wide:document.documentElement.scrollWidth-innerWidth}})()"""
        got = pg.evaluate(curve)
        in_range = [h for h, _, _ in noon_sea['tides'] if 0 <= h <= 95]
        noons = len([h for h in in_range if (h - to_noon) % 24 == 0])
        good = (got is not None and not got.get('none') and got['dots'] == got['tides'] == len(in_range) and got['times'] == got['up']
                and got['times'].count('12:00p') == noons == 4 and '12:00a' not in got['times'] and len(got['heights']) == len(got['times'])
                and set(got['heights']) <= {'0.5', '5.0'} and not got['touching'] and not got['outside']
                and len(got['days']) >= 3 and got['below'] is not None and len(got['below']) == len(got['days'])
                and all(abs(a - b) <= 0.5 for a, b in zip(got['days'], got['below']))
                and got['lit'] == 0 and got['shaded'] == 0 and got['nights'] >= 4 and '0' in got['scale'] and '4' in got['scale']
                and got['dotsOff'] == 0 and got['sun'] is not None and all(abs(v) < 0.2 for v in got['sun'])
                and 'Times are shown for the tides in daylight' in got['text'] and 'from 0.5 to 5 feet' in got['label'] and 'low 12:00p 0.5 feet' in got['label']
                and re.fullmatch(r'Waves up to 2 ft \w{3}, (\d ft \w{3}, ){3}6 ft \w{3}\.', got['waves']) and got['wide'] <= 0 and not pg.errors)
        self.ok('tides and surf: the 5 days tab draws the tide as one line on the same day lines as the charts under it, shades the nights, '
                'from sunset to sunrise, puts each tide\'s dot at its hour, and writes the time and height on the tides in daylight and on no others',
                bool(good), f'{got and {k: v for k, v in got.items() if k != "text"}}; tides in the chart {len(in_range)}, noons {noons}; errors {pg.errors[:1]}')
        pg.click('[data-do=settings]')
        pg.wait_for_timeout(300)
        pg.evaluate("[...settingsDialog().querySelectorAll('button[data-sw]')].find(b=>b.dataset.sw=='w:coast').click()")
        pg.wait_for_timeout(300)
        pg.evaluate("settingsDialog().close()")
        pg.wait_for_timeout(300)
        hidden5 = pg.evaluate("!document.querySelector('[data-fold=tides]')")
        pg.evaluate("location.hash='#24'")
        pg.wait_for_timeout(500)
        hidden24 = pg.evaluate("!document.querySelector('[data-fold=coast]')")             # surfing still goes by the tides, so they are still worked out
        self.ok('tides and surf: its switch in Settings hides it on the 24 hours tab and on the 5 days tab', hidden5 and hidden24 and not pg.errors,
                f'hidden on 5 days {hidden5}, on 24 hours {hidden24}; errors {pg.errors[:1]}')
        pg.context.close()

        # the most writing the line ever carries. Tides shaped like a real Pacific coast (two unequal highs and lows a
        # day), far enough north and south that one of the two places has no night or no day for half the year, and
        # both have every length of day between. Whatever the date, no two pieces of writing touch
        pacific = sorted([(-17, 3.0, 'H'), (-12, 2.2, 'L'), (-5.6, 5.25, 'H'), (1.9, 0.58, 'L'), (8.1, 2.94, 'H'), (12.3, 2.2, 'L'), (19.2, 5.43, 'H'), (26.8, 0.3, 'L'),
                          (33.3, 2.8, 'H'), (37.0, 2.3, 'L'), (44.0, 5.5, 'H'), (51.5, 0.2, 'L'), (58.2, 2.9, 'H'), (62, 2.4, 'L'), (69, 5.4, 'H'), (76, 0.3, 'L'),
                          (83, 3.0, 'H'), (87, 2.5, 'L'), (94, 5.2, 'H'), (101, 0.5, 'L'), (108, 3.1, 'H'), (112, 2.6, 'L'), (118, 5.0, 'H'), (125, 0.8, 'L'), (132, 3.2, 'H')])
        crowded, most = [], 0
        for lat in (70, -70, 45.07):
            # the same tides, five hours later in the day, and with a low in the chart's first half hour: its writing is
            # held in at the left edge, so the next low's has to move over
            for shift in (0, 5, -1.5):
                tides = [(h + shift, ft, kind) for h, ft, kind in pacific]
                place = dict(PLACE, lat=lat)
                pg = self.page(Net(coast={'miles': 2, 'tides': tides, 'waves': 4, 'sea': 60, 'lat': lat}), saved={'places': [place], 'at': 0},
                               fixed=NOW + dt.timedelta(minutes=20), touch=True)
                self.settle(pg)
                pg.evaluate("location.hash='#5'")
                pg.wait_for_timeout(500)
                pg.evaluate("(()=>{const b=document.querySelector('[data-fold=tides]');if(b&&b.getAttribute('aria-expanded')=='false')b.click()})()")
                pg.wait_for_timeout(250)
                got = pg.evaluate(curve)
                want = got and not got.get('none') and (got['up'] if got['daylight'] else None)
                if (not got or got.get('none') or got['dots'] != got['tides'] or got['tides'] < 14 or got['touching'] or got['outside']
                        or (got['daylight'] and got['times'] != want) or (not got['daylight'] and len(got['times']) != got['tides'])
                        or ('The sun does not rise' in got['text']) == got['daylight'] or pg.errors):
                    crowded.append(f'latitude {lat}, {shift} hours later: {got and {k: v for k, v in got.items() if k not in ("text", "label", "days", "below", "sun", "dotsOff")}}, errors {pg.errors[:1]}')
                most = max(most, len(got['times']) if got and not got.get('none') else 0)
                pg.context.close()
        self.ok('tides and surf: on a coast with two unequal tides a day, far north, far south and in Minnesota, the writing on the tide line never touches '
                'and never leaves the chart, and where the sun does not rise every tide has its time', not crowded and most >= 4, f'most times written {most}; ' + '; '.join(crowded[:2]))

    def app_icon(self):
        """The icon: the page and its manifest point at picture files that are there and are the size they say, and the
        one Android may crop to a circle keeps its wheel inside the part Android promises to show."""
        top = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
        manifest = json.load(open(os.path.join(ROOT, 'manifest.webmanifest'), encoding='utf-8'))
        linked = re.findall(r'<link rel="(icon|apple-touch-icon)"[^>]*?(?:sizes="(\d+)x\d+")?[^>]*?href="([^"]+)"', html)
        wanted = {(src, int(size)) for _, size, src in linked if size} | {(i['src'], int(i['sizes'].split('x')[0])) for i in manifest['icons']}
        maskable = [i['src'] for i in manifest['icons'] if i.get('purpose') == 'maskable']
        plain = [i['src'] for i in manifest['icons'] if i.get('purpose') != 'maskable']
        missing = sorted(src for src, _ in wanted | {(src, 0) for _, _, src in linked} if not os.path.exists(os.path.join(top, src)))
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20))
        self.settle(pg)
        data = lambda name: 'data:image/png;base64,' + base64.b64encode(open(os.path.join(top, name), 'rb').read()).decode()
        # how many of 720 points on a circle just past Android's promise (0.42 of the width out) are not plain sky: the sky is
        # the same colour all along a row, so each point is compared with the left edge of its own row
        probe = """async src=>{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
            const x=c.getContext('2d');x.drawImage(im,0,0);const w=c.width,px=(a,b)=>x.getImageData(Math.round(a),Math.round(b),1,1).data;let off=0;
            for(let i=0;i<720;i++){const t=i*Math.PI/360,a=px(w/2+0.42*w*Math.cos(t),w/2+0.42*w*Math.sin(t)),b=px(2,w/2+0.42*w*Math.sin(t));
              if(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]))>12)off++}
            return{w,h:c.height,off}}"""
        seen = {} if missing else {name: pg.evaluate(probe, data(name)) for name in sorted({src for src, _ in wanted})}
        sizes_wrong = [f'{src} is {seen[src]["w"]}x{seen[src]["h"]}, not {size}' for src, size in sorted(wanted) if not missing and (seen[src]['w'], seen[src]['h']) != (size, size)]
        worker = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read()
        kept = re.findall(r"'([\w.-]+\.png)'", worker)
        good = (not missing and not sizes_wrong and len(maskable) == 1 and maskable[0] not in plain and {s for _, _, s in linked} >= {'icon-32.png', 'icon-192.png'}
                and any(rel == 'apple-touch-icon' for rel, _, _ in linked) and seen[maskable[0]]['off'] == 0 and seen['icon-512.png']['off'] > 0
                and all(os.path.exists(os.path.join(top, k)) for k in kept))
        self.ok('the icon: every picture the page, the manifest and the offline helper name is there at its size, and the Android one keeps its wheel inside the circle',
                good, f'missing {missing}; {sizes_wrong}; maskable {maskable}; linked {sorted({s for _, _, s in linked})}; '
                      f'points off the sky on the circle: {({k: v["off"] for k, v in seen.items()})}; kept offline {kept}')
        pg.context.close()

    def my_page_follows_the_tabs(self):
        """My page starts in the order of the tabs: 24 hours, 5 days, 7 days, radar, sky. Someone whose saved order is
        still the old starting order, with the radar before the 7 days, is moved to the new one. An order someone made is kept."""
        order = "(()=>({ord:state.ord,tabs:state.ord.map(k=>PARTS.find(p=>p[0]==k)[2])}))()"
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        new = pg.evaluate(order)
        keys = pg.evaluate("ALL_PART_KEYS")
        pg.context.close()
        before = [k for k in keys if k not in ('water', 'hot', 'dry', 'radar')]
        before.insert(before.index('seven'), 'radar')                                       # how it started until now
        pg = self.page(Net(), saved={'places': [PLACE], 'at': 0, 'fk': 5, 'ord': before}, fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        moved = pg.evaluate(order)
        pg.context.close()
        own = ['radar'] + [k for k in before if k != 'radar']                                 # someone put the radar first
        pg = self.page(Net(), saved={'places': [PLACE], 'at': 0, 'fk': 5, 'ord': own}, fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        kept = pg.evaluate(order)
        pg.context.close()
        self.ok('My page starts in the order of the tabs, an old starting order is moved to it, and an order someone made is kept',
                new['tabs'] == sorted(new['tabs']) and moved['ord'] == new['ord'] and kept['ord'][0] == 'radar'
                and [k for k in kept['ord'] if k not in ('water', 'hot', 'dry')] == own,
                f'new: tabs {new["tabs"]}; moved: {moved["ord"][:22]}; kept starts {kept["ord"][:3]}')

    def moon_on_the_wheel(self):
        """The wheel's outer edge: a sun at the end of the hand, a line over the hours the Moon is up, and the Moon's picture
        where it stands highest. The wheel is drawn for sixty moments spread over a month, so every shape of Moon and every
        place of the hand is tried, and each drawing is held against the Moon's height worked out afresh."""
        pg = self.page(Net(), fixed=NOW + dt.timedelta(minutes=20), touch=True)
        self.settle(pg)
        month = pg.evaluate(r"""(()=>{const at=shownModel.src,z=inTimeZone(at.tz),host=document.createElement('div'),bad=[],seen={lines:0,pictures:0,none:0,whole:0,meet:0,shapes:new Set()};
            host.style.cssText='position:absolute;left:0;top:0;width:390px;visibility:hidden';document.body.append(host);
            const high=t=>moonAltAz(t,at).alt+0.83,deg=(x,y)=>((Math.atan2(x-200,200-y)*180/Math.PI)%360+360)%360,
              box=e=>{const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom}},meets=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
            for(let k=0;k<60;k++){const t=nowMs()+k*11.7*36e5,q=z(t),nh=q.h+q.m/60,na=(nh-12)*15,say=m=>bad.push('moment '+k+' ('+q.d+' '+clockText(nh)+'): '+m);
              host.innerHTML=drawWheel({...shownModel,nh,moonUp:moonUpOf(t,at)},null);
              const svg=host.firstElementChild,frame=box(svg),sun=svg.querySelector('.hsun'),pic=svg.querySelector('.mpic'),hand=svg.querySelector('.hand').getAttribute('d').match(/M([-\d.]+) ([-\d.]+)/);
              // the lines, as stretches of the clock read back off the drawing
              const arcs=[...svg.querySelectorAll('.mup')].map(e=>{if(e.tagName=='circle')return{from:0,sweep:360};
                const m=e.getAttribute('d').match(/M([-\d.]+) ([-\d.]+)A[-\d.]+ [-\d.]+ 0 ([01]) ([01]) ([-\d.]+) ([-\d.]+)/);if(!m||m[4]!='1'){say('a line is not an arc that runs clockwise');return{from:0,sweep:-1}}
                const a=deg(+m[1],+m[2]),b=deg(+m[5],+m[6]),sweep=((b-a)%360+360)%360;
                if((sweep>180)!=(m[3]=='1'))say('a line goes the long way round when it should go the short, or the other way about');return{from:a,sweep}}),
                on=a=>arcs.some(x=>((a-x.from)%360+360)%360<=x.sweep);
              // every quarter of an hour of the next 24: the Moon is up, by its height worked out here, exactly where a line runs
              let wrong=0;for(let j=1;j<96;j++){const h=high(t+j*9e5);if(Math.abs(h)<1.5)continue;const A=((na+j*3.75)%360+360)%360;if(Math.abs(A-180)<2.5)continue;if((h>0)!=on(A))wrong++}
              // the sun's line turns in at midnight: the Moon's line stops short of it on both sides, and each icon stands on its own line, the Moon's inside the sun's
              if(on(180)||on(179.2)||on(180.8))say('the Moon\'s line crosses the bend at midnight');
              const rad=(x,y)=>Math.hypot(x-200,y-200),sunR=+svg.querySelector('.until').getAttribute('d').match(/A([\d.]+)/)[1],moonR=arcs.length?+svg.querySelector('.mup').getAttribute('d').match(/A([\d.]+)/)[1]:0;
              if(Math.abs(rad(+hand[1],+hand[2])-sunR)>0.2)say('the sun is not centered on its line');
              if(pic){const m=pic.querySelector('.mrim'),r=rad(+m.getAttribute('cx'),+m.getAttribute('cy'));if(Math.abs(r-moonR)>0.2)say('the Moon is not centered on its line');if(r+ +m.getAttribute('r')>sunR)say('the Moon reaches over the sun\'s line')}
              if(wrong)say(wrong+' quarter hours where the line and the Moon disagree');
              if(arcs.length)seen.lines++;else seen.none++;if(arcs.some(x=>x.sweep==360))seen.whole++;
              if(!!pic!=!!arcs.length)say('the picture is there without a line, or a line without the picture');
              if(!sun||sun.querySelector('path').getAttribute('d').split('M').length-1!=8||!sun.querySelector('circle'))say('the end of the hand is not a sun with eight rays');
              else{const m=sun.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/);if(Math.hypot(m[1]-hand[1],m[2]-hand[2])>0.2)say('the sun is not at the end of the hand');
                const s=box(sun);if(s.l<frame.l-0.5||s.r>frame.r+0.5||s.t<frame.t-0.5||s.b>frame.b+0.5)say('the sun is cut off at the edge of the wheel');
                for(const e of svg.querySelectorAll('.cor,.cob'))if(meets(s,box(e)))say('the sun lies on "'+e.textContent+'"')}
              if(pic){seen.pictures++;const rim=pic.querySelector('.mrim'),x=+rim.getAttribute('cx'),y=+rim.getAttribute('cy'),a=deg(x,y),b=box(rim),face=pic.querySelector('.mface'),fb=face&&box(face);
                seen.shapes.add(Math.round(moonPhase(t).age/45)%8);
                if(!on(a)&&Math.abs(a-180)>2.5)say('the Moon\'s picture is not on its line');
                // where it stands highest: at the top of its climb, so a little earlier and a little later it is lower. Or, on a day with no top, at an end of the 24 hours
                const up=moonUpOf(t,at),T=t+up.top*36e5;if(Math.abs(((a-na)%360+360)%360-up.top*15)>0.6&&Math.abs(((a-na)%360+360)%360-up.top*15)<359.4)say('the picture is not where the model says the Moon stands highest');
                if(up.top>0.3&&up.top<23.7&&(high(T)<high(T-18e5)-0.02||high(T)<high(T+18e5)-0.02))say('the picture is not at the top of the Moon\'s climb');
                if(b.l<frame.l-0.5||b.r>frame.r+0.5||b.t<frame.t-0.5||b.b>frame.b+0.5)say('the Moon is cut off at the edge of the wheel');
                for(const e of svg.querySelectorAll('.cor,.cob'))if(meets(b,box(e)))say('the Moon lies on "'+e.textContent+'"');
                if(!face||fb.r-fb.l<10||!getComputedStyle(face).backgroundImage.includes('data:image/webp')||!pic.querySelector('.mlt')||!pic.querySelector('.mnt path'))say('the picture is not the Moon\'s real face over its plain shape');
                if(sun&&!(pic.compareDocumentPosition(sun)&Node.DOCUMENT_POSITION_FOLLOWING))say('the sun is drawn under the Moon');
                if(sun&&meets(b,box(sun)))seen.meet++}
            }
            host.remove();return{bad:bad.slice(0,4),count:bad.length,seen:{...seen,shapes:seen.shapes.size}}})()""")
        live = pg.evaluate(r"""(()=>{const w=document.querySelector('svg.wheel'),M=shownModel.moonUp;return{sun:w.querySelectorAll('.hsun').length,dot:w.querySelectorAll('.handb').length,
            lines:w.querySelectorAll('.mup').length,spans:M?M.spans.length:null,
            // how thick the Moon's line and the line from the sun to midnight are drawn. The Moon's line is put there if it is down all day, so that it can be measured
            thick:(()=>{let m=w.querySelector('.mup');const own=!!m;if(!own){m=document.createElementNS('http://www.w3.org/2000/svg','path');m.setAttribute('class','mup');w.append(m)}
              const t=[parseFloat(getComputedStyle(m).strokeWidth),parseFloat(getComputedStyle(w.querySelector('.until')).strokeWidth)];if(!own)m.remove();return t})(),said:w.getAttribute('aria-label'),lit:M?Math.round(moonPhase(nowMs()).lit*100):null,key:wheelKey(shownModel)}})()""")
        good = (month['count'] == 0 and month['seen']['lines'] >= 40 and month['seen']['pictures'] == month['seen']['lines'] and month['seen']['shapes'] >= 7 and month['seen']['meet'] >= 1
                and live['sun'] == 1 and live['dot'] == 0 and live['spans'] is not None and live['spans'] <= live['lines'] <= live['spans'] + 1
                and 0.8 <= live['thick'][0] <= live['thick'][1] - 0.5          # the Moon's line is clearly the thinner of the two, and still there
                and f'The Moon is {live["lit"]}% lit and ' in live['said'] and 'the hours the Moon is up' in live['key'] and not pg.errors)
        self.ok('the wheel: the end of the hand is a sun, a thin line runs over exactly the hours the Moon is up, thinner than the sun\'s line beside it, and the Moon\'s real face stands where it is highest, under the sun when they meet, '
                'through a month of Moons', bool(good), f'{month}; on the page {({k: v for k, v in live.items() if k not in ("key",)})}; errors {pg.errors[:1]}')
        # on each screen shape, as the page really draws it now: nothing at the wheel's edge is cut off
        cut = []
        for w, h in ((390, 844), (844, 390), (1440, 900)):
            pg.set_viewport_size({'width': w, 'height': h})
            pg.wait_for_timeout(700)
            got = pg.evaluate(r"""(()=>{const w=document.querySelector('svg.wheel');if(!w)return null;const f=w.getBoundingClientRect(),out=[];
                for(const e of w.querySelectorAll('.hsun,.mpic .mrim,.mup')){const r=e.getBoundingClientRect();if(r.left<f.left-0.5||r.right>f.right+0.5||r.top<f.top-0.5||r.bottom>f.bottom+0.5)out.push(e.getAttribute('class'))}
                return{out,wide:document.documentElement.scrollWidth-innerWidth,size:Math.round(f.width)}})()""")
            if not got or got['out'] or got['wide'] > 0:
                cut.append(f'{w}x{h}: {got}')
        self.ok('the wheel: its sun, its Moon and the Moon\'s line are whole on every screen shape', not cut and not pg.errors, '; '.join(cut) or f'errors {pg.errors[:1]}')
        pg.context.close()

    def my_page_sections_stack(self):
        """On My page every part is its own block with space above it. Where one section that opens and closes directly
        follows another, that space goes, so the two stack just as they do on a tab. Brad asked why My page's sections
        were taller than the tabs': from one closed title to the next was 61 px there and 47 px on the 24 hours tab."""
        sea = {'miles': 2, 'tides': [(3 + 6 * k, 0.5 if k % 2 == 0 else 5.0, 'L' if k % 2 == 0 else 'H') for k in range(-8, 30)], 'waves': 4, 'sea': 63}
        # every part on My page with the part before it in its column: does the one before end in a section that opens
        # and closes, is this one such a section, and how far is it from the end of the one to the start of the other
        pairs = r"""(()=>[...document.querySelectorAll('main.my [data-part]')].filter(e=>e.previousElementSibling&&e.previousElementSibling.matches('[data-part]')).map(e=>{
            const a=e.previousElementSibling,last=a.querySelector(':scope > section > :last-child'),first=e.querySelector(':scope > section.gds > .fs');
            if(!last||!e.querySelector(':scope > section'))return null;
            return{from:a.dataset.part,to:e.dataset.part,ends:last.matches('.fs'),starts:!!first,gap:Math.round((e.querySelector(':scope > section > :first-child').getBoundingClientRect().top-last.getBoundingClientRect().bottom)*10)/10}}).filter(Boolean))()"""
        titles = r"""(()=>{const top=k=>{const b=document.querySelector('[data-fold='+k+']');return b?b.getBoundingClientRect().top+scrollY:null};return{coast:top('coast'),jobs:top('jobs'),
            shut:(document.querySelector('[data-fold=coast]')||{getAttribute:()=>0}).getAttribute('aria-expanded')=='false'}})()"""
        wrong, seen = [], []
        for w, h in ((390, 844), (844, 390), (1440, 900)):
            pg = self.page(Net(coast=sea), fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
            pg.set_viewport_size({'width': w, 'height': h})
            self.settle(pg)
            pg.evaluate("location.hash='#my'")
            pg.wait_for_timeout(600)
            got = pg.evaluate(pairs)
            stacked = [x for x in got if x['ends'] and x['starts']]
            apart = [x for x in got if not x['ends'] and x['starts']]          # such a section after the wheel, the day cards, a table
            seen.append(f'{w}x{h}: {len(stacked)} stacked, {len(apart)} apart')
            # a phone has one column, so both kinds of pair are always there; with two or three columns they may not be
            if (w == 390 and not stacked) or any(abs(x['gap']) > 0.5 for x in stacked):
                wrong.append(f'{w}x{h}: sections that follow each other are not stacked: {[x for x in stacked if abs(x["gap"]) > 0.5][:3] or "no such pair on the page"}')
            if (w == 390 and not apart) or any(x['gap'] < 6 for x in apart):
                wrong.append(f'{w}x{h}: a part after one that does not open and close lost its space: {[x for x in apart if x["gap"] < 6][:3] or "no such pair on the page"}')
            if w == 390:
                # the same two titles, on My page and on the 24 hours tab: the same distance apart
                mine = pg.evaluate(titles)
                pg.evaluate("location.hash='#24'")
                pg.wait_for_timeout(600)
                tab = pg.evaluate(titles)
                if (None in (mine['coast'], mine['jobs'], tab['coast'], tab['jobs']) or not mine['shut'] or not tab['shut']
                        or abs((mine['jobs'] - mine['coast']) - (tab['jobs'] - tab['coast'])) > 0.5):
                    wrong.append(f'on a phone, from the Tides and surf title to the next: My page {mine}, the 24 hours tab {tab}')
            if pg.errors:
                wrong.append(f'{w}x{h}: errors {pg.errors[:1]}')
            pg.context.close()
        self.ok('My page: sections that open and close stack as closely as on the tabs, on every screen shape, and the other parts keep the space above them',
                not wrong, '; '.join(wrong[:3]) or ', '.join(seen))

        # under the headline, and the Edit button. My page once had its Edit button under the headline, which pushed its first
        # section down; it now stands at the end of the page, as on every other tab. So the first section starts as far under
        # the headline on My page as on the 24 hours tab, with the Edit buttons showing or hidden (on a phone it stood 14 px
        # lower even with them hidden)
        under = r"""(()=>{const say=document.querySelector('.say'),fold=document.querySelector('[data-fold]'),buttons=[...document.querySelectorAll('button.ed')],
            parts=[...document.querySelectorAll('main.my [data-part]')].filter(e=>e.dataset.part!='end'&&e.dataset.part!='top'&&e.firstElementChild);
            if(!say||!fold)return null;const top=fold.closest('.fs').getBoundingClientRect().top,b=buttons[0]&&buttons[0].getBoundingClientRect(),
            last=parts.length?Math.max(...parts.map(e=>e.lastElementChild.getBoundingClientRect().bottom)):null;
            return{first:fold.dataset.fold,headline:Math.round((top-say.getBoundingClientRect().bottom)*10)/10,buttons:buttons.length,
              left:b?Math.round(b.left+scrollX):null,wide:b?Math.round(b.width):null,tall:b?Math.round(b.height):null,
              afterLast:b&&last!=null?Math.round((b.top-last)*10)/10:null,old:!!document.querySelector('.edt')}})()"""
        off, tops = [], []
        for w, h in ((390, 844), (844, 390), (1440, 900)):
            got = {}
            for name, tab, shown in (('tab', '24', True), ('mine', 'my', True), ('hidden', 'my', False)):
                pg = self.page(Net(coast=sea), saved={'places': [PLACE], 'at': 0, 'ed': shown}, fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
                pg.set_viewport_size({'width': w, 'height': h})
                self.settle(pg)
                pg.evaluate(f"location.hash='#{tab}'")
                pg.wait_for_timeout(600)
                got[name] = pg.evaluate(under)
                if name == 'hidden' and w == 390:
                    # every part of My page switched off: the note, and one Edit button to bring them back
                    pg.evaluate("state.myOff=PARTS.map(p=>p[0]);shownHtml='';draw()")
                    pg.wait_for_timeout(300)
                    bare = pg.evaluate("({note:!!document.querySelector('main.my .bare'),buttons:document.querySelectorAll('button.ed').length,parts:document.querySelectorAll('main.my [data-part] section').length})")
                    if bare != {'note': True, 'buttons': 1, 'parts': 0}:
                        off.append(f'with every part of My page off: {bare}')
                if pg.errors:
                    off.append(f'{w}x{h}: errors {pg.errors[:1]}')
                pg.context.close()
            tab, mine, hidden = got['tab'], got['mine'], got['hidden']
            tops.append(f'{w}x{h}: {got}')
            # on a desktop the forecast tab lays its first section across the whole width, so only the two phone shapes are like for like
            if w < 1000 and (not tab or not mine or not hidden or tab['first'] != mine['first'] or abs(tab['headline'] - mine['headline']) > 0.5 or abs(tab['headline'] - hidden['headline']) > 0.5):
                off.append(f'{w}x{h}: the first section is not where it is on the 24 hours tab: the tab {tab}, My page {mine}, My page with the Edit buttons hidden {hidden}')
            if not mine or mine['old'] or mine['buttons'] != 1 or mine['afterLast'] is None or mine['afterLast'] < 8 or not hidden or hidden['buttons'] != 0:
                off.append(f'{w}x{h}: My page does not have one Edit button after its last part, or shows one when they are hidden: showing {mine}, hidden {hidden}')
            # the same button as the 24 hours tab's: on a phone and a desktop in the same place across the page too
            if tab and mine and ((mine['wide'], mine['tall']) != (tab['wide'], tab['tall']) or (w != 844 and mine['left'] != tab['left'])):
                off.append(f'{w}x{h}: the Edit button on My page is not the one on the 24 hours tab: My page {mine}, the tab {tab}')
        self.ok('My page: its first section starts as far under the headline as on the 24 hours tab, and its Edit button stands at the end of the page as on the other tabs',
                not off, '; '.join(off[:3]) or tops[0])

    def chart_scales_and_marks(self):
        """The 96-hour charts on 5 days. Each has a strip down its left for a scale, so a reader can tell what the top and
        the bottom of a chart stand for, and the temperature and rain charts mark the high and the low of both their
        lines. This is here because the charts once showed one number, the highest point of one line, and nothing else:
        80% cloud looked like half, and a low could not be read at all. Brad asked for the scale's lines to be the
        faintest thing on the chart (a quick check, not a grid) and for the day and noon lines to be the firm ones."""
        to_c = lambda f: (f - 32) / 1.8
        def week(hugging):
            g = forecast()
            if hugging:                                              # below zero, the dew point 2 degrees under the temperature, overcast and dry
                temp = lambda i: to_c(-9 + 7 * math.sin((i - 3) / 24 * 2 * math.pi) - i * 0.03)
                g.update(temperature=series(temp), dewpoint=series(lambda i: temp(i) - 1.2), skyCover=series(lambda i: 100 if i < 60 else 96),
                         probabilityOfPrecipitation=series(lambda i: 2 if i < 40 else 4))
            else:                                                    # an ordinary winter week with one storm in it
                temp = lambda i: to_c(27 + i * 0.09 + 9 * math.sin((i - 3) / 24 * 2 * math.pi))
                g.update(temperature=series(temp), dewpoint=series(lambda i: temp(i) - 3.5 - 2.5 * math.sin(i / 15)),
                         skyCover=series(lambda i: round(82 - i * 2.2 if i < 28 else 20 + (i - 28) * 3.1 if i < 52 else 95 if i < 70 else max(35, 95 - (i - 70) * 3))),
                         probabilityOfPrecipitation=series(lambda i: round(10 if i < 30 else 10 + (i - 30) * 2.6 if i < 54 else 72 if i < 62 else max(8, 72 - (i - 62) * 4))))
            return g
        measure = r"""(()=>{const H=shownModel.H.slice(0,HOURS_AHEAD),ends=k=>{const v=H.map(x=>x[k]).filter(v=>v!=null),a=Math.max(...v),b=Math.min(...v);return a==b?[a]:[a,b]},
            box=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},hit=(a,b)=>a[0]<b[2]-0.5&&a[2]>b[0]+0.5&&a[1]<b[3]-0.5&&a[3]>b[1]+0.5,
            charts=[...document.querySelectorAll('#ahead .cv svg')],out={charts:charts.length,days:[],bad:[]};
            for(const svg of charts){const name=svg.getAttribute('aria-label').split(',')[0],S=box(svg);
              out.days.push([name,...[...svg.querySelectorAll('.gl.dl')].map(l=>Math.round((box(l)[0]-S[0])*100)/100)]);
              const two=name=='Temperature'||name=='Rain';if(!two&&name!='Wind'&&name!='Air pressure')continue;
              const scale=[...svg.querySelectorAll('.sv')],body=box(svg.querySelector('g'));
              if(scale.length<(svg.clientHeight<90?1:2))out.bad.push(name+': '+scale.length+' numbers on the scale');
              scale.forEach((t,i)=>{if(box(t)[2]>body[0]+1)out.bad.push(name+': the scale number '+t.textContent+' reaches into the chart');
                if(i&&box(t)[1]>=box(scale[i-1])[1])out.bad.push(name+': the scale does not rise')});
              const marks=[...svg.querySelectorAll('.mv')],others=[...svg.querySelectorAll('text:not(.mv)')];
              marks.forEach((m,i)=>{const b=box(m);if(b[0]<S[0]-1||b[2]>S[2]+1||b[3]>S[3]+1)out.bad.push(name+': the number '+m.textContent+' leaves the chart');
                marks.slice(i+1).forEach(o=>{if(hit(b,box(o)))out.bad.push(name+': '+m.textContent+' sits on '+o.textContent)});
                others.forEach(o=>{if(hit(b,box(o)))out.bad.push(name+': '+m.textContent+' sits on '+o.textContent)})});
              if(two){const keys=name=='Temperature'?['t','dew']:['pop','sky'],say=v=>name=='Temperature'?degreesText(v):Math.round(v)+'%',
                want=keys.flatMap(k=>ends(k).map(say)).sort().join(' '),got=marks.map(m=>m.textContent).sort().join(' ');
                if(want!=got)out.bad.push(name+': marked '+got+', the highs and lows are '+want);
                // where both lines turn at the same hour, the number of the upper line stands above the number of the lower one
                const dots=[...svg.querySelectorAll('.dt')];
                dots.forEach((d,i)=>dots.slice(i+1).forEach((e,j)=>{const a=box(d),b=box(e),n=i+1+j;if(Math.abs(a[0]-b[0])<12&&Math.abs(a[1]-b[1])<14){
                  const up=a[1]<b[1]?i:n,down=up==i?n:i;if(box(marks[up])[1]>box(marks[down])[1]+1)out.bad.push(name+': '+marks[up].textContent+' is under '+marks[down].textContent+' though its line is above')}}))}}
            // how strongly a line shows: how far its color is from the page's, times how solid it is
            const rgb=c=>c.match(/[\d.]+/g).slice(0,3).map(Number),page=rgb(getComputedStyle(document.body).backgroundColor),
              far=c=>Math.hypot(...rgb(c).map((v,i)=>v-page[i])),
              op=c=>{const e=document.querySelector('#ahead '+c);if(!e)return null;const y=getComputedStyle(e);return Math.round(far(y.stroke)*y.strokeOpacity*y.strokeWidth.replace('px',''))};
            out.faint=[op('.sl'),op('.gl.nl'),op('.gl.dl')];return out})()"""
        bad = []
        for hugging in (False, True):
            for w, h in ((390, 844), (844, 390), (1440, 900)):
                # the page's clock is held at the hour the made-up week starts, so the check sees the same charts whenever it runs
                pg = self.page(Net(grid=week(hugging)), fixed=NOW + dt.timedelta(minutes=20), touch=w < 1000)
                pg.set_viewport_size({'width': w, 'height': h})
                pg.reload()
                self.settle(pg, 1800)
                pg.evaluate("location.hash='#5'")
                pg.wait_for_timeout(400)
                for _ in range(8):                                   # open every fold of the charts
                    shut = pg.locator('#ahead [aria-expanded="false"]')
                    if not shut.count():
                        break
                    shut.first.click()
                    pg.wait_for_timeout(200)
                m = pg.evaluate(measure)
                # each day line stands within a quarter of a pixel of the same line on every other chart. This once compared the
                # places rounded to half pixels, which called 308.24 and 308.26 different lines on some days and not on others
                places = [d[1:] for d in m['days']]
                # a chart draws a line at each midnight of its 96 hours, but not within three hours of either end, where the
                # day's name would hang off the chart. So there are four lines at most hours and three late in the evening and
                # in the small hours. This once asked for four at every hour, and failed at 10 in the evening on 2027-01-01
                midnights = len([i for i in range(4, 93) if (NOW + dt.timedelta(hours=i)).astimezone(zoneinfo.ZoneInfo('America/Chicago')).hour == 0])
                lined_up = (len(places[0]) == midnights and len({len(d) for d in places}) == 1
                            and all(max(column) - min(column) <= 0.25 for column in zip(*places)))
                faint = m['faint']
                problems = list(m['bad'][:3])
                if m['charts'] < 6:
                    problems.append(f"{m['charts']} charts drawn")
                if not lined_up:
                    problems.append(f"the day lines do not line up from chart to chart, or there are not {midnights} of them: {m['days'][:3]}")
                if None in faint or not faint[0] < faint[1] < faint[2]:
                    problems.append(f'the scale lines, noon lines and day lines should go from faintest to firmest, and are {faint}')
                if problems or pg.errors:
                    bad.append(f"{w}x{h}, {'hugging lines' if hugging else 'an ordinary week'}: {'; '.join(problems)}; errors {pg.errors}")
                pg.context.close()
        self.ok('the 96-hour charts line up their days, carry a scale, and mark the high and low of each line without two numbers touching', not bad, ' | '.join(bad[:3]))


def publishing_gives_a_new_version():
    """In a copy of the repo: publishing again changes nothing, and after a change to the source, publishing gives the page a new version,
    the same one in the page and in version.json. This is what Check for update relies on."""
    with tempfile.TemporaryDirectory() as copy:
        for name in ('build.py', 'src', 'index.html', 'manifest.webmanifest', 'sw.js', 'tour-radar.webp', 'version.json'):
            there = os.path.join(ROOT, name)
            (shutil.copytree if os.path.isdir(there) else shutil.copy)(there, os.path.join(copy, name))
        publish = lambda: subprocess.run([sys.executable, 'build.py', '--publish'], cwd=copy, capture_output=True, text=True)
        page = lambda: re.search(r"const APP_VERSION = '([^']*)';", open(os.path.join(copy, 'index.html'), encoding='utf-8').read()).group(1)
        versions = lambda: (page(), json.load(open(os.path.join(copy, 'version.json'), encoding='utf-8'))['version'])
        before = versions()
        publish()
        unchanged = versions()
        with open(os.path.join(copy, 'src', '3-tables', 'words.js'), 'a', encoding='utf-8') as f:
            f.write('\n// a change to the page\n')
        publish()
        after = versions()
        publish()
        again = versions()
    good = (before[0] == before[1] and unchanged == before and bool(re.fullmatch(r'\d{4}-\d\d-\d\d [a-z]+', after[0])) and
            after[0] == after[1] and after != before and again == after)
    return good, f'published {before}, published again {unchanged}, after a change {after}, published once more {again}'


def main():
    began = time.time()
    print('Checking the published app\n')
    failed = []
    # 1
    built = subprocess.run([sys.executable, 'build.py', '--check'], cwd=ROOT, capture_output=True, text=True)
    good = built.returncode == 0
    print(('  ok   ' if good else '  FAIL ') + 'the published files match src/' + ('' if good else '\n         ' + (built.stderr or built.stdout).strip()))
    if not good:
        failed.append('the published files match src/')
    # 2
    kb = len(gzip.compress(open(os.path.join(ROOT, 'index.html'), 'rb').read(), 9)) / 1024
    good = kb <= MAX_GZIP_KB
    print(('  ok   ' if good else '  FAIL ') + f'the page is {kb:.0f} KB over the wire (limit {MAX_GZIP_KB})' +
          ('' if good else '\n         if the growth is wanted, raise MAX_GZIP_KB in tools/check.py'))
    if not good:
        failed.append('page size')
    # the version
    try:
        good, detail = publishing_gives_a_new_version()
    except Exception as e:
        good, detail = False, str(e).splitlines()[0][:200]
    name = 'publishing gives the page a new version when it has changed, and only then'
    print(('  ok   ' if good else '  FAIL ') + name + ('' if good else '\n         ' + detail))
    if not good:
        failed.append(name)
    # the rest, in a browser
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    server = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        with sync_playwright() as p:
            # no way out: a request that slips past the made-up services (one cut off as a page reloads, say) goes to a dead address, never to a real service
            browser = p.chromium.launch(proxy={'server': 'http://127.0.0.1:9', 'bypass': '127.0.0.1'})
            c = Checks(browser, f'http://127.0.0.1:{port}/index.html')
            saved = c.first_open()
            old = c.services_down(saved)
            c.retry_pacing(old)
            c.damaged_saved_data(saved)
            c.cannot_draw()
            c.odd_answers()
            c.bands()
            c.numbers_on_bands()
            c.today_cards_on_narrow_phones()
            c.wheel_by_keyboard()
            c.chart_scales_and_marks()
            c.lake_ice()
            c.winter_activities()
            c.share_this_app()
            c.local_statuses()
            c.tides_and_surf()
            c.tide_line()
            c.app_icon()
            c.moon_on_the_wheel()
            c.my_page_follows_the_tabs()
            c.my_page_sections_stack()
            c.taps()
            c.fourteen_days()
            c.seven_days_on_my_page()
            c.uv_chart()
            c.every_hour()
            print(f'\n  {c.n + 3} checks in {time.time() - began:.0f} seconds')
            browser.close()
            failed += c.failed
    finally:
        server.terminate()
    print()
    if failed:
        print(f'{len(failed)} check(s) failed: ' + '; '.join(failed))
        sys.exit(1)
    print('All checks passed')


if __name__ == '__main__':
    main()
