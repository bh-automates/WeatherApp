"""Draws the app's icon and writes its picture files.

    python3 tools/icon.py            # writes the drawings to src/assets and the PNG files to the top of the repo
    python3 tools/icon.py --show     # writes only the drawings, changes no PNG

The icon is the app's own wheel: a day of temperature bands, a sun with a crescent moon in the middle and the white
"now" hand, on a sky that fades from a black night with stars at the bottom to blue at the top, the way the wheel
has midnight at the bottom and noon at the top.

Three drawings come out of it:
  icon.svg           the icon as designed: the iPhone home screen, and Android where it is not cropped
  icon-maskable.svg  the same, drawn smaller in the middle, because Android may crop an icon to a circle
  icon-web.svg       a simpler one for a browser tab: 8 bands, no hand, no stars

and four pictures, which the page and its manifest point at: icon-192.png, icon-512.png, icon-maskable-512.png and
icon-32.png. Making the drawings needs Python alone. Turning them into PNG files needs the browser the checks use
(pip install playwright; python3 -m playwright install chromium), so the PNG files are kept in the repo and the
build never makes them."""
import math
import os
import sys

TOP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(TOP, 'src', 'assets')

# the default band colours, and one day of them from midnight to 11 PM
BAND = {'freezing': '#4472c4', 'cold': '#5b9bd5', 'chilly': '#00a3dd', 'brisk': '#92d050', 'refreshing': '#00a14a',
        'warmer': '#ffc000', 'hot': '#ed7d31', 'sweltering': '#c00000'}
DAY = ['freezing', 'freezing', 'cold', 'cold', 'chilly', 'chilly', 'brisk', 'brisk', 'refreshing', 'refreshing', 'warmer', 'warmer',
       'hot', 'hot', 'hot', 'sweltering', 'sweltering', 'hot', 'warmer', 'warmer', 'refreshing', 'brisk', 'chilly', 'cold']
EIGHT = ['freezing', 'chilly', 'refreshing', 'warmer', 'hot', 'sweltering', 'warmer', 'brisk']
SKY = [(0, '#3b8fe0'), (.34, '#1c4c8a'), (.67, '#0a1324'), (1, '#03060c')]          # blue at the top, black at the bottom
STARS = [(44, 214, 3), (30, 300, 4.5), (66, 392, 3), (40, 462, 5), (112, 482, 3), (196, 494, 4), (286, 498, 3), (372, 486, 4.5), (446, 462, 3),
         (478, 384, 4), (462, 300, 3), (484, 226, 3.5), (92, 440, 2.5), (424, 428, 2.5), (22, 380, 2.5), (490, 318, 2.5)]
SAFE = 0.40          # Android promises to show a circle this far out from the middle, as a share of the icon's width
NOW_AT = 48          # where the "now" hand points, in degrees clockwise from the top


def point(cx, cy, r, degrees):
    a = math.radians(degrees - 90)
    return cx + r * math.cos(a), cy + r * math.sin(a)


def slice_of_ring(cx, cy, inner, outer, start, end, colour):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = point(cx, cy, outer, start), point(cx, cy, outer, end), point(cx, cy, inner, end), point(cx, cy, inner, start)
    return f'<path d="M{x0:.1f} {y0:.1f}A{outer} {outer} 0 0 1 {x1:.1f} {y1:.1f}L{x2:.1f} {y2:.1f}A{inner} {inner} 0 0 0 {x3:.1f} {y3:.1f}Z" fill="{colour}"/>'


def ring(cx, cy, inner, outer, bands, gap):
    """Equal slices, the first (midnight) starting at the bottom and running clockwise, as on the app's wheel."""
    step = 360 / len(bands)
    return ''.join(slice_of_ring(cx, cy, inner, outer, 180 + i * step + gap / 2, 180 + (i + 1) * step - gap / 2, BAND[b]) for i, b in enumerate(bands))


def sun(cx, cy, r):
    rays = ''
    for i in range(8):
        (x0, y0), (x1, y1) = point(cx, cy, r * 1.28, i * 45), point(cx, cy, r * 1.62, i * 45)
        rays += f'<path d="M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}" stroke="#ffc000" stroke-width="{r * 0.22:.1f}" stroke-linecap="round"/>'
    return f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.1f}" fill="#ffc000"/>' + rays


def sun_and_moon(cx, cy, r):
    """A sun with a crescent moon tucked in front of it. Both are cut out with masks, so the sky shows between them."""
    mx, my, mr = cx + r * .52, cy + r * .5, r * .62
    return (f'<mask id="sun"><rect width="512" height="512" fill="#fff"/><circle cx="{mx:.1f}" cy="{my:.1f}" r="{mr * 1.16:.1f}" fill="#000"/></mask>'
            f'<mask id="moon"><rect width="512" height="512" fill="#fff"/><circle cx="{mx + mr * .42:.1f}" cy="{my - mr * .34:.1f}" r="{mr * .82:.1f}" fill="#000"/></mask>'
            f'<g mask="url(#sun)">{sun(cx - r * .16, cy - r * .14, r * .8)}</g><circle cx="{mx:.1f}" cy="{my:.1f}" r="{mr:.1f}" fill="#eef2ff" mask="url(#moon)"/>')


def hand(inner, outer):
    (x0, y0), (x1, y1) = point(256, 256, inner, NOW_AT), point(256, 256, outer, NOW_AT)
    return f'<path d="M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="{x1:.1f}" cy="{y1:.1f}" r="15" fill="#fff"/>'


def sky(name):
    return f'<linearGradient id="{name}" x1="0" y1="0" x2="0" y2="1">' + ''.join(f'<stop offset="{at}" stop-color="{c}"/>' for at, c in SKY) + '</linearGradient>'


def drawing(body, size, extra=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><defs>{sky("sky")}{extra}</defs>{body}</svg>\n'


def app_icon(maskable=False):
    wheel = ring(256, 256, 118, 196, DAY, 2.2) + sun_and_moon(256, 256, 60) + hand(122, 214)
    stars = STARS
    if maskable:
        # the wheel and its hand end 229 from the middle. Shrink them to end inside the circle Android promises to
        # show, and keep the stars out of the band just beyond it
        reach, allowed = 214 + 15, 512 * SAFE - 6
        wheel = f'<g transform="translate(256 256) scale({allowed / reach:.4f}) translate(-256 -256)">{wheel}</g>'
        stars = [(x, y, r) for x, y, r in STARS if math.hypot(x - 256, y - 256) > 512 * 0.47]
    dots = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity="{.95 if r > 3 else .75}"/>' for x, y, r in stars)
    return drawing('<rect width="512" height="512" fill="url(#sky)"/>' + dots + wheel, 512)


def web_icon():
    return drawing('<rect width="64" height="64" rx="14" fill="url(#sky)"/>' + ring(32, 32, 13, 26, EIGHT, 5) +
                   '<circle cx="30.5" cy="30.5" r="6" fill="#ffc000"/><circle cx="35.5" cy="35.5" r="4" fill="#eef2ff"/>', 64)


DRAWINGS = {'icon.svg': app_icon, 'icon-maskable.svg': lambda: app_icon(True), 'icon-web.svg': web_icon}
PICTURES = [('icon-192.png', 'icon.svg', 192), ('icon-512.png', 'icon.svg', 512), ('icon-maskable-512.png', 'icon-maskable.svg', 512), ('icon-32.png', 'icon-web.svg', 32)]


def main():
    for name, draw in DRAWINGS.items():
        open(os.path.join(ASSETS, name), 'w', encoding='utf-8').write(draw())
    print('drawings written to src/assets: ' + ', '.join(DRAWINGS))
    if '--show' in sys.argv:
        return
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, source, size in PICTURES:
            page = browser.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
            page.set_content(f'<body style="margin:0;background:transparent">{open(os.path.join(ASSETS, source), encoding="utf-8").read()}</body>')
            page.wait_for_timeout(150)
            page.screenshot(path=os.path.join(TOP, name), omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
            page.close()
        browser.close()
    print('pictures written to the top of the repo: ' + ', '.join(name for name, _, _ in PICTURES))


if __name__ == '__main__':
    main()
