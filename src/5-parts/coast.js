// ---- tides and surf: the fold under Best times outside for a coast place, and the tides day by day for the
// 5 days tab. Both are drawn from the same worked-out record, model.coast ----
const tideClock = (t, short) =>
  `${t.h % 12 || 12}:${String(t.m).padStart(2, '0')}${short ? (t.h < 12 ? 'a' : 'p') : t.h < 12 ? ' AM' : ' PM'}`;
const coastIcon = (size = 26) =>
  `<svg class="aci" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${COAST_ICON}"/></svg>`;
// the tide as a curve from the start of today to noon tomorrow. Between a high and a low the water is taken to
// move as a smooth wave, which is close to how it really moves
function tideChart(C, now) {
  const wide = 332,
    tall = 132,
    span = COAST.chartHours * 36e5,
    t0 = C.start,
    t1 = t0 + span,
    X = ms => ((ms - t0) / span) * wide,
    near = C.tides.filter(t => t.ms > t0 - 9 * 36e5 && t.ms < t1 + 9 * 36e5),
    lo = lowest(near.map(t => t.v)) - 0.6,
    hi = highest(near.map(t => t.v)) + 0.6,
    base = tall - 22,
    Y = v => 24 + (1 - (v - lo) / (hi - lo)) * (base - 52),
    heightAt = ms => {
      const i = C.tides.findIndex((t, k) => k < C.tides.length - 1 && ms >= t.ms && ms <= C.tides[k + 1].ms);
      if (i < 0) return null;
      const a = C.tides[i],
        b = C.tides[i + 1];
      return a.v + ((b.v - a.v) * (1 - Math.cos((Math.PI * (ms - a.ms)) / (b.ms - a.ms)))) / 2;
    },
    nowX = X(now);
  let line = '';
  for (let ms = t0; ms <= t1 + 1; ms += 9e5) {
    const v = heightAt(ms);
    if (v != null) line += `${line ? 'L' : 'M'}${X(ms).toFixed(1)} ${Y(v).toFixed(1)}`;
  }
  const marks = C.tides
    .filter(t => t.ms >= t0 && t.ms <= t1)
    .map(t => {
      // the label stands over a high and under a low, clear of the "now" line and inside the chart
      const half = 36;
      let x = X(t.ms);
      if (Math.abs(x - nowX) < half + 4) x = nowX + (x >= nowX ? half + 6 : -half - 6);
      x = Math.max(half, Math.min(wide - half, x));
      const y = t.hi ? Y(t.v) - 18 : Y(t.v) + 15;
      return (
        `<text class="md" x="${x.toFixed(1)}" y="${y.toFixed(1)}"><tspan class="hl">${t.hi ? 'High' : 'Low'} ${tideClock(t, 1)}</tspan></text>` +
        `<text class="md" x="${x.toFixed(1)}" y="${(y + 12).toFixed(1)}">${t.v.toFixed(1)} ft</text>`
      );
    })
    .join('');
  return (
    `<svg class="stc" viewBox="0 0 ${wide} ${tall}" role="img" aria-label="The tide from the start of today to noon tomorrow">` +
    (line
      ? `<path class="tdf" d="${line}L${wide} ${base}L0 ${base}Z"/><path class="tdl" d="${line}"/>`
      : '') +
    `<path class="nw" d="M${nowX.toFixed(1)} 10V${base}"/><text class="md" x="${Math.max(10, Math.min(wide - 10, nowX)).toFixed(1)}" y="8">now</text>` +
    marks +
    `<text x="0" y="${tall - 6}">${dayNameOf(C.days[0].d)}</text><text class="md" x="${X(t0 + 12 * 36e5)}" y="${tall - 6}">noon</text>` +
    `<text class="md" x="${X(t0 + 24 * 36e5)}" y="${tall - 6}">${dayNameOf(C.days[1].d)}</text><text class="en" x="${wide}" y="${tall - 6}">noon</text></svg>`
  );
}
function coastWords(C) {
  const n = C.next,
    waves = `waves ${Math.round(C.wave)} ft`;
  return {
    title: n.hi ? 'Tide is rising' : 'Tide is falling',
    strong: `${n.hi ? 'High' : 'Low'} at ${tideClock(n)}, ${n.v.toFixed(1)} ft`,
    small: C.after
      ? `Then ${C.after.hi ? 'rising' : 'falling'} to ${C.after.v.toFixed(1)} ft by ${tideClock(C.after)}.`
      : '',
    line: `${n.hi ? 'high' : 'low'} ${tideClock(n, 1)} · ${C.bad ? `<b class="bad">${waves}</b>` : waves}`
  };
}
function drawCoast(model) {
  const C = model.coast;
  if (!C) return '';
  const say = coastWords(C),
    rough = C.wave >= COAST.rough,
    facts =
      `<div${C.size.bad || rough ? ' class="bad"' : ''}><b>Waves</b><span>${Math.round(C.wave)} ft` +
      `${C.period ? ` every ${Math.round(C.period)} s` : ''}${C.from ? `, from ${C.from}` : ''}</span><u>${C.size.name}</u></div>` +
      (C.sea != null
        ? `<div><b>Water</b><span>${degreesText(C.sea)}</span><u>${C.sea < COAST.cold ? 'cold: wetsuit water' : C.sea < COAST.warm ? 'cool' : 'warm'}</u></div>`
        : '') +
      C.beach
        .map(a => `<div class="bad"><b>Warning</b><span>${escapeHtml(a.event)}</span><u></u></div>`)
        .join(''),
    today = C.days[0].tides.map(t => t.v),
    why = [
      rough && `Waves over ${COAST.rough} ft: stay well back from rocks and jetties.`,
      C.beach.length > 0 && 'The weather service’s warning is at the top of this tab, with its details.',
      today.length > 1 &&
        `Today’s tides run between ${lowest(today).toFixed(1)} and ${highest(today).toFixed(1)} ft.`
    ].filter(Boolean);
  return foldSec(
    'coast',
    'Tides and surf',
    `<div class="lig"><div>${`<div class="jb icj">${coastIcon()}<span><b>${say.title}</b><strong>${say.strong}</strong>` + `${say.small ? `<small>${say.small}</small>` : ''}</span></div>`}` +
      `<div class="stf">${facts}</div></div><div><p class="lil">The tide today and tomorrow morning</p>${tideChart(C, nowMs())}` +
      `<ul class="liw">${why.map(w => `<li>${w}</li>`).join('')}</ul></div></div>` +
      `<p class="cap">Tide times are NOAA’s predictions for ${escapeHtml(C.station.name)}, ${C.station.mi} miles away. Wind and storms ` +
      `shift them. Waves are a forecast for open water off this coast, not for one beach.</p>${statusOff('coast')}`,
    say.line
  );
}
// the 5 days tab: each day's highs and lows, and how high the waves get
function drawTideDays(model) {
  const C = model.coast;
  if (!C) return '';
  return foldSec(
    'tides',
    'Tides',
    `<div class="tdd">` +
      C.days
        .filter(x => x.tides.length)
        .map(
          x =>
            `<div class="tdr"><b>${dayNameOf(x.d)}</b><u>${x.wave != null ? `waves to ${Math.round(x.wave)} ft` : ''}</u>` +
            x.tides
              .slice(0, 4)
              .map(
                t =>
                  `<span><i>${t.hi ? 'High' : 'Low'}</i>${tideClock(t, 1)}<small>${t.v.toFixed(1)} ft</small></span>`
              )
              .join('') +
            `</div>`
        )
        .join('') +
      `</div><p class="cap">NOAA’s predictions for ${escapeHtml(C.station.name)}. Wind and storms shift them.</p>`,
    `next ${C.next.hi ? 'high' : 'low'} ${tideClock(C.next, 1)}`
  );
}
