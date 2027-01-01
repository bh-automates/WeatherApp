// ---- the local statuses under Best times outside: On the water, Heat, Dry ground. Each is a fold with one
// line when shut, and opened: what it says, a ladder or scale, one chart, the reasons, and a way to turn it
// off. Lake ice is drawn the same way in lake-ice.js ----
const hourShort = h => (h % 24 == 12 ? 'noon' : h % 24 == 0 ? 'midnight' : hourLabel(h % 24, 1)),
  hourLong = h => (h % 24 == 12 ? 'noon' : h % 24 == 0 ? 'midnight' : hourLabel(h % 24)),
  inchesOfRain = v => (v < 0.05 ? 'no rain' : `${v.toFixed(1)} in of rain`),
  TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3.200L13 4.800"/></svg>';
const statusHead = (k, title, strong, small, bad) =>
  `<div class="jb icj">${statusIcon(k)}<span><b>${title}</b><strong${bad ? ' class="bad"' : ''}>${strong}</strong>` +
  `${small ? `<small>${small}</small>` : ''}</span></div>`;
const statusRung = (ok, name, also, right) =>
  `<div class="rg rg3 ${ok ? 'ok' : 'no'}"><i>${ok ? TICK : ''}</i><span><b>${name}</b><small>${also}</small></span><u>${right}</u></div>`;
// the way to turn a status off from where it shows. Two taps: the first says where it comes back
const statusOff = k =>
  `<p class="sto"><button type="button" class="lnk" data-do="statusoff" data-k="${k}">Turn this off</button></p>`;
function askStatusOff(button) {
  const k = button.dataset.k;
  button.parentElement.innerHTML =
    `Turn off ${statusName(k)}? It comes back in Settings, under The app’s own warnings. ` +
    `<span><button type="button" class="lnk" data-do="statusoff2" data-k="${k}">Turn off</button>` +
    `<button type="button" class="lnk" data-do="statuskeep" data-k="${k}">Keep it</button></span>`;
}
// a stretch of hours in words: "until 2p", "from 9p", "10a to 9p", "all day"
const stretchWords = (hours, s, say, all = 'all day') => {
  const from = hours[s[0]].h,
    to = hours[s[1] - 1].h + 1;
  return s[0] == 0 && s[1] == hours.length
    ? all
    : s[0] == 0
      ? `until ${say(to)}`
      : s[1] == hours.length
        ? `from ${say(from)}`
        : `${say(from)} to ${say(to)}`;
};

// ---- on the water ----
function onWaterWords(W) {
  const r = W.rungs[W.easiest],
    big = W.rungs[W.rungs.length - 1],
    day = W.tomorrow ? 'Tomorrow: ' : '',
    stormNow = W.hours[0].storm;
  return {
    bad: !r,
    title: r
      ? `${day}${r.good}${r.until == null ? ' all day' : ` until ${hourLong(r.until)}`}`
      : `${day}${stormNow ? 'Thunder: off the water' : 'Too windy for boats'}`,
    strong: r
      ? `Wind ${W.hours[0].wind} mph${W.tomorrow ? ' at first' : ' now'}, gusts to ${W.peak.gust} around ${hourLong(W.peak.h)}`
      : big.from != null
        ? `Calmer from ${hourLong(big.from)}`
        : `No calm stretch ${W.tomorrow ? 'tomorrow' : 'today'}`,
    small:
      W.storm && !stormNow
        ? `Thunder possible from ${hourLong(W.storm.from)}.`
        : W.cold
          ? `Cold water: about ${degreesText(W.water)} by estimate.`
          : '',
    line: r
      ? `${W.tomorrow ? 'tomorrow, ' : ''}${r.line} ${r.until == null ? 'all day' : `until ${hourShort(r.until)}`}`
      : `<b class="bad">${stormNow ? 'thunder, off the water' : `too windy${big.from != null ? ` until ${hourShort(big.from)}` : ''}`}</b>`
  };
}
function onWaterChart(W) {
  const wide = 332,
    tall = 104,
    step = (wide - 22) / W.hours.length,
    base = tall - 20,
    top = Math.max(24, ...W.hours.map(x => x.gust)),
    Y = v => base - (v / top) * (base - 18),
    storms = stretchesOf(W.hours, x => x.storm),
    at = h => W.hours.findIndex(x => x.h == h);
  return (
    `<svg class="stc" viewBox="0 0 ${wide} ${tall}" role="img" aria-label="Wind and gusts by the hour, ` +
    `${hourLong(W.hours[0].h)} to ${hourLong(W.hours[W.hours.length - 1].h + 1)}">` +
    storms
      .map(
        s =>
          `<rect class="thun" x="${(s[0] * step).toFixed(1)}" y="2" width="${((s[1] - s[0]) * step).toFixed(1)}" height="${base - 2}"/>`
      )
      .join('') +
    (storms.length
      ? `<text class="md" x="${(((storms[0][0] + storms[0][1]) / 2) * step).toFixed(1)}" y="13">thunder</text>`
      : '') +
    W.hours
      .map((x, i) => {
        const left = (i * step + 1.5).toFixed(1),
          across = (step - 3).toFixed(1);
        return (
          `<rect class="gu" x="${left}" y="${Y(x.gust).toFixed(1)}" width="${across}" height="${(base - Y(x.gust)).toFixed(1)}" rx="2"/>` +
          `<rect class="wi" x="${left}" y="${Y(x.wind).toFixed(1)}" width="${across}" height="${(base - Y(x.wind)).toFixed(1)}" rx="2"/>`
        );
      })
      .join('') +
    // the ladder's wind limits as lines. In a gale they crowd together, so only the highest is drawn
    ON_WATER_RUNGS.filter((r, n) => top <= 36 || n == ON_WATER_RUNGS.length - 1)
      .map(
        r =>
          `<path class="gd" d="M0 ${Y(r.wind).toFixed(1)}H${wide - 20}"/><text class="en" x="${wide}" y="${(Y(r.wind) + 4).toFixed(1)}">${r.wind}</text>`
      )
      .join('') +
    [W.hours[0].h, 12, 18]
      .filter((h, i) => !i || at(h) > 1)
      .map(
        (h, i) =>
          `<text class="${i ? 'md' : ''}" x="${(Math.max(0, at(h)) * step).toFixed(1)}" y="${tall - 5}">${hourShort(h)}</text>`
      )
      .join('') +
    `<text class="en" x="${wide - 20}" y="${tall - 5}">${hourShort(W.hours[W.hours.length - 1].h + 1)}</text></svg>`
  );
}
function drawOnWater(model) {
  const W = model.water;
  if (!W) return '';
  const say = onWaterWords(W),
    why = [
      `Gusts reach ${W.peak.gust} mph${W.peak.dir ? ` from the ${W.peak.dir}` : ''} around ${hourLong(W.peak.h)}.`,
      W.storm &&
        `Thunder${W.storm.pop != null ? `, ${W.storm.pop}% chance,` : ''} from ${hourLong(W.storm.from)} to ${hourLong(W.storm.to)}. Off the water at the first thunder.`,
      W.water != null &&
        (W.cold
          ? `Water is about ${degreesText(W.water)} by estimate: cold enough to take your breath. Wear the life jacket.`
          : `Water is about ${degreesText(W.water)} by estimate.`)
    ].filter(Boolean);
  return foldSec(
    'water',
    'On the water',
    `<div class="lig"><div>${statusHead('water', say.title, say.strong, say.small, say.bad)}<div class="lad">` +
      W.rungs
        .map(r =>
          statusRung(
            r.now,
            r.name,
            r.k == 'big' ? `wind under ${r.wind}, gusts under ${r.gust}` : `${r.also}: wind under ${r.wind}`,
            r.now
              ? r.until == null
                ? 'all day'
                : `until ${hourShort(r.until)}`
              : r.from != null
                ? `from ${hourShort(r.from)}`
                : W.tomorrow
                  ? 'not tomorrow'
                  : 'not today'
          )
        )
        .join('') +
      `</div></div><div><p class="lil">Wind (solid) and gusts (light)${W.tomorrow ? ' tomorrow' : ''}, in mph</p>${onWaterChart(W)}` +
      `<ul class="liw">${why.map(w => `<li>${w}</li>`).join('')}</ul></div></div>` +
      `<p class="cap">${ON_WATER_SMALL_PRINT}</p>${statusOff('water')}`,
    say.line
  );
}

// ---- heat ----
function heatWords(T) {
  const long = stretchWords(T.hours, T.worst, hourLong, 'all day and night'),
    short = stretchWords(T.hours, T.worst, hourShort, 'all day'),
    c = T.cool;
  return {
    title: `${T.bad ? 'Dangerous heat' : 'Hot'}, ${long}`,
    strong: `Feels like ${degreesText(T.top)} at ${hourLong(T.peak.h)}`,
    small: c
      ? `Best hours outside: ${c[0] == 0 ? `before ${hourLong(T.hours[c[1] - 1].h + 1)}` : c[1] == T.hours.length || T.hours[c[1] - 1].h + 1 == HEAT.wakeTo ? `after ${hourLong(T.hours[c[0]].h)}` : `${hourLong(T.hours[c[0]].h)} to ${hourLong(T.hours[c[1] - 1].h + 1)}`}.`
      : 'No cool hours in the next day.',
    line: T.bad ? `<b class="bad">dangerous ${short}</b>` : `hot ${short}`
  };
}
function heatChart(T) {
  const wide = 332,
    tall = 96,
    step = wide / T.hours.length,
    base = tall - 20,
    low = Math.min(70, lowest(T.hours.map(x => x.f)) - 4),
    Y = v => base - ((v - low) / (Math.max(T.top, 100) + 4 - low)) * (base - 14),
    levelOf = f => HEAT_LEVELS.reduce((a, L, i) => (f >= L.from ? i : a), -1),
    line = HEAT_LEVELS[Math.max(T.at, 1)].from,
    peak = T.hours.indexOf(T.peak);
  return (
    `<svg class="stc" viewBox="0 0 ${wide} ${tall}" role="img" aria-label="Feels like, hour by hour, next ${T.hours.length} hours">` +
    T.hours
      .map(
        (x, i) =>
          `<rect class="h${levelOf(x.f)}" x="${(i * step + 1).toFixed(1)}" y="${Y(x.f).toFixed(1)}" width="${(step - 2).toFixed(1)}" height="${(base - Y(x.f)).toFixed(1)}" rx="2"/>`
      )
      .join('') +
    `<path class="gd" d="M0 ${Y(line).toFixed(1)}H${wide}"/><text class="${peak < 3 ? '' : 'md'}" x="${peak < 3 ? 2 : Math.min(wide - 14, (peak + 0.5) * step).toFixed(1)}" ` +
    `y="${(Y(T.top) - 4).toFixed(1)}"><tspan class="hl">${degreesText(T.top)}</tspan></text>` +
    (peak > 5 ? `<text x="2" y="${(Y(line) - 4).toFixed(1)}">${degreesText(line)}</text>` : '') +
    T.hours
      .map((x, i) =>
        x.h % 6 == 0 && i > 0 && i < T.hours.length - 1
          ? `<text class="md" x="${(i * step).toFixed(1)}" y="${tall - 5}">${hourShort(x.h)}</text>`
          : ''
      )
      .join('') +
    `<text x="0" y="${tall - 5}">${T.hours[1].h % 6 == 0 || T.hours[0].h % 6 == 0 ? '' : 'now'}</text></svg>`
  );
}
function drawHeat(model) {
  const T = model.hot;
  if (!T) return '';
  const say = heatWords(T),
    sun = SHOW_CELSIUS ? Math.round(HEAT.sunAdds / 1.8) : HEAT.sunAdds,
    why = [
      T.night != null &&
        (T.night >= HEAT.warmNight
          ? `The night only cools to ${degreesText(T.night)}, so there is little relief.`
          : `It cools to ${degreesText(T.night)} overnight.`),
      `In full sun it can feel up to ${sun}° hotter than these numbers.`,
      T.next != null && `Tomorrow peaks at ${degreesText(T.next)}.`
    ].filter(Boolean);
  return foldSec(
    'hot',
    'Heat',
    `<div class="lig"><div>${statusHead('hot', say.title, say.strong, say.small, T.bad)}<div class="lad">` +
      T.levels
        .map((L, i) =>
          statusRung(
            L.spans.length > 0,
            L.name,
            `${i == HEAT_LEVELS.length - 1 ? `over ${degreesText(L.from)}` : `${i ? '' : 'feels like '}${degreesText(L.from).replace('°', '')} to ${degreesText(HEAT_LEVELS[i + 1].from)}`}: ${L.says}`,
            L.spans.length
              ? L.spans
                  .slice(0, 2)
                  .map(s => stretchWords(T.hours, s, hourShort))
                  .join(', ')
              : 'not today'
          )
        )
        .join('') +
      `</div></div><div><p class="lil">Feels like, hour by hour from now</p>${heatChart(T)}` +
      `<ul class="liw">${why.map(w => `<li>${w}</li>`).join('')}</ul></div></div>` +
      `<p class="cap">${HEAT_SMALL_PRINT}</p>${statusOff('hot')}`,
    say.line
  );
}

// ---- dry ground ----
function dryGroundWords(G) {
  const step = DRY_GROUND_STEPS.find(s => s.k == G.step),
    wet = G.step == 'soaked',
    since =
      G.soakAgo == null
        ? 'no soaking rain lately'
        : `${G.soakAgo} day${G.soakAgo == 1 ? '' : 's'} since a soaking`;
  return {
    title: step.title,
    strong: wet
      ? `${capitalizeFirst(inchesOfRain(G.rain3))} in the last 3 days`
      : `${capitalizeFirst(inchesOfRain(G.rainBack))} in the last 3 weeks`,
    small: wet
      ? 'It can take little more: new rain runs off or stands.'
      : `A lawn would use about ${G.dryingWeek.toFixed(1)} in this week. ${capitalizeFirst(inchesOfRain(G.rainWeek)).replace(' of rain', '')} fell.`,
    line: wet
      ? `soaked after ${G.rain3.toFixed(1)} in of rain`
      : `${G.step == 'hard' ? 'hard' : step.name.toLowerCase()}, ${since}`
  };
}
function dryGroundChart(G) {
  const wide = 332,
    tall = 96,
    step = wide / G.shown.length,
    zero = 50,
    up = 34 / Math.max(0.6, ...G.shown.map(x => x.rain)),
    down = 24 / Math.max(0.25, ...G.shown.map(x => x.et0)),
    most = G.shown.reduce((a, x) => (x.rain > a.rain ? x : a)),
    at = G.shown.indexOf(most),
    mid = G.shown[G.shown.length >> 1];
  return (
    `<svg class="stc" viewBox="0 0 ${wide} ${tall}" role="img" aria-label="Rain and drying, last ${G.shown.length} days">` +
    G.shown
      .map((x, i) => {
        const left = (i * step + 1).toFixed(1),
          across = (step - 2).toFixed(1);
        return (
          (x.rain >= 0.005
            ? `<rect class="rn" x="${left}" y="${(zero - Math.max(1.5, x.rain * up)).toFixed(1)}" width="${across}" height="${Math.max(1.5, x.rain * up).toFixed(1)}" rx="1.5"/>`
            : '') +
          (x.et0 >= 0.005
            ? `<rect class="ev" x="${left}" y="${zero + 1}" width="${across}" height="${Math.max(1, x.et0 * down).toFixed(1)}" rx="1.5"/>`
            : '')
        );
      })
      .join('') +
    `<path class="gd" d="M0 ${zero}H${wide}"/>` +
    (most.rain >= 0.1
      ? `<text class="${at < 4 ? '' : at > G.shown.length - 5 ? 'en' : 'md'}" x="${at < 4 ? 0 : at > G.shown.length - 5 ? wide : ((at + 0.5) * step).toFixed(1)}" y="${(zero - most.rain * up - 4).toFixed(1)}"><tspan class="hl">${most.rain.toFixed(1)} in</tspan></text>`
      : '') +
    `<text x="0" y="${tall - 4}">${lakeDate(G.shown[0].d)}</text><text class="md" x="${wide / 2}" y="${tall - 4}">${lakeDate(mid.d)}</text>` +
    `<text class="en" x="${wide}" y="${tall - 4}">today</text></svg>`
  );
}
function drawDryGround(model) {
  const G = model.dry;
  if (!G || !G.tell) return '';
  const say = dryGroundWords(G),
    dry = G.step != 'soaked',
    why = [
      G.soakAgo == null
        ? `No soaking rain (half an inch or more in a day) in the last ${LAKE_ICE.daysBack} days.`
        : `Last soaking rain (half an inch or more in a day): ${G.soakAgo == 0 ? 'today' : `${G.soakAgo} day${G.soakAgo == 1 ? '' : 's'} ago`}.`,
      dry &&
        G.ahead &&
        `${dayNameOf(G.ahead.d)}: about ${G.ahead.rain.toFixed(1)} in of rain. On ground this dry, the first of it tends to run off.`,
      dry && !G.ahead && 'No soaking rain in the week ahead.',
      dry && 'Lawns and gardens want about an inch a week.'
    ].filter(Boolean);
  return foldSec(
    'dry',
    'Dry ground',
    `<div class="lig"><div>${statusHead('dry', say.title, say.strong, say.small)}<div class="stsc">` +
      DRY_GROUND_STEPS.map(s => `<span${s.k == G.step ? ' class="on"' : ''}>${s.name}</span>`).join('') +
      `</div></div><div><p class="lil">Rain (blue, up) and drying (orange, down), last ${G.shown.length} days</p>${dryGroundChart(G)}` +
      `<ul class="liw">${why.map(w => `<li>${w}</li>`).join('')}</ul></div></div>` +
      `<p class="cap">${DRY_GROUND_SMALL_PRINT}</p>${statusOff('dry')}`,
    say.line
  );
}
