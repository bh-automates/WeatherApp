const tabOrder = () => (S.first ? [MY_PAGE_TAB, 0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, MY_PAGE_TAB]);
// My page can come first
const tabs = () => tabOrder().filter(i => !S.noTab.includes(i));
// a part that can't be drawn says so in its own place, and never stops the rest of the app
const safe = (f, ...a) => {
  try {
    return f(...a);
  } catch (e) {
    console.error(e);
    return '<section class="oops"><p class="cap">This part can’t be drawn right now.</p></section>';
  }
};
// the parts one page can hold. On a computer the three forecast tabs are one page
const partsOf = p =>
  PARTS.filter(x => p == MY_PAGE_TAB || x[2] == p || (p < 3 && x[2] < 3 && shape() == 'desk'));
const editI = p =>
    S.ed
      ? `<button class="ed edi" data-edit="${p}" aria-label="Hold to edit this page"><span>${I.ed}</span></button>`
      : '',
  edit = p => (S.ed ? holdBtn(p) : ''),
  holdBtn = p => `<button class="ed" data-edit="${p}"><span>${I.ed}Hold to edit this page</span></button>`,
  bare = p => `<p class="bare">Every part of this page is turned off.</p>${holdBtn(p)}`;
function myPage(L, o) {
  const B = [];
  for (const k of S.ord.filter(onMy)) {
    const l = B[B.length - 1];
    if (l && [CHART_KEYS, MOON_PART_KEYS].some(G => G.includes(k) && G.includes(l[0]))) l.push(k);
    else B.push([k]);
  }
  const n = L == 'desk' ? 3 : L == 'side' ? 2 : 1,
    cw =
      L == 'phone'
        ? 0
        : Math.floor((L == 'desk' ? Math.min(G.W, 1440) - 68 - 2 * 36 : G.W - 66 - 20 - 24 - 22) / n);
  const D = {
    doing: () => {
      const g = ahead(M, S.act);
      return g && `<section class="gds">${g}</section>`;
    },
    jobs: () => {
      const g = houseNow();
      return g && `<section class="gds">${g}</section>`;
    },
    wheel: () => `<section><h2>Next 24 hours</h2>${o.W}</section>`,
    today: () => today(M),
    five: () => five(M, safe(dayIcons, M, S.act)),
    seven: () => seven(M, S.act7 && safe(weekIcons, M, S.act)),
    heat: () => heat(M),
    radar: () => radar(L, cw),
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
          const g = f(M);
          return g && `<section class="gds">${g}</section>`;
        }
      ])
    )
  };
  const C = Array.from({ length: n }, () => ({ h: 0, b: [] }));
  PT = { parts: {} };
  for (const b of B) {
    const h = CHART_KEYS.includes(b[0])
      ? safe(curves, M, 360, 84, 0, b, 1)
      : D[b[0]]
        ? safe(D[b[0]])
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
    : bare(MY_PAGE_TAB).split('<button')[0];
}
let PT = null;
function view() {
  PT = null;
  if (!here()) return welcome();
  const p = here(),
    src = S.data[id(p)],
    ob = src && obsNow();
  M = src ? model(adjusted(src, ob, pastNow(), nowMs()), nowMs(), S.amt, airNow(), ob) : null;
  if (M) {
    M.stop = stops((S.al[id(p)] || { L: [] }).L, nowMs());
    M.gnd = gndNow();
    M.airErr = !airNow() && !!(S.air[id(p)] || {}).err;
    M.gndErr = !M.gnd && skiable(p) && !!(S.gnd[id(p)] || {}).err;
    extras(p);
  }
  if (M && S.sel != null) {
    const i = M.n24.findIndex(x => x.ms == S.selMs);
    S.sel = i < 0 ? null : i;
  } // a tapped hour stays the same hour as time moves on
  const old = src && nowMs() - src.at > 3 * 36e5;
  const L = shape(),
    dt =
      L == 'desk' && M
        ? `<div class="dt" role="group" aria-label="Views">${[
            ['Forecast', tabs().find(i => i < 3) ?? -1],
            ['Radar', 3],
            ['Sky', 4],
            ['My page', MY_PAGE_TAB]
          ]
            .sort((a, b) => (S.first ? (b[1] == MY_PAGE_TAB) - (a[1] == MY_PAGE_TAB) : 0))
            .filter(([n, i]) => tabs().includes(i))
            .map(
              ([n, i]) =>
                `<button data-tab="${i}" class="${S.tab == i || (S.tab < 3 && i < 3) ? 'on' : ''}">${n}</button>`
            )
            .join('')}</div>`
        : '';
  const head = `<header><button class="pl" data-do="settings" aria-label="Change place"><b>${p.me ? I.pin : ''}${esc(p.name || p.zip || 'Your location')}</b><span>${S.busy && src && nowMs() - src.at > 20 * 6e4 ? `saved ${stamp(src.at)}` + (M && zoned(src.tz)(src.at).d == M.nd ? ', updating…' : '') : esc(p.zip ? p.zip + ', ' : '') + (S.busy ? 'updating…' : src ? 'updated ' + stamp(src.at) : 'not loaded yet')}</span></button>${dt}<button class="ib${S.busy ? ' spin' : ''}" data-do="refresh" aria-label="Refresh">${I.re}<span class="lb">Refresh</span></button><button class="ib" data-do="share" aria-label="Share a picture">${I.sh}<span class="lb">Share</span></button><button class="ib" data-do="settings" aria-label="Settings">${I.se}<span class="lb">Settings</span></button></header>`;
  if (!M)
    return (
      head +
      `<main class="load">${S.busy ? 'Getting the forecast from weather.gov…' : `<div>${S.err == 'far' ? 'weather.gov has no forecast for this spot. It covers the United States only.' : S.err ? 'weather.gov didn’t answer. Check your connection, then try again.' : 'No forecast on this device yet.'}</div><button data-do="refresh">Try again</button>`}</main>`
    );
  const warn = SNAP
    ? `<div class="warn">${esc(SNAP.note)}</div>`
    : S.err
      ? `<div class="warn">weather.gov isn’t answering right now. This is the forecast from ${stamp(src.at)}. ${unsure() ? 'Storm warnings can’t be checked either. ' : ''}Tap refresh to try again.</div>`
      : S.busy && S.late && nowMs() - src.at > 20 * 6e4
        ? `<div class="warn">Still waiting for weather.gov. This is the forecast from ${stamp(src.at)}.${alOld() ? ' Storm warnings haven’t been checked yet.' : ''}</div>`
        : old && !S.busy
          ? `<div class="warn">This forecast is from ${stamp(src.at)}. Tap refresh for a new one.</div>`
          : unsure()
            ? '<div class="warn">weather.gov isn’t answering about storm warnings right now, so ' +
              (alerts().some(a => !a.air)
                ? `the one shown is from ${stamp(S.al[id(p)].at)} and may have changed`
                : 'none are shown') +
              '.</div>'
            : '';
  const bar = alertBar(alerts(), nowMs(), src.tz),
    sayI = p => `<div class="say"><span>${M.line}${safe(adjNote, M)}</span>${infoB(p)}</div>`,
    W = `<div id="wh">${safe(wheel, M, S.sel)}</div>`;
  const nav = `<nav aria-label="Views">${tabs()
    .map(
      i =>
        `<button data-tab="${i}" class="${i == S.tab ? 'on' : ''}"${i == S.tab ? ' aria-current="page"' : ''}>${I.tabs[i]}${TAB_NAMES[i]}</button>`
    )
    .join('')}</nav>`;
  const top = bar + warn,
    where = { lat: src.lat, lon: src.lon },
    ms = Math.floor(nowMs() / 6e4) * 6e4,
    moon = k => safe(moonView, ms, where, src.tz, S.moon, k),
    SR = (on, all) =>
      skyRows(M, ms, where, src.tz, { t: S.dark, face: S.face, moon: S.moon, cl: S.cl }, on, all),
    row = (k, P) => `<section class="gds">${safe(SR(P ? x => P.includes(x) : () => true)[k])}</section>`;
  if (S.tab == MY_PAGE_TAB) {
    const m = myPage(L, { W, moon, row }),
      t = head + top + sayI(MY_PAGE_TAB) + (S.ed ? `<div class="edt">${edit(MY_PAGE_TAB)}</div>` : '');
    PT.parts.top = t;
    PT.key += nav;
    const T = `<div data-part="top" class="ct0">${PT.parts.top}</div>`;
    return L == 'side'
      ? nav + `<main class="my">${T}${m}</main>`
      : T + `<main class="my">${m}</main>` + (L == 'desk' ? '' : nav);
  }
  const p0 = partsOf(S.tab < 3 && L == 'desk' ? 0 : S.tab),
    some = p0.some(x => on(x[0])),
    end = S.tab == 3 ? '' : edit(S.tab),
    say = some ? sayI(S.tab) : sayI(S.tab).replace(/<button[^]*<\/button>/, ''),
    inf = h => withInfo(h, S.tab, L != 'phone'),
    only = h => (some ? h : bare(S.tab));
  const gd = on('doing') ? safe(ahead, M, S.act) : '',
    jb = on('jobs') ? safe(houseNow) : '',
    wh = on('wheel') ? W : '',
    td =
      (on('today') ? safe(today, M) : '') +
      (x => x && `<div class="xs">${x}</div>`)(
        [
          ['uvd', uvCard],
          ['baro', baroCard],
          ['norm', normCard],
          ['nums', numsCard]
        ]
          .filter(x => on(x[0]))
          .map(x => safe(x[1], M))
          .join('')
      ),
    fv = on('five') ? safe(five, M, safe(dayIcons, M, S.act)) : '',
    cv = (w, h, s) => safe(curves, M, w, h, s, CHART_KEYS.filter(on), 1),
    sv = (x => (x && L != 'desk' ? inf(x) : x))(
      (on('seven') ? safe(seven, M, S.act7 && safe(weekIcons, M, S.act)) : '') +
        (on('heat') ? safe(heat, M) : '')
    ),
    sky = () => {
      const R = SR(on, L == 'desk'),
        [c, m, s] = ['clouds', 'moon', 'sky'].map(k => safe(R[k]));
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
    rd = () => (on('radar') ? inf(safe(radar, L)) : bare(3));
  if (L == 'desk' && S.tab > 2)
    return (
      head +
      top +
      (S.tab == 3
        ? `<main class="radv">${rd()}</main>`
        : `<main class="skyv">${some ? sky() : bare(4)}</main>${some ? `<div class="edb">${end}</div>` : ''}`)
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
        : `<main>${bare(0)}</main>`)
    );
  if (L == 'side')
    return (
      nav +
      [
        () =>
          `<main class="v0">${wh}<div class="col">${head + top + say + (some ? gd + jb + td + end : bare(0))}</div></main>`,
        () =>
          `<main class="v1">${head + top}${some ? `<div class="two">${inf([fv, cv(380, 50, 42)].filter(Boolean).join(''))}</div>${end}` : bare(1)}</main>`,
        () => `<main class="v2">${head + top + (sv ? sv + end : bare(2))}</main>`,
        () => `<main class="radv">${head + top + rd()}</main>`,
        () => `<main>${head + top}${some ? `<div class="skyv">${sky()}</div>${end}` : bare(4)}</main>`
      ][S.tab]()
    );
  return (
    head +
    top +
    [
      () => say + `<main>${some ? gd + jb + wh + td + end : bare(0)}</main>`,
      () => `<main>${some ? inf(fv + cv()) + end : bare(1)}</main>`,
      () =>
        `<main${sv ? ' class="v7"' : ''}>${sv ? sv.replace('<button class="inf"', x => editI(2) + x) : bare(2)}</main>`,
      () => `<main class="radv">${rd()}</main>`,
      () => `<main>${some ? `<section>${sky()}</section>` + end : bare(4)}</main>`
    ][S.tab]() +
    nav
  );
}
