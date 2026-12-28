const tabOrder = () => (state.first ? [MY_PAGE_TAB, 0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, MY_PAGE_TAB]);
// My page can come first
const tabsShown = () => tabOrder().filter(i => !state.noTab.includes(i));
// a part that can't be drawn says so in its own place, and never stops the rest of the app
const drawSafely = (f, ...a) => {
  try {
    return f(...a);
  } catch (e) {
    console.error(e);
    return '<section class="oops"><p class="cap">This part can’t be drawn right now.</p></section>';
  }
};
// the parts one page can hold. On a computer the three forecast tabs are one page
const partsOf = p =>
  PARTS.filter(x => p == MY_PAGE_TAB || x[2] == p || (p < 3 && x[2] < 3 && screenShape() == 'desk'));
const editIcon = p =>
    state.ed
      ? `<button class="ed edi" data-edit="${p}" aria-label="Hold to edit this page"><span>${UI_ICONS.ed}</span></button>`
      : '',
  editButton = p => (state.ed ? holdBtn(p) : ''),
  holdBtn = p =>
    `<button class="ed" data-edit="${p}"><span>${UI_ICONS.ed}Hold to edit this page</span></button>`,
  emptyPageNote = p => `<p class="bare">Every part of this page is turned off.</p>${holdBtn(p)}`;
function myPage(L, o) {
  const B = [];
  for (const k of state.ord.filter(partOnMyPage)) {
    const l = B[B.length - 1];
    if (l && [CHART_KEYS, MOON_PART_KEYS].some(G => G.includes(k) && G.includes(l[0]))) l.push(k);
    else B.push([k]);
  }
  const n = L == 'desk' ? 3 : L == 'side' ? 2 : 1,
    cw =
      L == 'phone'
        ? 0
        : Math.floor(
            (L == 'desk' ? Math.min(SCREEN.W, 1440) - 68 - 2 * 36 : SCREEN.W - 66 - 20 - 24 - 22) / n
          );
  const D = {
    doing: () => {
      const g = drawBestTimesAhead(shownModel, state.act);
      return g && `<section class="gds">${g}</section>`;
    },
    jobs: () => {
      const g = houseNow();
      return g && `<section class="gds">${g}</section>`;
    },
    wheel: () => `<section><h2>Next 24 hours</h2>${o.W}</section>`,
    today: () => drawToday(shownModel),
    five: () => drawFiveDays(shownModel, drawSafely(dayIcons, shownModel, state.act)),
    seven: () => drawSevenDays(shownModel, state.act7 && drawSafely(weekIcons, shownModel, state.act)),
    heat: () => drawHeatmaps(shownModel),
    radar: () => drawRadar(L, cw),
    sky: () => o.row('sky'),
    clouds: () => o.row('clouds'),
    ...Object.fromEntries(
      [
        ['uvd', uvCard],
        ['baro', baroCard],
        ['norm', normCard],
        ['nums', numsCard]
      ].map(([k, f]) => [
        k,
        () => {
          const g = f(shownModel);
          return g && `<section class="gds">${g}</section>`;
        }
      ])
    )
  };
  const C = Array.from({ length: n }, () => ({ h: 0, b: [] }));
  PT = { parts: {} };
  for (const b of B) {
    const h = CHART_KEYS.includes(b[0])
      ? drawSafely(drawCurves, shownModel, 360, 84, 0, b, 1)
      : D[b[0]]
        ? drawSafely(D[b[0]])
        : b.includes('moon')
          ? o.row('moon', b)
          : o.moon(b).replace(' id="moon"', '');
    if (!h) continue;
    const c = C.reduce((a, c) => (c.h < a.h ? c : a)),
      i = b.join('-');
    c.b.push(i);
    c.h += b.includes('moon') ? PART_HEIGHTS.moon : b.reduce((s, k) => s + PART_HEIGHTS[k], 0);
    PT.parts[i] = h;
  }
  PT.key = L + C.map(c => c.b).join('|');
  const wrap = i => `<div data-part="${i}">${PT.parts[i]}</div>`,
    cols = C.map(c => c.b.map(wrap).join('')).join('</div><div>');
  return B.length
    ? n > 1
      ? `<div class="mc"><div>${cols}</div></div>`
      : cols
    : emptyPageNote(MY_PAGE_TAB).split('<button')[0];
}
let PT = null;
function view() {
  PT = null;
  if (!placeNow()) return welcome();
  const p = placeNow(),
    src = state.data[placeKey(p)],
    ob = src && readingsNow();
  shownModel = src
    ? buildModel(adjusted(src, ob, pastNow(), nowMs()), nowMs(), state.amt, airForPlace(), ob)
    : null;
  if (shownModel) {
    shownModel.stop = stoppingAlerts((state.al[placeKey(p)] || { L: [] }).L, nowMs());
    shownModel.gnd = groundForPlace();
    shownModel.airErr = !airForPlace() && !!(state.air[placeKey(p)] || {}).err;
    shownModel.gndErr = !shownModel.gnd && skiable(p) && !!(state.gnd[placeKey(p)] || {}).err;
    sideDataFor(p);
  }
  if (shownModel && state.sel != null) {
    const i = shownModel.n24.findIndex(x => x.ms == state.selMs);
    state.sel = i < 0 ? null : i;
  } // a tapped hour stays the same hour as time moves on
  const old = src && nowMs() - src.at > 3 * 36e5;
  const L = screenShape(),
    dt =
      L == 'desk' && shownModel
        ? `<div class="dt" role="group" aria-label="Views">${[
            ['Forecast', tabsShown().find(i => i < 3) ?? -1],
            ['Radar', 3],
            ['Sky', 4],
            ['My page', MY_PAGE_TAB]
          ]
            .sort((a, b) => (state.first ? (b[1] == MY_PAGE_TAB) - (a[1] == MY_PAGE_TAB) : 0))
            .filter(([n, i]) => tabsShown().includes(i))
            .map(
              ([n, i]) =>
                `<button data-tab="${i}" class="${state.tab == i || (state.tab < 3 && i < 3) ? 'on' : ''}">${n}</button>`
            )
            .join('')}</div>`
        : '';
  const head =
    `<header><button class="pl" data-do="settings" aria-label="Change place">` +
    `<b>${p.me ? UI_ICONS.pin : ''}${escapeHtml(p.name || p.zip || 'Your location')}</b>` +
    `<span>${state.busy && src && nowMs() - src.at > 20 * 6e4 ? `saved ${timeStamp(src.at)}` + (shownModel && inTimeZone(src.tz)(src.at).d == shownModel.nd ? ', updating…' : '') : escapeHtml(p.zip ? p.zip + ', ' : '') + (state.busy ? 'updating…' : src ? 'updated ' + timeStamp(src.at) : 'not loaded yet')}</span>` +
    `</button>${dt}<button class="ib${state.busy ? ' spin' : ''}" data-do="refresh" ` +
    `aria-label="Refresh">${UI_ICONS.re}<span class="lb">Refresh</span></button><button class="ib" ` +
    `data-do="share" aria-label="Share a picture">${UI_ICONS.sh}<span class="lb">Share</span></button>` +
    `<button class="ib" data-do="settings" aria-label="Settings">${UI_ICONS.se}<span ` +
    `class="lb">Settings</span></button></header>`;
  if (!shownModel)
    return (
      head +
      (`<main ` +
        `class="load">${state.busy ? 'Getting the forecast from weather.gov…' : `<div>${state.err == 'far' ? 'weather.gov has no forecast for this spot. It covers the United States only.' : state.err ? 'weather.gov didn’t answer. Check your connection, then try again.' : 'No forecast on this device yet.'}</div><button data-do="refresh">Try again</button>`}</main>`)
    );
  const warn = PREVIEW_SNAPSHOT
    ? `<div class="warn">${escapeHtml(PREVIEW_SNAPSHOT.note)}</div>`
    : state.err
      ? `<div class="warn">weather.gov isn’t answering right now. This is the forecast ` +
        `from ${timeStamp(src.at)}. ${alertsUnsure() ? 'Storm warnings can’t be checked either. ' : ''}Tap ` +
        `refresh to try again.</div>`
      : state.busy && state.late && nowMs() - src.at > 20 * 6e4
        ? `<div class="warn">Still waiting for weather.gov. This is the forecast ` +
          `from ${timeStamp(src.at)}.${alertsAreOld() ? ' Storm warnings haven’t been checked yet.' : ''}</div>`
        : old && !state.busy
          ? `<div class="warn">This forecast is from ${timeStamp(src.at)}. Tap refresh for a new one.</div>`
          : alertsUnsure()
            ? '<div class="warn">weather.gov isn’t answering about storm warnings right now, so ' +
              (alertsNow().some(a => !a.air)
                ? `the one shown is from ${timeStamp(state.al[placeKey(p)].at)} and may have changed`
                : 'none are shown') +
              '.</div>'
            : '';
  const bar = alertBar(alertsNow(), nowMs(), src.tz),
    sayI = p =>
      `<div class="say"><span>${shownModel.line}${drawSafely(adjNote, shownModel)}</span>${infoButton(p)}</div>`,
    W = `<div id="wh">${drawSafely(drawWheel, shownModel, state.sel)}</div>`;
  const nav =
    `<nav ` +
    `aria-label="Views">${tabsShown()
      .map(
        i =>
          `<button data-tab="${i}" class="${i == state.tab ? 'on' : ''}"${i == state.tab ? ' aria-current="page"' : ''}>${UI_ICONS.tabs[i]}${TAB_NAMES[i]}</button>`
      )
      .join('')}</nav>`;
  const top = bar + warn,
    where = { lat: src.lat, lon: src.lon },
    ms = Math.floor(nowMs() / 6e4) * 6e4,
    moon = k => drawSafely(moonView, ms, where, src.tz, state.moon, k),
    SR = (on, all) =>
      skyRows(
        shownModel,
        ms,
        where,
        src.tz,
        { t: state.dark, face: state.face, moon: state.moon, cl: state.cl },
        on,
        all
      ),
    row = (k, P) =>
      `<section class="gds">${drawSafely(SR(P ? x => P.includes(x) : () => true)[k])}</section>`;
  if (state.tab == MY_PAGE_TAB) {
    const m = myPage(L, { W, moon, row }),
      t =
        head +
        top +
        sayI(MY_PAGE_TAB) +
        (state.ed ? `<div class="edt">${editButton(MY_PAGE_TAB)}</div>` : '');
    PT.parts.top = t;
    PT.key += nav;
    const T = `<div data-part="top" class="ct0">${PT.parts.top}</div>`;
    return L == 'side'
      ? nav + `<main class="my">${T}${m}</main>`
      : T + `<main class="my">${m}</main>` + (L == 'desk' ? '' : nav);
  }
  const p0 = partsOf(state.tab < 3 && L == 'desk' ? 0 : state.tab),
    some = p0.some(x => partOn(x[0])),
    end = state.tab == 3 ? '' : editButton(state.tab),
    say = some ? sayI(state.tab) : sayI(state.tab).replace(/<button[^]*<\/button>/, ''),
    inf = h => withInfo(h, state.tab, L != 'phone'),
    only = h => (some ? h : emptyPageNote(state.tab));
  const gd = partOn('doing') ? drawSafely(drawBestTimesAhead, shownModel, state.act) : '',
    jb = partOn('jobs') ? drawSafely(houseNow) : '',
    wh = partOn('wheel') ? W : '',
    td =
      (partOn('today') ? drawSafely(drawToday, shownModel) : '') +
      (x => x && `<div class="xs">${x}</div>`)(
        [
          ['uvd', uvCard],
          ['baro', baroCard],
          ['norm', normCard],
          ['nums', numsCard]
        ]
          .filter(x => partOn(x[0]))
          .map(x => drawSafely(x[1], shownModel))
          .join('')
      ),
    fv = partOn('five')
      ? drawSafely(drawFiveDays, shownModel, drawSafely(dayIcons, shownModel, state.act))
      : '',
    cv = (w, h, s) => drawSafely(drawCurves, shownModel, w, h, s, CHART_KEYS.filter(partOn), 1),
    sv = (x => (x && L != 'desk' ? inf(x) : x))(
      (partOn('seven')
        ? drawSafely(drawSevenDays, shownModel, state.act7 && drawSafely(weekIcons, shownModel, state.act))
        : '') + (partOn('heat') ? drawSafely(drawHeatmaps, shownModel) : '')
    ),
    sky = () => {
      const R = SR(partOn, L == 'desk'),
        [c, m, s] = ['clouds', 'moon', 'sky'].map(k => drawSafely(R[k]));
      return (
        withInfo('<h2>Sky</h2>', 4) +
        (L == 'phone'
          ? c + m + s
          : L == 'desk'
            ? [c, m, s]
                .filter(Boolean)
                .map(x => `<div>${x}</div>`)
                .join('')
            : `<div>${c + m}</div><div>${s}</div>`)
      );
    },
    rd = () => (partOn('radar') ? inf(drawSafely(drawRadar, L)) : emptyPageNote(3));
  if (L == 'desk' && state.tab > 2)
    return (
      head +
      top +
      (state.tab == 3
        ? `<main class="radv">${rd()}</main>`
        : `<main class="skyv">${some ? sky() : emptyPageNote(4)}</main>${some ? `<div class="edb">${end}</div>` : ''}`)
    );
  if (L == 'desk')
    return (
      head +
      top +
      say +
      (gd && `<div class="band">${gd}</div>`) +
      (some
        ? `<main class="d3">${[
            fv + cv(500, 84, 56),
            sv + jb,
            (wh && `<section><h2>Next 24 hours</h2>${wh}</section>`) + td
          ]
            .filter(Boolean)
            .map(x => `<div>${x}</div>`)
            .join('')}</main><div class="edb">${end}</div>`
        : `<main>${emptyPageNote(0)}</main>`)
    );
  if (L == 'side')
    return (
      nav +
      [
        () =>
          `<main class="v0">${wh}<div class="col">${head + top + say + (some ? gd + jb + td + end : emptyPageNote(0))}</div></main>`,
        () =>
          `<main ` +
          `class="v1">${head + top}${some ? `<div class="two">${inf([fv, cv(380, 50, 42)].filter(Boolean).join(''))}</div>${end}` : emptyPageNote(1)}</main>`,
        () => `<main class="v2">${head + top + (sv ? sv + end : emptyPageNote(2))}</main>`,
        () => `<main class="radv">${head + top + rd()}</main>`,
        () =>
          `<main>${head + top}${some ? `<div class="skyv">${sky()}</div>${end}` : emptyPageNote(4)}</main>`
      ][state.tab]()
    );
  return (
    head +
    top +
    [
      () => say + `<main>${some ? gd + jb + wh + td + end : emptyPageNote(0)}</main>`,
      () => `<main>${some ? inf(fv + cv()) + end : emptyPageNote(1)}</main>`,
      () =>
        `<main${sv ? ' class="v7"' : ''}>${sv ? sv.replace('<button class="inf"', x => editIcon(2) + x) : emptyPageNote(2)}</main>`,
      () => `<main class="radv">${rd()}</main>`,
      () => `<main>${some ? `<section>${sky()}</section>` + end : emptyPageNote(4)}</main>`
    ][state.tab]() +
    nav
  );
}
