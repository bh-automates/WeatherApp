// ---- tides and surf: the fold under Best times outside for a coast place, and the tides day by day for the
// 5 days tab. Both are drawn from the same worked-out record, model.coast ----
const tideClock = (t, short) =>
  `${t.h % 12 || 12}:${String(t.m).padStart(2, '0')}${short ? (t.h < 12 ? 'a' : 'p') : t.h < 12 ? ' AM' : ' PM'}`;
const coastIcon = (size = 26) =>
  `<svg class="aci" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${COAST_ICON}"/></svg>`;
// how high the tide stands at a moment. Between a high and a low the water is taken to move as a smooth wave,
// which is close to how it really moves. null outside the tides that are known
const tideHeightAt = (tides, ms) => {
  const i = tides.findIndex((t, k) => k < tides.length - 1 && ms >= t.ms && ms <= tides[k + 1].ms);
  if (i < 0) return null;
  const a = tides[i],
    b = tides[i + 1];
  return a.v + ((b.v - a.v) * (1 - Math.cos((Math.PI * (ms - a.ms)) / (b.ms - a.ms)))) / 2;
};
// the tide as a curve from the start of today to noon tomorrow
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
    heightAt = ms => tideHeightAt(C.tides, ms),
    nowX = X(now);
  let line = '';
  for (let ms = t0; ms <= t1 + 1; ms += 9e5) {
    const v = heightAt(ms);
    if (v != null) line += `${line ? 'L' : 'M'}${X(ms).toFixed(1)} ${Y(v).toFixed(1)}`;
  }
  // a label stands over a high and under a low, as near its own tide as it can. Along each of those two rows the
  // labels are set from the left: clear of the "now" line, of the label before and of the edges. A tide that is
  // past keeps its label before "now" and one to come keeps it after, so the line never says the wrong thing.
  // Early in the day a tide just past may have no room before "now": then the word goes and the time stays
  // (over the line is a high, under it a low), and the chart gives it a little room on the left. Then the same
  // from the right edge
  const gap = 4,
    clear = 14, // from the "now" line, which has its word at the top
    sayOf = l => (l.short ? '' : l.t.hi ? 'High ' : 'Low ') + tideClock(l.t, 1),
    halfOf = l => (sayOf(l).length * 6.2 + 2) / 2,
    onNow = (x, half) => Math.abs(x - nowX) < half + clear - 2,
    labels = C.tides.filter(t => t.ms >= t0 && t.ms <= t1).map(t => ({ t, x: X(t.ms) }));
  // sets one row, and says whether it found room without taking more than a little on the left
  const setRow = (row, short) => {
    let least = 0;
    row.forEach(l => {
      const own = X(l.t.ms);
      l.short = short;
      let half = halfOf(l),
        x = Math.max(own, least + half);
      if (onNow(x, half)) {
        if (own >= nowX) x = nowX + half + clear;
        else {
          x = nowX - half - clear;
          if (x - half < least) {
            l.short = true;
            half = halfOf(l);
            x = Math.min(Math.max(own, least + half), nowX - half - clear);
          }
        }
      }
      l.x = x;
      least = x + half + gap;
    });
    // from the right edge a label may only be moved left. One of a tide still to come cannot go left past
    // "now", so a row that would need that has not found room
    let most = wide,
      fits = true;
    for (let i = row.length - 1; i >= 0; i--) {
      const half = halfOf(row[i]);
      let x = Math.min(row[i].x, most - half);
      if (x < row[i].x && onNow(x, half)) {
        if (X(row[i].t.ms) >= nowX) fits = false;
        else x = nowX - half - clear;
      }
      row[i].x = x;
      most = x - half - gap;
    }
    return fits && (!row.length || row[0].x - halfOf(row[0]) >= -56);
  };
  for (const side of [true, false]) {
    const row = labels.filter(l => l.t.hi == side);
    if (!setRow(row, false)) setRow(row, true); // one label too many: every label of the row is the time alone
  }
  const left = Math.floor(Math.min(0, ...labels.map(l => l.x - halfOf(l))));
  const marks = labels
    .map(l => {
      const t = l.t,
        x = l.x.toFixed(1),
        y = t.hi ? Y(t.v) - 18 : Y(t.v) + 15;
      return (
        `<text class="md" x="${x}" y="${y.toFixed(1)}"><tspan class="hl">${sayOf(l)}</tspan></text>` +
        `<text class="md" x="${x}" y="${(y + 12).toFixed(1)}">${t.v.toFixed(1)} ft</text>`
      );
    })
    .join('');
  return (
    `<svg class="stc" viewBox="${left} 0 ${wide - left} ${tall}" role="img" aria-label="The tide from the start of today to noon tomorrow">` +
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
// the 5 days tab: the tide as one line over the same hours, and on the same day and noon lines, as the charts
// under it. Four days hold about sixteen highs and lows, too many to write a time on each, so the nights are
// shaded and the time and height are written on the tides in daylight. Every tide keeps its dot. Where the sun
// does not rise at all, every tide gets its time
function tideCurve(model, W = 360) {
  const C = model.coast,
    hours = model.H.slice(0, HOURS_AHEAD),
    wide = W - CHART_GUTTER,
    t0 = hours[0].ms,
    span = Math.max(hours.length - 1, 1) * 36e5,
    t1 = t0 + span,
    X = ms => ((ms - t0) / span) * wide,
    shown = C.tides.filter(t => t.ms >= t0 && t.ms <= t1);
  if (!shown.length) return null;
  const all = shown
      .map(t => t.v)
      .concat([t0, t1].map(ms => tideHeightAt(C.tides, ms)).filter(v => v != null)),
    lo = lowest(all),
    hi = highest(all),
    // a high's time and height stand over it and a low's under it, so there is room for two lines of writing
    // above the highest tide and below the lowest
    up = 34,
    down = 92,
    foot = 122,
    Y = v => up + (1 - (v - lo) / (hi - lo || 1)) * (down - up),
    f = n => n.toFixed(1),
    feet = v => String(+v.toFixed(1));
  // the scale takes one more round value under the lowest tide where there is room, so the line has a floor to
  // be read against (most often 0)
  const scale = roundValues(lo, hi, down - up, hi - lo < 0.6 ? 0.1 : hi - lo < 2.5 ? 0.5 : 1),
    under = scale.length > 1 ? scale[0] - (scale[1] - scale[0]) : null;
  if (under != null && scale[0] > lo + 1e-9 && Y(under) <= foot - 4) scale.unshift(under);
  const runs = [];
  let run = null;
  for (let ms = t0; ms <= t1 + 1; ms += 9e5) {
    const v = tideHeightAt(C.tides, ms);
    if (v == null) run = null;
    else {
      if (!run) runs.push((run = []));
      run.push(`${f(X(ms))} ${f(Y(v))}`);
    }
  }
  const nights = C.nights
    .map(n => [Math.max(n[0], t0), Math.min(n[1], t1)])
    .filter(n => n[1] > n[0])
    .map(
      n =>
        `<rect class="tng" x="${f(X(n[0]))}" y="10" width="${f(X(n[1]) - X(n[0]))}" height="${foot - 10}"/>`
    )
    .join('');
  const daylight = shown.some(t => t.up),
    labels = shown
      .filter(t => t.up || !daylight)
      .map(t => {
        const time = tideClock(t, 1),
          w = time.length * 6.3 + 2;
        return { t, time, w, x: Math.max(w / 2, Math.min(wide - w / 2, X(t.ms))) };
      });
  // writing on the same side is moved apart until none touches the next: to the right first, then back from
  // the right edge. Nothing is dropped
  for (const side of [true, false]) {
    const row = labels.filter(l => l.t.hi == side);
    row.forEach((l, i) => {
      if (i) l.x = Math.max(l.x, row[i - 1].x + (row[i - 1].w + l.w) / 2 + 3);
    });
    for (let i = row.length - 1; i >= 0; i--)
      row[i].x = Math.min(
        row[i].x,
        i == row.length - 1 ? wide - row[i].w / 2 : row[i + 1].x - (row[i + 1].w + row[i].w) / 2 - 3
      );
  }
  const said = labels.map(l => `${l.t.hi ? 'high' : 'low'} ${l.time} ${feet(l.t.v)} feet`).join(', ');
  return {
    daylight,
    svg:
      `<div class="cv tcv"><svg viewBox="0 0 ${W} ${foot + 18}" role="img" aria-label="Tide, next ${HOURS_AHEAD} hours, ` +
      `from ${feet(lo)} to ${feet(hi)} feet${said ? `. ${daylight ? 'In daylight: ' : ''}${said}` : ''}">` +
      `<rect class="tdb" x="${CHART_GUTTER}" y="10" width="${wide}" height="${foot - 10}"/>` +
      `<g transform="translate(${CHART_GUTTER} 0)">${nights}</g>` +
      chartScale(scale, Y, W, feet) +
      chartBodyOpen +
      hourAxis(hours, wide, foot, 10, foot) +
      runs
        .map(r => {
          const first = r[0].split(' ')[0],
            last = r[r.length - 1].split(' ')[0];
          return `<path class="tdf" d="M${r.join('L')}L${last} ${foot}L${first} ${foot}Z"/><path class="tdl" d="M${r.join('L')}"/>`;
        })
        .join('') +
      shown.map(t => `<circle class="tdo" cx="${f(X(t.ms))}" cy="${f(Y(t.v))}" r="2.6"/>`).join('') +
      labels
        .map(l => {
          const y = Y(l.t.v) + (l.t.hi ? -18.5 : 14.5);
          return (
            `<text class="tdt" x="${f(l.x)}" y="${f(y)}">${l.time}</text>` +
            `<text class="tdh" x="${f(l.x)}" y="${f(y + 11.5)}">${f(l.t.v)}</text>`
          );
        })
        .join('') +
      `</g></svg></div>`
  };
}
// how high the waves get on each of the days, in one sentence
function wavesByDay(C) {
  const days = C.days.filter(x => x.wave != null),
    sizes = days.map(x => Math.round(x.wave));
  if (!days.length) return '';
  return sizes.every(v => v == sizes[0])
    ? `Waves up to ${sizes[0]} ft each day.`
    : `Waves up to ${days.map((x, i) => `${sizes[i]} ft ${dayNameOf(x.d).slice(0, 3)}`).join(', ')}.`;
}
function drawTideDays(model, W) {
  const C = model.coast,
    curve = C && tideCurve(model, W);
  if (!curve) return '';
  const waves = wavesByDay(C);
  return foldSec(
    'tides',
    'Tides',
    `<p class="lil">Next ${HOURS_AHEAD} hours, in feet. ${curve.daylight ? 'Times are shown for the tides in daylight.' : 'The sun does not rise, so every tide has its time.'}</p>` +
      curve.svg +
      (waves ? `<p class="tdw">${waves}</p>` : '') +
      `<p class="cap">NOAA’s predictions for ${escapeHtml(C.station.name)}. Wind and storms shift them.</p>`,
    `next ${C.next.hi ? 'high' : 'low'} ${tideClock(C.next, 1)}`
  );
}
