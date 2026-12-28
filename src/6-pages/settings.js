const pick = (k, v, L, n) =>
  `<div class="sg" role="group" aria-label="${n}">${L.map(([a, t]) => `<button data-set="${k}" data-v="${a}" class="${v == a ? 'on' : ''}" aria-pressed="${v == a}">${t}</button>`).join('')}</div>`;
const sw_ = (k, v, t) =>
  `<button class="tg" role="switch" aria-checked="${!!v}" data-sw="${k}"><span>${t}</span><i></i></button>`;
const fold = (k, t, sum, body) =>
  `<details class="fold" data-k="${k}"><summary><h3>${t}<span>${sum}</span></h3></summary>${body}</details>`;
// ---- the end of each band editor: a small Reset beside a wide Done. Reset is off while the bands are the defaults, and takes two taps:
// the first turns it red and pops up a warning, the second, within the warning's time, puts the defaults back. A tap anywhere else calls it off ----
const bandEnd = (k, own) =>
  `<div class="fin"><button class="rs" data-reset="${k}" aria-label="Reset to the default bands"${own ? '' : ' disabled'}>Reset</button><button class="wide dn" data-do="${k == 't' ? 'band' : k}Ed">Done</button></div>`;
let armT = 0;
const disarm = () => {
  clearTimeout(armT);
  document.querySelectorAll('.rs.sure').forEach(x => {
    x.classList.remove('sure');
    x.setAttribute('aria-label', 'Reset to the default bands');
  });
};
function resetTap(b) {
  if (b.classList.contains('sure')) {
    disarm();
    document.querySelectorAll('.toast').forEach(x => x.remove());
    if (b.dataset.reset == 't') setBands(null);
    else setSteps(b.dataset.reset, null);
    return;
  }
  disarm();
  b.classList.add('sure');
  b.setAttribute('aria-label', 'Tap again to reset the bands');
  toast('Reset bands? Your own bands will be removed. Tap Reset again.');
  armT = setTimeout(disarm, TOAST);
}
// ---- temperature bands: the words, colors and starting degrees. The defaults until you change them ----
let bandEd = false;
function bandFold() {
  const B = tempBandsInWholeDegrees(),
    n = B.length;
  if (!bandEd)
    return `<p>${S.bands ? 'Your own bands.' : 'The default bands.'}</p><div class="bands">${B.map((b, i) => `<span style="background:${b[2]};color:${inkOnColor(b[2])}"><b>${b[1]}</b>${i ? degreesText(b[0], '°+') : shownDegrees(B[1][0]) - 1 + '° or less'}</span>`).join('')}</div><button class="wide" data-do="bandEd">Change the bands</button>`;
  return `<p>Tap a color or a word to change it. The number is the degree ${SHOW_CELSIUS ? 'Celsius ' : ''}where that band starts.</p>${B.map((b, i) => `<div class="be"><input type="color" value="${b[2]}" data-b="${i}" data-f="2" aria-label="Color for ${b[1]}"><input class="bw" value="${b[1]}" maxlength="14" data-b="${i}" data-f="1" aria-label="Word for band ${i + 1}" autocomplete="off">${i ? `<button data-bs="${i}" data-by="-1" aria-label="Start ${b[1]} one degree lower">−</button><input class="bn" type="number" value="${shownDegrees(b[0])}" data-b="${i}" data-f="0" aria-label="${b[1]} starts at"><button data-bs="${i}" data-by="1" aria-label="Start ${b[1]} one degree higher">+</button>` : `<em>${shownDegrees(B[1][0]) - 1}° or less</em>`}<button class="bx" data-bx="${i}" aria-label="Remove ${b[1]}"${n < 3 ? ' disabled' : ''}>${I.x}</button></div>`).join('')}
  ${n < 12 ? '<button class="wide" data-do="bandAdd">Add a band</button>' : ''}${bandEnd('t', !!S.bands)}`;
}
// ---- wind and cloud bands: four steps each. Only the numbers where the steps start can change; the defaults until you change them ----
let stepEd = '';
const STEP = {
  w: {
    u: ' mph',
    hi: 99,
    base: DEFAULT_WIND_STARTS,
    cur: () => WIND_STARTS,
    own: () => !!S.wb,
    put: v => {
      S.wb = v;
      WIND_STARTS = v || DEFAULT_WIND_STARTS;
    },
    say: 'The wind ring of the 24-hour clock darkens at each step, and two arrows show over the first number.',
    what: 'in miles an hour',
    bg: [
      'var(--soft)',
      'var(--windbg)',
      'color-mix(in srgb,var(--wind) 32%,var(--bg))',
      'color-mix(in srgb,var(--wind) 55%,var(--bg))'
    ],
    lab: (i, B) => arrowI('W', i ? B[i - 1] + 1 : 0, 18)
  },
  s: {
    u: '%',
    hi: 100,
    base: DEFAULT_CLOUD_STARTS,
    cur: () => CLOUD_STARTS,
    own: () => !!S.sb,
    put: v => {
      S.sb = v;
      CLOUD_STARTS = v || DEFAULT_CLOUD_STARTS;
    },
    say: 'The cloud ring of the clock, every sky icon and its word follow these.',
    what: 'in percent of the sky covered',
    bg: [0, 1, 2, 3].map(i => `var(--s${i})`),
    lab: (i, B) => skyI(i ? B[i - 1] : 0, false, 20) + `<b>${CLOUD_WORDS[i]}</b>`
  }
};
function stepFold(k) {
  const T = STEP[k],
    B = T.cur(),
    rng = i =>
      i == 0
        ? `under ${B[0]}${T.u}`
        : i == 3
          ? k == 's'
            ? `${B[2]}%+`
            : `${B[2]}+ mph`
          : B[i] - 1 > B[i - 1]
            ? `${B[i - 1]} to ${B[i] - 1}${T.u}`
            : `${B[i - 1]}${T.u}`;
  if (stepEd != k)
    return `<p>${T.say} ${T.own() ? 'Your own bands.' : 'The default bands.'}</p><div class="bands stp">${[0, 1, 2, 3].map(i => `<span style="background:${T.bg[i]}"><u>${T.lab(i, B)}</u><i>${rng(i)}</i></span>`).join('')}</div><button class="wide" data-do="${k}Ed">Change the bands</button>`;
  return `<p>The number is where that step starts, ${T.what}.</p>${[0, 1, 2, 3].map(i => `<div class="be"><span class="sw" style="background:${T.bg[i]}">${T.lab(i, B)}</span>${i ? `<button data-st="${k}${i - 1}" data-by="-1" aria-label="Start step ${i + 1} one lower">−</button><input class="bn" type="number" inputmode="numeric" value="${B[i - 1]}" data-sn="${k}${i - 1}" aria-label="Step ${i + 1} starts at"><button data-st="${k}${i - 1}" data-by="1" aria-label="Start step ${i + 1} one higher">+</button><em class="un">${T.u.trim()}</em>` : `<em>under ${B[0]}${T.u}</em>`}</div>`).join('')}
  ${bandEnd(k, T.own())}`;
}
// keeps a new set of starts, or the defaults for null or for a set the same as the defaults
function setSteps(k, a) {
  const T = STEP[k],
    c = a && cleanBandStarts(a, T.hi);
  if (a && !c) return;
  T.put(c && String(c) != String(T.base) ? c : null);
  save();
  tourHtml = '';
  draw();
  paint();
}
// one start moves to v, kept between its neighbors so the steps stay in order
function stepTo(k, i, v) {
  const T = STEP[k],
    B = T.cur().slice(),
    lo = i ? B[i - 1] + 1 : 1,
    hi = i < 2 ? B[i + 1] - 1 : T.hi;
  if (!Number.isFinite(v) || lo > hi) return paint();
  B[i] = Math.min(hi, Math.max(lo, Math.round(v)));
  setSteps(k, B);
}
function setBands(B) {
  const c = B && cleanTempBands(B);
  if (B && !c) return;
  S.bands = c;
  TEMP_BANDS = c || DEFAULT_TEMP_BANDS;
  save();
  draw();
  paint();
}
function bandChange(e) {
  const i = +e.dataset.b,
    f = +e.dataset.f,
    B = tempBandsInWholeDegrees();
  if (f == 0) {
    const lo = i > 1 ? shownDegrees(B[i - 1][0]) + 1 : shownDegrees(-60),
      hi = i < B.length - 1 ? shownDegrees(B[i + 1][0]) - 1 : shownDegrees(130),
      v = Math.min(hi, Math.max(lo, Math.round(+e.value)));
    if (e.value.trim() !== '' && Number.isFinite(v) && lo <= hi && v != shownDegrees(B[i][0]))
      B[i][0] = lowestDegreeShownAs(v);
  } else if (String(e.value).trim()) B[i][f] = e.value;
  setBands(B);
}
const bandStep = (i, by) => {
  const B = tempBandsInWholeDegrees(),
    v = shownDegrees(B[i][0]) + by;
  if (
    v > (i > 1 ? shownDegrees(B[i - 1][0]) : shownDegrees(-60) - 1) &&
    v < (i < B.length - 1 ? shownDegrees(B[i + 1][0]) : shownDegrees(130) + 1)
  ) {
    B[i][0] = lowestDegreeShownAs(v);
    setBands(B);
  } else
    toast(
      by > 0
        ? `${B[i + 1] ? B[i + 1][1] + ' starts there' : 'That’s as high as it goes'}`
        : `${i > 1 ? B[i - 1][1] + ' starts there' : 'That’s as low as it goes'}`
    );
};
function bandAdd() {
  const B = tempBandsInWholeDegrees(),
    l = B[B.length - 1];
  if (l[0] > 125) {
    toast('There’s no room above the last band');
    return;
  }
  B.push([Math.min(l[0] + 10, 130), 'New band', '#8e44ad']);
  setBands(B);
  const w = dlg().querySelectorAll('.bw');
  w[w.length - 1].select();
}
function bandDrop(i) {
  const B = tempBandsInWholeDegrees();
  B.splice(i, 1);
  B[0][0] = -99;
  setBands(B);
}
// ---- activities: which ones to look for, and the limits each one has to meet ----
let actEd = '';
const ownRow = (j, x) =>
  `<div class="ar1">${sw_((j ? 'job:' : 'act:') + x.k, !(j ? S.job : S.act).off.includes(x.k), icoI(x.ic, 24) + x.n)}<button class="lm" data-own="edit:${j}${x.k}" aria-label="Change ${x.n}">Change</button></div>`;
const limShow = (f, v) => (LIM[f][1] == '°' ? shownDegrees(v) : v),
  limUnit = f => (LIM[f][1] == '°' ? degreeSign() : LIM[f][1]);
function limRow(k, f, v) {
  const two = Array.isArray(v),
    [t] = LIM[f],
    n = (i, x) =>
      `<input type="number" inputmode="numeric" value="${limShow(f, x)}" data-lim="${k}.${f}.${i}" aria-label="${t}${two ? (i ? ', most' : ', least') : ''}">`;
  return `<div class="lmr"><span>${k == 'ski' && f == 'p' ? 'Chance of rain up to' : t}</span>${two ? `${n(0, v[0])}<em>to</em>${n(1, v[1])}` : n(0, v)}<u>${limUnit(f)}</u></div>`;
}
function actFold() {
  const all = sw_('acts', S.act.show, '<b>Show activity icons</b>');
  if (!S.act.show)
    return all + '<p>Off on every screen. Your choices and limits are kept for when you turn it back on.</p>';
  return `${all}${sw_('g7', S.act7, 'Icons on the 7 days table')}<p>Icons show on 24 hours, 5 days, 7 days and My page when the weather suits them. Tap Limits to change what counts as good.</p>${ownBar(0)}${ownList(
    0,
    ACT.filter(a => a.own)
      .map(a => ownRow(0, a))
      .join('')
  )}${ACT.filter(a => !a.own)
    .map(a => {
      const r = rules(S.act, a.k),
        open = actEd == a.k,
        own = !!S.act.lim[a.k];
      return `<div class="ar1" data-row="${a.k}">${sw_('act:' + a.k, !S.act.off.includes(a.k), `${actI(a, 24)}${a.n}`)}<button class="lm" data-lims="${a.k}" aria-expanded="${open}" aria-label="Limits for ${a.n}">Limits</button></div>${
        open
          ? `<div class="lims">${Object.keys(LIM)
              .filter(f => a[f] != null)
              .map(f => limRow(a.k, f, r[f]))
              .join(
                ''
              )}${a.when ? `<p>${a.when}</p>` : ''}${a.k == 'ski' && M ? `<p id="sn">${snowSay(M.gnd, nowMs(), r.back)}</p>` : ''}${a.no ? `<p>${a.no}</p>` : ''}<button class="wide" data-limr="${a.k}"${own ? '' : ' hidden'}>Put back the starting limits</button></div>`
          : ''
      }`;
    })
    .join('')}
  <div class="lmr all"><span>Air quality up to, for all of them</span><input type="number" inputmode="numeric" value="${S.act.air}" data-lim="air" aria-label="Air quality up to, for all of them"></div><p>All but stargazing need daylight, and thunderstorms or an official storm warning rule everything out.</p>`;
}
// a typed limit is kept within reason, and the two ends of a range can't cross. The sheet isn't drawn again, so moving from box to box is smooth
function limChange(e) {
  const [k, f, i] = e.dataset.lim.split('.'),
    raw = e.value.trim() === '' ? NaN : Math.round(+e.value);
  if (k == 'air') {
    if (Number.isFinite(raw)) S.act = { ...S.act, air: Math.min(500, Math.max(0, raw)) };
    e.value = S.act.air;
  } else {
    const r = rules(S.act, k),
      two = Array.isArray(r[f]),
      was = two ? r[f][i] : r[f];
    let v = was;
    if (Number.isFinite(raw) && raw != limShow(f, was)) {
      v =
        LIM[f][1] == '°'
          ? i == 1 || f == 'dew'
            ? lowestDegreeShownAs(raw + 1) - 1
            : lowestDegreeShownAs(raw)
          : raw;
      v = Math.min(LIM[f][3], Math.max(LIM[f][2], v));
      if (two) v = i == 0 ? Math.min(v, r[f][1]) : Math.max(v, r[f][0]);
    }
    S.act = cleanAct({
      ...S.act,
      lim: { ...S.act.lim, [k]: { ...S.act.lim[k], [f]: two ? r[f].map((x, j) => (j == i ? v : x)) : v } }
    });
    e.value = limShow(f, v);
    const b = e.closest('.lims').querySelector('[data-limr]');
    if (b) b.hidden = !S.act.lim[k];
  }
  save();
  draw();
}
// ---- editing a page: switches for its parts and, on My page, their order ----
let SH = 'set';
function editSheet(p) {
  const my = p == MY_PAGE_TAB,
    L = my ? S.ord.map(k => PARTS.find(x => x[0] == k)) : partsOf(p),
    has = my ? onMy : on,
    n = shape() == 'desk' && p < 3 ? 'Forecast' : TAB_NAMES[p];
  return `<div class="sheet"><h2>Edit ${n}<button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2><p class="cap up">${my ? 'Turn parts on or off. To move one, drag its two lines or tap the arrow.' : 'Turn parts of this page on or off. My page keeps its own list.'}</p>
  <div class="el">${L.map(([k, t], i) => `<div class="er" data-id="${k}">${my ? `<button class="gr" data-grip="${k}" aria-label="Drag ${t}">${I.gr}</button><button class="mv" data-up="${k}" aria-label="Move ${t} up"${i ? '' : ' disabled'}>${I.up}</button>` : ''}${sw_((my ? 'my:' : 'at:') + k, has(k), t)}</div>`).join('')}</div>
  ${my && !S.first ? `<div class="fold">${sw_('home', S.home, 'Open the app on My page')}</div>` : ''}<button class="wide" data-do="partReset">${my ? 'Put back the usual order' : 'Show everything'}</button><button class="wide dn" data-do="close">Done</button></div>`;
}
// ---- jobs around the house: which ones, from what limit, and ticking them off ----
const doneNow = () => {
    const p = id(here()) + '|',
      o = {};
    for (const k in S.done) if (k.startsWith(p)) o[k.slice(p.length)] = S.done[k];
    return o;
  },
  houseNow = () => house(M, S.job, doneNow(), S.undo && S.undo.p == id(here()) ? S.undo.t : '');
function tickOff(k) {
  const p = id(here()) + '|',
    ms = nowMs();
  if (k == 'undo') {
    if (S.undo) {
      S.done = { ...S.done };
      if (S.undo.was) S.done[p + S.undo.k] = S.undo.was;
      else delete S.done[p + S.undo.k];
      S.undo = null;
    }
  } else {
    const j = jobsLeft(M, S.job, doneNow()).find(j => j.k == k);
    if (!j) return;
    S.undo = { p: id(here()), k, t: j.t, was: S.done[p + k] };
    S.done = Object.fromEntries(Object.entries(S.done).filter(([, v]) => v > ms - 864e5));
    S.done[p + k] = jobUntil(j, ms);
  }
  save();
  draw();
}
const jobFold = () => {
  const all = sw_('jobs', S.job.show, '<b>Show house and yard jobs</b>');
  if (!S.job.show)
    return all + '<p>Off on every screen. Your choices and limits are kept for when you turn it back on.</p>';
  return `${all}<p>They show on 24 hours and My page when the weather calls for them.</p>${ownBar(1)}${ownList(
    1,
    JOBS.filter(j => j.own)
      .map(j => ownRow(1, j))
      .join('')
  )}${JOBS.filter(j => !j.own)
    .map(j => `<div class="ar1">${sw_('job:' + j.k, !S.job.off.includes(j.k), `${jobI(j, 24)}${j.n}`)}</div>`)
    .join('')}${Object.keys(JLIM)
    .map(f => {
      const [t, u] = JLIM[f],
        v = jobLim(S.job, f);
      return `<div class="lmr"><span>${t}</span><input type="number" inputmode="decimal" step="any" value="${u == '°' ? shownDegrees(v) : v}" data-jlim="${f}" aria-label="${t}"><u>${u == '°' ? degreeSign() : u}</u></div>`;
    })
    .join('')}`;
};
function jobChange(e) {
  const f = e.dataset.jlim,
    deg = JLIM[f][1] == '°',
    raw = e.value.trim() === '' ? NaN : +e.value,
    was = jobLim(S.job, f);
  if (Number.isFinite(raw) && raw != (deg ? shownDegrees(was) : was))
    S.job = cleanJob({
      ...S.job,
      lim: { ...S.job.lim, [f]: deg ? lowestDegreeShownAs(Math.round(raw) + 1) - 1 : raw }
    });
  const v = jobLim(S.job, f);
  e.value = deg ? shownDegrees(v) : v;
  save();
  draw();
}
function about(p) {
  const L = (
      p == MY_PAGE_TAB
        ? S.ord.filter(onMy)
        : partsOf(p < 3 && shape() == 'desk' ? 0 : p)
            .map(x => x[0])
            .filter(on)
    )
      .filter(k => k != 'jobs' || S.job.show)
      .flatMap((k, i, A) => (k == PARTS_CORRECTED_BY_READINGS.find(x => A.includes(x)) ? [k, 'adj'] : [k])),
    q = dlg();
  SH = 'info';
  q.setAttribute('aria-label', 'About this page');
  q.innerHTML = aboutSheet(M, L, {
    act: S.act,
    act7: S.act7,
    icons: actsOn(S.act).length > 0,
    off: alerts().filter(a => !a.air).length,
    airW: alerts().some(a => a.air && !a.ice),
    iceW: alerts().some(a => a.ice)
  });
  if (!q.open) q.showModal();
  q.querySelector('.sheet').scrollTop = 0;
}
function sheet(msg = '') {
  return `<div class="sheet"><h2>Settings<button class="ib" data-do="close" aria-label="Close settings">${I.x}</button></h2>
  <div class="fold"><h3>Places</h3>${S.places.map((p, i) => `<div class="pl2${i == S.at ? ' on' : ''}"><button data-place="${i}"><b>${p.me ? I.pin : ''}${esc(p.name || p.zip || 'Your location')}</b><span>${p.me ? 'My location' : esc(p.zip || '')}</span></button>${S.places.length > 1 ? `<button class="rm" data-rm="${i}" aria-label="Remove ${esc(p.name || p.zip || 'your location')}">Remove</button>` : ''}</div>`).join('')}
  ${FORM}${LOC}<div class="msg" role="status">${msg}</div></div>
  <div class="fold"><h3>Temperature</h3>${sw_('c', S.c, 'Show in Celsius')}</div>
  <div class="fold"><h3>Light or dark</h3>${pick(
    'look',
    S.look,
    [
      ['auto', 'Automatic'],
      ['light', 'Light'],
      ['dark', 'Dark']
    ],
    'Light or dark'
  )}<p>${S.look == 'auto' ? 'Automatic follows your device.' : 'Stays this way, whatever your device does.'}</p></div>
  ${fold('amt', 'Rain and snow amounts', S.amt.rain && S.amt.snow ? 'Both' : S.amt.rain ? 'Rain' : S.amt.snow ? 'Snow' : 'Off', `<p>Inches for each day, and bars for the next ${HOURS_AHEAD} hours. Each one shows only when some is coming, so summer has rain and winter has mostly snow.</p>${sw_('rain', S.amt.rain, 'Inches of rain')}${sw_('snow', S.amt.snow, 'Inches of snow')}`)}
  ${fold('act', 'Activities', S.act.show ? `${ACT.length - S.act.off.length} of ${ACT.length} on` : 'All off', actFold())}
  ${fold('jobs', 'House and yard jobs', S.job.show ? `${JOBS.length - S.job.off.length} of ${JOBS.length} on` : 'All off', jobFold())}
  ${fold('warn', 'The app’s own warnings', S.warn.ice && S.warn.air ? 'Both' : S.warn.ice ? 'Ice' : S.warn.air ? 'Air' : 'Off', `<p>Official warnings always show, and always come first. These two are the app’s own, worked out from the forecast.</p>${sw_('w:ice', S.warn.ice, 'Possible ice')}<p>For the next 2 days: rain, or a thaw with snow around, and then ${degreesText(32)} or colder within 12 hours. It can’t see the ground, so no ice warning doesn’t mean the ground is clear.</p>${sw_('w:air', S.warn.air, 'Unhealthy air')}<p>When the air quality index is over 100 in the next ${HOURS_AHEAD} hours.</p>`)}
  ${fold('feels', 'How “feels like” works', 'Wind, sun, humidity', `<p>The big temperatures are weather.gov’s own. “Feels like” is worked out here.</p><p><b>Wind:</b> the wind chill chart up to ${degreesText(50)}, easing to ${SHOW_CELSIUS ? 'about 2' : 3}° off by ${degreesText(80)} in wind over 7 mph.</p><p><b>Sun:</b> over freezing, daytime sun adds up to ${SHOW_CELSIUS ? 'about 3' : 5}°, less with more cloud.</p><p><b>Humidity:</b> counts a little more with each degree over ${degreesText(50)}. From ${degreesText(80)} it is the official heat index.</p>`)}
  ${fold('bands', 'Temperature words and colors', S.bands ? 'Changed' : 'Default', bandFold())}
  ${fold('wbands', 'Wind bands', S.wb ? 'Changed' : 'Default', stepFold('w'))}
  ${fold('sbands', 'Cloud cover bands', S.sb ? 'Changed' : 'Default', stepFold('s'))}
  ${fold(
    'tabs',
    'Tabs and pages',
    S.noTab.length ? `${6 - S.noTab.length} of 6 showing` : 'All showing',
    `${sw_('first', S.first, 'My page as the first tab')}${sw_('ed', S.ed, 'Edit buttons on the pages')}<p>${S.first ? 'The app opens on My page. ' : ''}${S.ed ? 'Hold an edit button for 2 seconds to use it.' : 'With the buttons hidden, tap Edit here instead.'}</p><p>Turn off a tab you don’t use, or tap Edit to choose what it holds.</p>${tabOrder()
      .map(
        i =>
          `<div class="ar1">${sw_('tab:' + i, !S.noTab.includes(i), TAB_NAMES[i])}${partsOf(i).length > 1 ? `<button class="lm" data-edit="${i}" aria-label="Edit ${TAB_NAMES[i]}">Edit</button>` : ''}</div>`
      )
      .join('')}`
  )}
  ${aboutRow()}${fullRow()}
  <div class="fold"><p>Forecast from weather.gov, the National Weather Service. Air quality is the Copernicus (CAMS) forecast from <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, one number for each area about 28 miles wide, so it can miss smoke from something close by. Snow on the ground comes from the Regional Climate Centers’ weather stations and Open-Meteo. Air pressure ahead and cloud heights come from NOAA’s computer models, through Open-Meteo (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>). UV is from the Copernicus (CAMS) forecast too. Normals and records come from the Regional Climate Centers. Fronts, severe storm risk and the satellite picture are NOAA’s. Radar pictures and airport readings, the ones behind the big number too, come from Iowa State University and weather.gov, and the star map from d3-celestial. The i on each page lists the sources for that page. This device remembers your places.</p></div></div>`;
}
function fullRow() {
  if (SNAP) return '';
  const row = (sum, more) => `<div class="fold"><h3>Full screen<span>${sum}</span></h3>${more}</div>`;
  if (home()) return row('On', '<p>You opened it from your home screen, so it already fills the screen.</p>');
  if (canFull())
    return row(
      S.full ? 'On, from your first tap' : 'Off when the app opens',
      `<button class="wide" data-do="full">${isFull() ? 'Leave full screen' : 'Go full screen'}</button>`
    );
  return row(
    'From your home screen',
    '<p>In Safari, tap Share, then Add to Home Screen. Opened from that icon, it has no browser bars.</p>'
  );
}
