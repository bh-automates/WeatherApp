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
    lake: () => {
      const g = lakeIceShown() ? drawLakeIce(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    coast: () => {
      const g = state.warn.coast ? drawCoast(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    tides: () => {
      const g = state.warn.coast ? drawTideDays(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    water: () => {
      const g = state.warn.water ? drawOnWater(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    hot: () => {
      const g = state.warn.hot ? drawHeat(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    dry: () => {
      const g = state.warn.dry ? drawDryGround(shownModel) : '';
      return g && `<section class="gds">${g}</section>`;
    },
    jobs: () => {
      const g = houseNow();
      return g && `<section class="gds">${g}</section>`;
    },
    wheel: () => `<section><h2>Next 24 hours</h2>${o.W}</section>`,
    today: () => drawToday(shownModel),
    five: () => drawFiveDays(shownModel, drawSafely(dayIcons, shownModel, state.act)),
    seven: () =>
      drawSevenDays(shownModel, state.act7 && drawSafely(weekIcons, shownModel, state.act), state.span),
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
  PT.any = B.length > 0;
  const wrap = i => `<div data-part="${i}">${PT.parts[i]}</div>`,
    cols = C.map(c => c.b.map(wrap).join('')).join('</div><div>');
  return B.length ? (n > 1 ? `<div class="mc"><div>${cols}</div></div>` : cols) : emptyPageNote(MY_PAGE_TAB);
}
let PT = null;
// ---- one screen, built in steps: the forecast to show, the bar across the top, the pieces every tab shares, the
// pieces of the forecast tabs, and then one layout for each screen shape. To change one tab on a phone, go to
// phoneView; to change what a part is made of, go to tabPieces ----
// the forecast now on screen: what is saved for this place, corrected by the readings nearby. A tapped hour stays
// the same hour as time moves on
function prepareModel(place, src) {
  const ob = src && readingsNow();
  shownModel = src
    ? buildModel(adjusted(src, ob, pastNow(), nowMs()), nowMs(), state.amt, airForPlace(), ob)
    : null;
  if (shownModel) {
    shownModel.stop = stoppingAlerts((state.al[placeKey(place)] || { L: [] }).L, nowMs());
    shownModel.gnd = groundForPlace();
    shownModel.lake = lakeIceWanted()
      ? lakeIceOf(state.lake[placeKey(place)], inTimeZone(src.tz)(nowMs()).d)
      : null;
    shownModel.lakeErr = !shownModel.lake && lakeIceWanted() && !!(state.lake[placeKey(place)] || {}).err;
    // the other local statuses. One that fails to work out says nothing: it never takes the tab with it
    const quietly = f => {
      try {
        return f();
      } catch {
        return null;
      }
    };
    shownModel.water = onWaterWanted()
      ? quietly(() => onWaterOf(shownModel, state.lake[placeKey(place)], inTimeZone(src.tz)(nowMs()).d))
      : null;
    shownModel.hot = state.warn.hot ? quietly(() => heatOf(shownModel)) : null;
    shownModel.coast = coastWanted()
      ? quietly(() => coastOf(state.coast[placeKey(place)], nowMs(), src.tz, alertsNow(), src))
      : null;
    shownModel.dry = state.warn.dry
      ? quietly(() => dryGroundOf(state.lake[placeKey(place)], inTimeZone(src.tz)(nowMs()).d))
      : null;
    shownModel.airErr = !airForPlace() && !!(state.air[placeKey(place)] || {}).err;
    shownModel.gndErr = !shownModel.gnd && skiable(place) && !!(state.gnd[placeKey(place)] || {}).err;
    sideDataFor(place);
  }
  if (shownModel && state.sel != null) {
    const i = shownModel.n24.findIndex(x => x.ms == state.selMs);
    state.sel = i < 0 ? null : i;
  } // a tapped hour stays the same hour as time moves on
}
// the bar across the top: the place, when the forecast is from, the views on a wide screen, refresh, share, Settings
function pageHead(p, src, L) {
  const dt =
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
    (`<span>` +
      (state.busy && src && nowMs() - src.at > 20 * 6e4
        ? `saved ${timeStamp(src.at)}` +
          (shownModel && inTimeZone(src.tz)(src.at).d == shownModel.nd ? ', updating…' : '')
        : escapeHtml(p.zip ? p.zip + ', ' : '') +
          (state.busy ? 'updating…' : src ? 'updated ' + timeStamp(src.at) : 'not loaded yet')) +
      `</span>`) +
    `</button>${dt}<button class="ib${state.busy ? ' spin' : ''}" data-do="refresh" ` +
    `aria-label="Refresh">${UI_ICONS.re}<span class="lb">Refresh</span></button><button class="ib" ` +
    `data-do="share" aria-label="Share a picture">${UI_ICONS.sh}<span class="lb">Share</span></button>` +
    `<button class="ib" data-do="settings" aria-label="Settings">${UI_ICONS.se}<span ` +
    `class="lb">Settings</span></button></header>`;
  return head;
}
// what shows until there is a forecast: that it is being fetched, or why it could not be
function loadingPage(head) {
  return (
    head +
    (`<main ` +
      (`class="load">` +
        (state.busy
          ? 'Getting the forecast from weather.gov…'
          : `<div>` +
            (state.err == 'far'
              ? 'weather.gov has no forecast for this spot. It covers the United States only.'
              : state.err
                ? 'weather.gov didn’t answer. Check your connection, then try again.'
                : 'No forecast on this device yet.') +
            `</div><button data-do="refresh">Try again</button>`) +
        `</main>`))
  );
}
// a note under the bar when the forecast is old, the service is not answering, or warnings cannot be checked
function warningNote(place, src) {
  const old = src && nowMs() - src.at > 3 * 36e5;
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
                ? `the one shown is from ${timeStamp(state.al[placeKey(place)].at)} and may have changed`
                : 'none are shown') +
              '.</div>'
            : '';
  return warn;
}
// the pieces every tab can use: alerts and notes on top, the sentence, the wheel, the tab bar, the Moon and the sky rows
function pageKit(p, src, L, head) {
  const warn = warningNote(p, src);
  const bar = alertBar(alertsNow(), nowMs(), src.tz),
    sayI = p =>
      `<div class="say"><span>${shownModel.line}${drawSafely(adjNote, shownModel)}</span>${infoButton(p)}</div>`,
    W = `<div id="wh">${drawSafely(drawWheel, shownModel, state.sel)}</div>`;
  const nav =
    `<nav ` +
    (`aria-label="Views">` +
      tabsShown()
        .map(
          i =>
            `<button data-tab="${i}" ` +
            `class="${i == state.tab ? 'on' : ''}"${i == state.tab ? ' aria-current="page"' : ''}>${UI_ICONS.tabs[i]}${TAB_NAMES[i]}</button>`
        )
        .join('') +
      `</nav>`);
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
  return { L, head, top, nav, sayI, W, moon, SR, row };
}
// My page: the reader's own parts in their own order
function myPageView(kit) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const m = myPage(L, { W, moon, row });
  PT.parts.top = head + top + sayI(MY_PAGE_TAB);
  // the Edit button stands at the end, as on every other tab. A page with every part off carries its own
  PT.parts.end = PT.any ? editButton(MY_PAGE_TAB) : '';
  PT.key += nav;
  const T = `<div data-part="top" class="ct0">${PT.parts.top}</div>`,
    end = how => `<div data-part="end" class="${how}">${PT.parts.end}</div>`;
  return L == 'side'
    ? nav + `<main class="my">${T}${m}${end('ct0')}</main>`
    : L == 'desk'
      ? T + `<main class="my">${m}</main>` + end('edb')
      : T + `<main class="my">${m}${end('ct0')}</main>` + nav;
}
// the 14 days are on show: the reader picked them, and days 8 to 14 have come. The heat maps cover the week
// only, so on the 7 days tab they step aside for the 14 days
const showing14Days = () => state.span == 14 && !!(shownModel && shownModel.secondWeek);
// the pieces of the forecast, radar and sky tabs. Each is empty when its part is switched off
function tabPieces(kit) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const p0 = partsOf(state.tab < 3 && L == 'desk' ? 0 : state.tab),
    some = p0.some(x => partOn(x[0])),
    end = state.tab == 3 ? '' : editButton(state.tab),
    say = some ? sayI(state.tab) : sayI(state.tab).replace(/<button[^]*<\/button>/, ''),
    inf = h => withInfo(h, state.tab, L != 'phone'),
    only = h => (some ? h : emptyPageNote(state.tab));
  // the local statuses sit right under Best times outside on every shape of screen, so they travel with it
  const gd =
      (partOn('doing') ? drawSafely(drawBestTimesAhead, shownModel, state.act) : '') +
      (partOn('lake') && lakeIceShown() ? drawSafely(drawLakeIce, shownModel) : '') +
      (partOn('coast') && state.warn.coast ? drawSafely(drawCoast, shownModel) : '') +
      (partOn('water') && state.warn.water ? drawSafely(drawOnWater, shownModel) : '') +
      (partOn('hot') && state.warn.hot ? drawSafely(drawHeat, shownModel) : '') +
      (partOn('dry') && state.warn.dry ? drawSafely(drawDryGround, shownModel) : ''),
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
    // the tides by day stand right under the five days on every shape of screen
    fv =
      (partOn('five')
        ? drawSafely(drawFiveDays, shownModel, drawSafely(dayIcons, shownModel, state.act))
        : '') +
      (partOn('tides') && state.warn.coast
        ? drawSafely(drawTideDays, shownModel, L == 'side' ? 380 : 360)
        : ''),
    cv = (w, h, s) => drawSafely(drawCurves, shownModel, w, h, s, CHART_KEYS.filter(partOn), 1),
    sv = (x => (x && L != 'desk' ? inf(x) : x))(
      (partOn('seven')
        ? drawSafely(
            drawSevenDays,
            shownModel,
            state.act7 && drawSafely(weekIcons, shownModel, state.act),
            state.span
          )
        : '') +
        (partOn('heat') && !(partOn('seven') && showing14Days()) ? drawSafely(drawHeatmaps, shownModel) : '')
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
  return { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd };
}
// the 24 hours tab on a phone held upright
function phone24Hours(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return say + `<main>${some ? gd + jb + wh + td + end : emptyPageNote(0)}</main>`;
}
// the 5 days tab on a phone held upright
function phone5Days(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main>${some ? inf(fv + cv()) + end : emptyPageNote(1)}</main>`;
}
// the 7 days tab on a phone held upright
function phone7Days(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main${sv ? ' class="v7"' : ''}>${sv ? sv.replace('<button class="inf"', x => editIcon(2) + x) : emptyPageNote(2)}</main>`;
}
// the radar tab on a phone held upright
function phoneRadar(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="radv">${rd()}</main>`;
}
// the sky tab on a phone held upright
function phoneSky(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main>${some ? `<section>${sky()}</section>` + end : emptyPageNote(4)}</main>`;
}
const PHONE_TABS = [phone24Hours, phone5Days, phone7Days, phoneRadar, phoneSky];
// the 24 hours tab on a phone on its side
function side24Hours(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="v0">${wh}<div class="col">${head + top + say + (some ? gd + jb + td + end : emptyPageNote(0))}</div></main>`;
}
// the 5 days tab on a phone on its side
function side5Days(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return (
    `<main ` +
    `class="v1">${head + top}${some ? `<div class="two">${inf([fv, cv(380, 50, 42)].filter(Boolean).join(''))}</div>${end}` : emptyPageNote(1)}</main>`
  );
}
// the 7 days tab on a phone on its side
function side7Days(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="v2">${head + top + (sv ? sv + end : emptyPageNote(2))}</main>`;
}
// the radar tab on a phone on its side
function sideRadar(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="radv">${head + top + rd()}</main>`;
}
// the sky tab on a phone on its side
function sideSky(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main>${head + top}${some ? `<div class="skyv">${sky()}</div>${end}` : emptyPageNote(4)}</main>`;
}
const SIDE_TABS = [side24Hours, side5Days, side7Days, sideRadar, sideSky];
// the radar tab on a wide screen
function deskRadar(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="radv">${rd()}</main>`;
}
// the sky tab on a wide screen
function deskSky(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return `<main class="skyv">${some ? sky() : emptyPageNote(4)}</main>${some ? `<div class="edb">${end}</div>` : ''}`;
}
// the three forecast tabs, side by side as three columns, on a wide screen
function deskForecast(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return (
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
}
// a wide screen: radar and sky fill the page; the three forecast tabs sit side by side as three columns
function deskView(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return (
    head +
    top +
    (state.tab == 3
      ? deskRadar(kit, pieces)
      : state.tab == 4
        ? deskSky(kit, pieces)
        : deskForecast(kit, pieces))
  );
}
// a phone on its side, or a narrow window: the tab bar first, then one layout for each tab
function sideView(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return nav + SIDE_TABS[state.tab](kit, pieces);
}
// a phone held upright: one layout for each tab, then the tab bar
function phoneView(kit, pieces) {
  const { L, head, top, nav, sayI, W, moon, SR, row } = kit;
  const { some, end, say, inf, gd, jb, wh, td, fv, cv, sv, sky, rd } = pieces;
  return head + top + PHONE_TABS[state.tab](kit, pieces) + nav;
}
function view() {
  PT = null;
  if (!placeNow()) return welcome();
  const place = placeNow(),
    src = state.data[placeKey(place)];
  prepareModel(place, src);
  const L = screenShape(),
    head = pageHead(place, src, L);
  if (!shownModel) return loadingPage(head);
  const kit = pageKit(place, src, L, head);
  if (state.tab == MY_PAGE_TAB) return myPageView(kit);
  const pieces = tabPieces(kit);
  return L == 'desk' ? deskView(kit, pieces) : L == 'side' ? sideView(kit, pieces) : phoneView(kit, pieces);
}
