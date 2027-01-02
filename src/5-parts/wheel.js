const pointOnWheel = (r, a) => {
  const x = ((a - 90) * Math.PI) / 180;
  return [200 + r * Math.cos(x), 200 + r * Math.sin(x)];
};
const wheelSegment = (r0, r1, a0, a1) => {
  const [a, b] = pointOnWheel(r1, a0),
    [c, d] = pointOnWheel(r1, a1),
    [e, f] = pointOnWheel(r0, a1),
    [g, h] = pointOnWheel(r0, a0);
  return (
    `M${a.toFixed(1)} ${b.toFixed(1)}A${r1} ${r1} 0 0 ` +
    `1 ${c.toFixed(1)} ${d.toFixed(1)}L${e.toFixed(1)} ${f.toFixed(1)}A${r0} ${r0} 0 0 ` +
    `0 ${g.toFixed(1)} ${h.toFixed(1)}Z`
  );
};
const wheelArrow = (x, y, dir, w, s = 1) => {
  if (!dir || w == null) return '';
  const k = `M0 5V-5M-3-1.8 0-5 3-1.8`;
  return (
    `<g class="wi" transform="translate(${x} ${y}) rotate(${COMPASS_DEGREES[dir] + 180}) ` +
    (`scale(${s})">` +
      (w > WIND_STARTS[0]
        ? `<path d="${k}" transform="translate(-2.6 0)"/><path d="${k}" transform="translate(2.6 0)"/>`
        : `<path d="${k}"/>`) +
      `</g>`)
  );
};
// what a screen reader says for the wheel. With an hour picked it says that hour in words. Each arrow key draws
// the wheel again and gives it the keyboard back, so its name is read again at every step
// the Moon in words, for a screen reader: how much of it is lit and when it is up in these 24 hours
const moonSpoken = model => {
  const M = model.moonUp;
  if (!M) return '';
  const clock = h => clockText((model.nh + h) % 24),
    up = M.spans.map(([a, b]) =>
      a <= 0 && b >= 24
        ? 'all day'
        : a <= 0
          ? `until ${clock(b)}`
          : b >= 24
            ? `from ${clock(a)}`
            : `${clock(a)} to ${clock(b)}`
    );
  return `The Moon is ${Math.round(M.lit * 100)}% lit and ${up.length ? 'up ' + up.join(' and ') : 'not up in these 24 hours'}. `;
};
const wheelSpoken = (model, sel) => {
  if (sel == null)
    return (
      'Next 24 hours on a 24-hour clock, noon at the top. ' +
      moonSpoken(model) +
      'Use the arrow keys to step through the hours.'
    );
  const hour = model.n24[sel],
    words = [
      `${degreesText(hour.t, '')} degrees`,
      tempBandOf(hour.t)[1],
      hour.feels == null ? '' : `feels like ${degreesText(hour.fx, '')}`,
      hour.sky == null ? '' : `${CLOUD_WORDS[cloudLevel(hour.sky)].toLowerCase()} sky`,
      hour.pop == null ? '' : `${Math.round(hour.pop)}% chance of rain or snow`,
      hour.wind == null ? '' : `wind ${hour.dir ? hour.dir + ' ' : ''}${hour.wind} mph`
    ];
  return (
    `${shortDay(hour.d)}, ${hourLabel(hour.h)}: ${words.filter(Boolean).join(', ')}. ` +
    `Hour ${sel + 1} of ${model.n24.length}. Arrow keys step through the hours, Escape goes back to now.`
  );
};
function drawWheel(model, sel) {
  const OUT = 206.5; // outside the rings and clear of the Moon's line and picture: the sun at the end of the hand, and the line that runs from it to midnight
  const R = { sky: [177, 197], hour: [156, 175], rain: [131, 154], temp: [104, 130], wind: [80, 103] };
  let o = '';
  const na = (model.nh - 12) * 15,
    [x1, y1] = pointOnWheel(OUT, na),
    [x2, y2] = pointOnWheel(79, na),
    hand = `<path class="hand" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  for (let i = 0; i < 24; i++) {
    const x = model.n24[i];
    if (!x) continue;
    const a = (x.h - 12) * 15,
      m = a + 7.5,
      g = 0.55,
      lit = x.h + 0.5 >= model.sun[0] && x.h + 0.5 < model.sun[1],
      b = tempBandOf(x.t);
    const box = (r, k, fill) =>
        `<path ${fill ? `fill="${fill}"` : `class="${k}"`} d="${wheelSegment(...r, a + g, a + 15 - g)}"/>`,
      halo = c => (i ? '' : `;paint-order:stroke;stroke:${c};stroke-width:5px;stroke-linejoin:round`);
    const t = (r, txt, c, f, bg, st = '') => {
      const [X, Y] = pointOnWheel(r, m);
      return `<text x="${X.toFixed(1)}" y="${(Y + f * 0.35).toFixed(1)}" class="${c}" font-size="${f}" style="${st}${halo(bg)}">${txt}</text>`;
    };
    const rk = 'r' + rainChanceLevel(x.pop),
      wk = 'wd' + windLevel(x.wind),
      [X, Y] = pointOnWheel(187, m),
      [U, V] = pointOnWheel(96.5, m);
    o +=
      `<g class="hr${sel === i ? ' sel' : ''}" data-i="${i}">` +
      (x.sky == null ? box(R.sky, 'r0') : box(R.sky, 's' + cloudLevel(x.sky))) +
      (lit && x.uv >= 2.5 ? box(R.hour, '', uvBandOf(x.uv)[3]) : box(R.hour, lit ? 'day' : 'nite')) +
      box(R.rain, x.pop >= 10 ? rk : 'r0') +
      box(R.temp, '', b[2]) +
      box(R.wind, wk) +
      (i ? '' : hand) +
      `<g transform="translate(${(X - 8).toFixed(1)} ${(Y - 8).toFixed(1)})">${skyIcon(x.sky, !lit, 16)}</g>` +
      (lit && x.uv >= 2.5
        ? t(165.5, hourLabel(x.h, 1), 'hu', 12, uvBandOf(x.uv)[3], 'fill:' + uvBandOf(x.uv)[4])
        : t(165.5, hourLabel(x.h, 1), lit ? 'hd' : 'hn', 12, lit ? 'var(--day)' : 'var(--nite)')) +
      (x.pop >= 10 || x.pop == null
        ? t(142.5, valueText(x.pop, '%'), 'rt' + rainChanceLevel(x.pop), 11.5, `var(--${rk})`)
        : '') +
      t(117, degreesText(x.t), 'tt', 14, b[2], 'font-weight:700;fill:' + inkOnColor(b[2])) +
      wheelArrow(U.toFixed(1), V.toFixed(1), x.dir, x.wind, 0.72) +
      t(
        85.8,
        valueText(x.wind),
        'wt',
        10,
        [
          'var(--soft)',
          'var(--windbg)',
          'color-mix(in srgb,var(--wind) 32%,var(--bg))',
          'color-mix(in srgb,var(--wind) 55%,var(--bg))'
        ][wk[2]]
      ) +
      `<path class="hit" d="${wheelSegment(80, 198, a, a + 15)}"/></g>`;
  }
  const c = sel != null ? model.n24[sel] : model.cur,
    b = tempBandOf(c.t);
  const [ux, uy] = pointOnWheel(OUT, Math.max(na, -179.7)); // at midnight itself a full circle would start where it ends, and not draw
  o += `<path class="until" d="M${ux.toFixed(1)} ${uy.toFixed(1)}A${OUT} ${OUT} 0 ${na < 0 ? 1 : 0} 1 200 ${200 + OUT}v-6"/>`;
  // the Moon: a line between the sky ring and that line, over the hours it is up in these 24, and its picture
  // where it stands highest, centered on its own line and small enough to stay inside the sun's. An hour from now is 15 degrees on from the hand
  const M = model.moonUp,
    MOON = 200;
  if (M) {
    const xy = h =>
      pointOnWheel(MOON, na + h * 15)
        .map(v => v.toFixed(1))
        .join(' ');
    // the sun's line turns in to the rings at midnight, so the Moon's line leaves a gap there and never crosses it
    const midnight = 24 - model.nh,
      gap = 0.11,
      pieces = M.spans
        .flatMap(([a, b]) => [
          [a, Math.min(b, midnight - gap)],
          [Math.max(a, midnight + gap), b]
        ])
        .filter(([a, b]) => b - a > 0.05);
    o += pieces
      .map(([a, b]) => `<path class="mup" d="M${xy(a)}A${MOON} ${MOON} 0 ${b - a > 12 ? 1 : 0} 1 ${xy(b)}"/>`)
      .join('');
    if (M.top != null) o += moonSpot(M.age, ...pointOnWheel(MOON, na + M.top * 15), 6);
  }
  // the time now is where the sun stands on a 24-hour clock, so the end of the hand is a sun. It is drawn after
  // the Moon, so it is the one on top when the two meet
  o +=
    `<g class="hsun" transform="translate(${x1.toFixed(1)} ${y1.toFixed(1)})"><circle r="4.3"/>` +
    `<path d="M0-7.5v1.8M0 5.7v1.8M-7.5 0h1.8M5.7 0h1.8M-5.3-5.3l1.3 1.3M4 4l1.3 1.3M5.3-5.3l-1.3 1.3M-4 4l-1.3 1.3"/></g>`;
  const C = (y, s, t, k = '', w = 400) =>
      `<text x="200" y="${y}" font-size="${s}" font-weight="${w}" class="${k}">${t}</text>`,
    on = sel != null;
  if (!on || c.was != null)
    o += C(
      134,
      11.5,
      on
        ? `Adjusted from ${degreesText(c.was)}`
        : model.obs
          ? model.obs.est
            ? 'Estimated'
            : 'Measured'
          : 'Forecast',
      'mid'
    );
  o +=
    C(
      149,
      14,
      on ? `${shortDay(c.d)}, ${hourLabel(c.h)}` : `${shortDay(model.nd)}, ${clockText(model.nh)}`,
      'mid'
    ) +
    (`<text x="${SHOW_CELSIUS ? 200 : 204}" y="201" font-size="58" font-weight="700" ` +
      `style="fill:${bandTextColor(b)}">${degreesText(c.t)}${SHOW_CELSIUS ? '<tspan font-size="26">C</tspan>' : ''}</text>`) +
    C(222, 18, b[1], '', 700) +
    C(
      241,
      14,
      on
        ? c.feels != null
          ? c.uv >= 0.5
            ? `Feels ${degreesText(c.fx)}, UV ${Math.round(c.uv)}`
            : `Feels like ${degreesText(c.fx)}`
          : c.sky == null
            ? ''
            : `${CLOUD_WORDS[cloudLevel(c.sky)]} sky`
        : `High ${degreesText(Math.max(model.hiH.t, model.cur.t))}, low ${degreesText(Math.min(model.loH.t, model.cur.t))}`,
      'mid'
    ) +
    C(258, 14, c.wind == null ? 'Wind –' : `${c.dir || ''} ${c.wind} mph`, 'wtx', 700);
  const nd = nextDate(model.nd);
  return (
    `<svg class="wheel" viewBox="-15 -15 430 437" role="img" tabindex="0" ` +
    `aria-label="${escapeHtml(wheelSpoken(model, sel))}">${o}
   <text ` +
    `class="cor" x="-11" y="2">Sunrise</text><text class="cob" x="-11" ` +
    `y="19">${clockText(model.sun[0])}</text><text class="cor e" x="411" y="2">Sunset</text><text ` +
    `class="cob e" x="411" y="19">${clockText(model.sun[1])}</text>
   <text class="cob" x="-11" ` +
    `y="403">${shortDay(nd)}</text><text class="cor" x="-11" y="418">After Midnight Until Now</text><text ` +
    `class="cob e" x="411" y="403">${shortDay(model.nd)}</text><text class="cor e" x="411" y="418">Now Until ` +
    `Midnight</text></svg>`
  );
}
const wheelKey = model =>
  `Rings, outside in: sky, hour, <b class="kr">rain or snow %</b>, <b class="kt">temperature</b>, <b ` +
  `class="kw">wind ` +
  (`mph</b>. ` +
    (model && model.H.some(x => x.uv != null)
      ? `</p><p>The hour ring also shows the sun’s strength. Night is gray, and pale yellow is daylight with ` +
        `low UV. It turns gold at UV 3, orange at 6, red at 8 and purple at 11. `
      : '') +
    `Tap `) +
  `an hour for its details.</p><p>The sun at the end of the dotted hand is the time now. The thin line just outside ` +
  `the rings runs over the hours the Moon is up, with the Moon drawn where it stands highest.`;
