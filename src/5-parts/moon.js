// ---- moon drawing: the lit part for how far round it is (0 new, 90 first quarter, 180 full), as seen from
// the northern half of the world ----
function litPath(age, r = 1) {
  const a = wrapAngle(age),
    wax = a < 180,
    k = Math.abs(cosDeg(a)) * r,
    big = a > 90 && a < 270;
  return `M0 ${-r}A${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}A${k.toFixed(3)} ${r} 0 0 ${big == wax ? 1 : 0} 0 ${-r}Z`;
}
const moonGroup = (age, x, y, r) =>
  `<g transform="translate(${x} ${y}) scale(${r})"><circle class="mdk" r="1"/><path class="mlt" d="${litPath(age)}"/></g>`;
// the Moon on the page: its real face (the picture behind, from src/moon.webp) under the night side. The edge
// of the night is soft, as low sunlight fades there:
// thin layers of dark, each reaching a little further into the light, and less near full, when the Sun shines
// straight on it, and on a thin crescent, so it stays bright
const moonShade = (age, n) => {
  const a = wrapAngle(age),
    k = Math.min(1, Math.abs(sinDeg(a)) * 1.6, Math.min(a, 360 - a) / 62),
    o = (1 - Math.pow(0.1, 1 / n)).toFixed(3);
  let s = '';
  for (let i = 0; i < n; i++) {
    const d = ((i / (n - 1)) * 20 - 5) * k,
      b = a < 180 ? Math.max(0.01, Math.min(180, a - d)) : Math.min(359.99, Math.max(180, a + d));
    s += `<path d="${litPath(b + 180)}" opacity="${o}"/>`;
  }
  return s;
};
const moonIcon = (age, z, label = '') =>
  `<svg class="moon" width="${z}" height="${z}" viewBox="-1.04 -1.04 2.08 ` +
  `2.08" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g ` +
  `class="mnt">${moonShade(age, z > 60 ? 12 : z > 30 ? 7 : 5)}</g><circle class="rim" r=".995"/></svg>`;
// the Moon small, on the wheel. Underneath, its plain shape; over that its real face and night side, as on the
// Sky tab, where a browser draws a picture inside a drawing (the share picture on some phones does not)
const moonSpot = (age, x, y, r) => {
  const at = `${x.toFixed(1)} ${y.toFixed(1)}`;
  return (
    `<g class="mpic">${moonGroup(age, x.toFixed(1), y.toFixed(1), r)}` +
    `<foreignObject x="${(x - r).toFixed(1)}" y="${(y - r).toFixed(1)}" width="${2 * r}" height="${2 * r}">` +
    `<div class="mface"></div></foreignObject>` +
    `<g class="mnt" transform="translate(${at}) scale(${r})">${moonShade(age, 5)}</g>` +
    `<circle class="mrim" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/></g>`
  );
};
// from above: the Sun far off to the right, the Moon going round us anticlockwise, always half lit
function drawOrbit(p) {
  const X = 180,
    Y = 140,
    Q = 92,
    at = (a, r) => [X + r * cosDeg(a), Y - r * sinDeg(a)],
    half = (x, y, r, c) =>
      `<circle class="${c}d" cx="${x}" cy="${y}" r="${r}"/><path class="${c}l" d="M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Z"/>`;
  let o = '<g class="ray">';
  for (let y = 30; y <= 250; y += 44) o += `<path d="M352 ${y}H322M327 ${y - 4}L322 ${y}l5 4"/>`;
  o += `</g><circle class="orb" cx="${X}" cy="${Y}" r="${Q}"/>`;
  for (let k = 0; k < 8; k++) {
    const [x, y] = at(k * 45, Q);
    if (Math.abs(signedAngle(k * 45 - p.age)) > 16) o += `<g opacity=".45">${half(x, y, 8, 'm')}</g>`;
    if (k % 2 == 0) {
      const [u, v] = at(k * 45, Q + (k % 4 ? 24 : 30));
      o +=
        `<text class="ol" x="${k == 0 ? X + Q + 14 : k == 4 ? X - Q - 14 : u}" ` +
        `y="${k == 2 ? Y - Q - 16 : k == 6 ? Y + Q + 26 : Y + 4}" ` +
        `text-anchor="${k == 0 ? 'start' : k == 4 ? 'end' : 'middle'}">${['New', 'First quarter', 'Full', 'Last quarter'][k / 2]}</text>`;
    }
  }
  const [x, y] = at(p.age, Q),
    r = 15,
    ux = (X - x) / Q,
    uy = (Y - y) / Q;
  o +=
    `<path class="see" d="M${X} ${Y}L${(x - uy * r).toFixed(1)} ${(y + ux * r).toFixed(1)}L${(x + uy * r).toFixed(1)} ${(y - ux * r).toFixed(1)}Z"/>` +
    half(X, Y, 19, 'e') +
    `<text class="ot" x="${X}" y="${Y + 36}">Earth</text>` +
    half(x, y, r, 'm') +
    (`<path class="face" ` +
      `d="M${(x - uy * (r + 3.5)).toFixed(1)} ${(y + ux * (r + 3.5)).toFixed(1)}A${r + 3.5} ${r + 3.5} 0 0 ` +
      `0 ${(x + uy * (r + 3.5)).toFixed(1)} ${(y - ux * (r + 3.5)).toFixed(1)}"/>`);
  // which way it moves
  const [c, d] = at(p.age + 20, Q),
    [e, f] = at(p.age + 34, Q);
  o +=
    `<path class="go" d="M${c.toFixed(1)} ${d.toFixed(1)}A${Q} ${Q} 0 0 ` +
    `0 ${e.toFixed(1)} ${f.toFixed(1)}"/><path class="goh" ` +
    `transform="translate(${e.toFixed(1)} ${f.toFixed(1)}) rotate(${(-(p.age + 34) - 90).toFixed(0)})" ` +
    `d="M-5-4.5 2.5 0-5 4.5"/>`;
  return (
    `<svg class="orbit" viewBox="0 0 360 280" role="img" aria-label="The Moon's place in its orbit, seen ` +
    `from above. Sunlight comes from the right.">${o}<text class="ol" x="356" y="16" ` +
    `text-anchor="end">Sunlight</text></svg>`
  );
}
const milesFromKm = km => (Math.round(km / 1.609344 / 1000) * 1000).toLocaleString('en-US');
function moonView(ms, at, tz, sel, on = ['moon', 'orbit', 'cal'], bare) {
  // sel: a day tapped in the calendar, as a time; on: which of its three parts to draw; bare: only what goes
  // inside a row
  const t = sel || ms,
    p = moonPhase(t),
    z = inTimeZone(tz),
    q = z(ms),
    nm = phaseName(t, tz),
    mt = moonTimes(t, at),
    ck = x => {
      const a = z(x);
      return clockText(a.h + a.m / 60);
    },
    dd = x => shortDay(z(x).d),
    MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
    md = x => {
      const a = z(x).d;
      return MON[+a.slice(5, 7) - 1] + ' ' + +a.slice(8);
    };
  const T = [mt.up && ['Rises', mt.up], mt.down && ['Sets', mt.down]]
      .filter(Boolean)
      .sort((a, b) => a[1] - b[1]),
    dn = x => (z(x).d == z(t).d ? '' : ' ' + dd(x).slice(0, 3)),
    one = T.length == 2 && dn(T[0][1]) == dn(T[1][1]),
    tm = T.map(([a, b], i) => `${i ? a.toLowerCase() : a} ${ck(b)}${one && !i ? '' : dn(b)}`).join(', ');
  // calendar: five weeks from this Sunday, each day as it looks at 9 PM
  const noon = Date.parse(q.d + 'T12:00Z'),
    wd = new Date(noon).getUTCDay(),
    nine = ms + ((21 - q.h) * 60 - q.m) * 6e4,
    full = [0, 1, 2, 3]
      .flatMap(k => {
        const a = nextPhase(ms - 8 * 864e5, k);
        return [a, nextPhase(a + 5 * 864e5, k)];
      })
      .map(x => z(x).d);
  let cal = '';
  for (let i = 0; i < 35; i++) {
    const x = nine + (i - wd) * 864e5,
      g = z(x),
      on = sel ? z(sel).d == g.d : i == wd,
      a = moonPhase(x);
    cal +=
      `<button data-moon="${i == wd ? 0 : x}" ` +
      `class="${on ? 'on' : ''}${i < wd ? ' was' : ''}${full.includes(g.d) ? ' ph' : ''}" ` +
      `aria-label="${md(x)}, ${phaseName(x, tz)}">${moonIcon(a.age, 26)}<span>${+g.d.slice(8) == 1 || !i ? md(x) : +g.d.slice(8)}</span>` +
      `</button>`;
  }
  const O = {
    moon: () =>
      `<div class="mtop">${moonIcon(p.age, 118, nm)}<div><h2>${nm}</h2>` +
      `<p>${sel ? `${dd(t)} at 9 PM. ` : ''}<b>${Math.round(p.lit * 100)}% lit</b></p><p>${tm}</p>` +
      `<p>${milesFromKm(p.km)} miles ` +
      `away</p>${sel ? '<button class="chip" data-moon="0">Back to today</button>' : ''}</div></div>`,
    orbit: () =>
      `<div ` +
      (`class="morb">` +
        foldSec(
          'orbit',
          'Why the Moon looks that way',
          `${drawOrbit(p)}<p class="cap why">${MOON_EXPLANATIONS.find(w => p.age < w[0])[1]}</p>`
        ) +
        `</div>`),
    cal: () => {
      const N = nextPhases(ms);
      return (
        `<div ` +
        (`class="mcal">` +
          foldSec(
            'phases',
            'Next Moon phases',
            `<div class="nx">` +
              N.map(
                x =>
                  `<div>${moonIcon(x.k * 90, 38)}<b>${x.n}</b><span>${dd(x.ms).slice(0, 3)}, ${md(x.ms)}</span></div>`
              ).join('') +
              `</div>`,
            `${N[0].n} ${md(N[0].ms)}`
          ) +
          `` +
          foldSec(
            'weeks',
            'Five weeks',
            `<div class="cal">${SHORT_DAY_NAMES.map(d => `<i>${d}</i>`).join('')}${cal}</div>`
          ) +
          `</div>`)
      );
    }
  };
  const h = on.map(k => O[k]()).join('');
  return !h ? '' : bare ? `<div class="moonv">${h}</div>` : `<section id="moon" class="moonv">${h}</section>`;
}
