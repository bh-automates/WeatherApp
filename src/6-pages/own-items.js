// ---- the pop-up for adding your own: the ready-made list, one form for making, copying and changing, the
// icons, and sharing ----
const BACK_ICON =
  `<svg ${'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'}>` +
  `<path d="M14.500 5.500 8 12l6.500 6.500"/></svg>`;
let SHEET_STACK = [],
  AD = 1,
  FORM_STATE = null,
  SR = null,
  GT = null;
// where Back goes, the side showing (1 for jobs), the item in the form, what to share, what someone sent
const iconSvg = (k, z = 26) =>
    `<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ICONS.star}</svg>`,
  sideName = j => (j ? 'job' : 'act'),
  ownItemsOf = j => state.own[sideName(j)];
const sheetTopBar = (t, back = 1) =>
  `<h2 ` +
  `class="bt">${back ? `<button class="ib bk" data-own="back" aria-label="Back">${BACK_ICON}</button>` : ''}<span>${t}</span>` +
  `<button class="ib" data-do="close" aria-label="Close">${UI_ICONS.x}</button></h2>`;
const itemRow = (ic, n, say, main, end) =>
  `<div class="rw"><button class="rb" data-own="${main}">${iconSvg(ic)}<span><b>${n}</b><small>${say}</small></span></button>${end}</div>`;
// the buttons under the switch in Settings: copy one you have, or add more
const ownBar = j =>
  `<div class="ob"><button data-own="dup:${j}">Duplicate one</button><button class="dn" data-own="more:${j}">Add more</button></div>`;
const ownList = (j, rows) =>
  rows
    ? `<h4>Yours</h4>${rows}<button class="wide" data-own="share">Share yours</button><h4>Came with the app</h4>`
    : '';
const SHEET_TITLES = {
  more: 'Add more',
  form: 'Set it up',
  icons: 'Pick an icon',
  dup: 'Duplicate one',
  share: 'Share yours',
  got: 'Add these?',
  code: 'Add from a code'
};
const OWN_PAGES = {
  more() {
    const mine = new Set(ownItemsOf(AD).map(x => x.l));
    return (
      sheetTopBar('Add more') +
      (`<div class="sg" role="group" aria-label="Jobs or ` +
        `activities">${[
          [1, 'House and yard jobs'],
          [0, 'Activities']
        ]
          .map(
            ([j, t]) =>
              `<button data-own="side:${j}" class="${j == AD ? 'on' : ''}" aria-pressed="${j == AD}">${t}</button>`
          )
          .join('')}</div>
 ` +
        ` <button class="mk1" data-own="new"><i>+</i><span><b>Make your own</b><small>Name it, pick an icon, ` +
        `set its weather</small></span></button>
  <p class="cap up">Or start from one of these. Tap + to ` +
        `add it as it is, or tap its name to change it first.</p>
 ` +
        (` ` +
          (AD ? JOB_LIBRARY : ACTIVITY_LIBRARY)
            .map(
              ([g, L]) =>
                `<h4>${g}</h4>` +
                L.map(([k]) => {
                  const x = libItem(AD, k),
                    on = mine.has(k);
                  return itemRow(
                    x.ic,
                    x.n,
                    ruleSay(x, AD),
                    `lib:${k}`,
                    `<button class="plus${on ? ' on' : ''}" data-own="${on ? 'has' : 'add'}:${k}" aria-label="` +
                      (on ? x.n + ' is on your list. Change it' : 'Add ' + x.n) +
                      `">${on ? '✓' : '+'}</button>`
                  );
                }).join('')
            )
            .join('') +
          `
 `) +
        ` <button class="wide" data-own="code">Add from a code someone sent</button>`)
    );
  },
  dup() {
    const L = AD ? HOUSE_JOBS : ACTIVITIES;
    return (
      sheetTopBar('Duplicate one') +
      (`<p class="cap up">Your copy starts with the same rule. The one you copy stays as it ` +
        (`is.</p>` +
          L.filter(x => x.own)
            .concat(L.filter(x => !x.own))
            .map(
              x =>
                `<div class="rw"><button class="rb" data-own="copy:${x.k}">${iconSvg(x.own ? x.ic : x.k)}<span><b>${x.n}</b><small>` +
                (AD && !x.own
                  ? jobText(x.k, state.job)
                  : ruleSay(AD || x.own ? x : activityRules(state.act, x.k), AD)) +
                `</small></span><em>${BACK_ICON}</em></button></div>`
            )
            .join('')))
    );
  },
  form() {
    return sheetTopBar(FORM_STATE.title) + formBody();
  },
  icons() {
    return (
      sheetTopBar('Pick an icon') +
      ICON_GROUPS.map(
        ([t, L]) =>
          `<h4>${t}</h4><div ` +
          (`class="gd">` +
            L.map(
              k =>
                `<button data-own="ic:${k}" class="${k == FORM_STATE.x.ic ? 'on' : ''}" aria-label="${k}" ` +
                `aria-pressed="${k == FORM_STATE.x.ic}">${iconSvg(k, 27)}</button>`
            ).join('') +
            `</div>`)
      ).join('')
    );
  },
  share() {
    const A = shareable(),
      L = A.filter(([t, x]) => SR.has(x.k)),
      n = L.length;
    return (
      sheetTopBar('Share yours') +
      (`<p class="cap up">Send these to someone, or to your other phone or ` +
        `computer.</p>${A.map(([t, x]) => pickRow(`pick:${x.k}`, SR.has(x.k), x, t == 'job')).join('')}
 ` +
        (` ` +
          (n
            ? `<button class="wide dn" data-own="send">Send the link</button><button class="wide" data-own="copycode">Copy it as a code</button>`
            : '<p class="cap">Turn on at least one to share it.</p>') +
          `<p `) +
        `class="cap">The link holds only ${n == 1 ? 'this item' : 'these items'}. Your places and other ` +
        `settings aren’t in it. Someone without the app gets the app along with ${n == 1 ? 'it' : 'them'}. ` +
        `On an iPhone with the app on its home screen, send the code instead, because links open in Safari ` +
        `there.</p>`)
    );
  },
  got() {
    const n = GT.on.filter(Boolean).length;
    return (
      sheetTopBar(`Add ${GT.L.length == 1 ? 'this' : 'these ' + GT.L.length}?`, SHEET_STACK.length) +
      (`<p class="cap up">Someone shared ${GT.L.length == 1 ? 'this' : 'these'} with you. Nothing is added ` +
        `until you say ` +
        (`so.</p>` +
          GT.L.map(([t, x], i) =>
            pickRow(
              `want:${i}`,
              GT.on[i],
              x,
              t == 'job',
              GT.had[i] ? 'Already on your list' : t == 'job' ? 'House and yard job' : 'Activity'
            )
          ).join('') +
          `
 `) +
        ` <button class="wide dn" ` +
        (`data-own="take"${n ? '' : ' disabled'}>` +
          (n == GT.L.length && n > 1
            ? n == 2
              ? 'Add both'
              : `Add all ${n}`
            : n == 1
              ? 'Add it'
              : `Add ${n}`) +
          `</button>`) +
        `<button class="wide" data-do="close">Not now</button>`)
    );
  },
  code() {
    return (
      sheetTopBar('Add from a code') +
      ('<p class="cap up">Paste the code or the whole link that someone sent you.</p><textarea id="cd" ' +
        'rows="5" aria-label="Code or link" autocomplete="off" autocapitalize="off" spellcheck="false">' +
        '</textarea><p class="msg" role="status"></p><button class="wide dn" data-own="check">See what’s in ' +
        'it</button>')
    );
  }
};
const pickRow = (d, on, x, job, tag) =>
  `<button class="tg pk1" role="switch" aria-checked="${!!on}" data-own="${d}">${iconSvg(x.ic)}<span>` +
  `<b>${x.n}</b>${tag ? `<small>${tag}</small>` : ''}<small>${ruleSay(x, job)}</small></span><i></i>` +
  `</button>`;
const shareable = () => [...state.own.job.map(x => ['job', x]), ...state.own.act.map(x => ['act', x])];
// ---- moving between the pages of the pop-up. Settings comes back with the same parts open and at the same
// place ----
const sheetAt = () => {
  const b = settingsDialog().querySelector('.sheet');
  return {
    sh: SHEET_NOW,
    y: b ? b.scrollTop : 0,
    open: [...settingsDialog().querySelectorAll('details[open]')].map(x => x.dataset.k)
  };
};
function ownShow(sh, y = 0, open = []) {
  const q = settingsDialog();
  SHEET_NOW = sh;
  if (sh == 'set') q.innerHTML = settingsSheet();
  else q.innerHTML = `<div class="sheet own" tabindex="-1">${OWN_PAGES[sh]()}</div>`;
  q.setAttribute('aria-label', sh == 'set' ? 'Settings' : SHEET_TITLES[sh]);
  open.forEach(k => {
    const d = q.querySelector(`details[data-k="${k}"]`);
    if (d) d.open = true;
  });
  if (!q.open) q.showModal();
  const w = q.querySelector('.sheet');
  if (sh != 'set') w.focus({ preventScroll: true });
  w.scrollTop = y;
  if (sh == 'form') week();
}
function ownGo(sh) {
  SHEET_STACK.push(sheetAt());
  ownShow(sh);
  const b = settingsDialog().querySelector('.bk');
  if (b) b.focus({ preventScroll: true });
}
function ownBack(n = 1) {
  let p = null;
  while (n-- > 0 && SHEET_STACK.length) p = SHEET_STACK.pop();
  if (p) ownShow(p.sh, p.y, p.open);
  else settingsDialog().close();
}
// the same page again, after something on it changed
function ownStay() {
  const p = sheetAt(),
    f = document.activeElement,
    k =
      f &&
      f.dataset &&
      (f.dataset.own ? `[data-own="${f.dataset.own}"]` : f.dataset.of ? `[data-of="${f.dataset.of}"]` : '');
  ownShow(p.sh, p.y, p.open);
  if (k) {
    const n = settingsDialog().querySelector(k);
    if (n) n.focus({ preventScroll: true });
  }
}
// ---- keeping them ----
let ownCounter = 0;
const newKey = () =>
  'u' + Date.now().toString(36) + (ownCounter++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
function ownPut(o) {
  state.own = cleanOwnItems(o);
  state.act = cleanAct(state.act);
  state.job = cleanJob(state.job);
  saveState();
  shownHtml = '';
  draw();
  checkSides();
}
function ownAdd(L) {
  let n = 0;
  const o = { act: state.own.act.slice(), job: state.own.job.slice() };
  for (const [t, x] of L)
    if (o[t].length < MAX_OWN_ITEMS) {
      o[t].push({ ...x, k: newKey() });
      n++;
    }
  ownPut(o);
  return n;
}
const LIST_FULL_NOTE = `That’s ${MAX_OWN_ITEMS}, which is as many as it can hold. Remove one first`,
  addedSay = j =>
    j
      ? state.job.show
        ? 'Added. It shows when the weather calls for it'
        : 'Added. House and yard jobs are switched off right now'
      : state.act.show
        ? 'Added. It shows on days that suit it'
        : 'Added. Activity icons are switched off right now';
function openForm(o) {
  FORM_STATE = { note: '', k: '', pick: false, ...o };
  ownGo('form');
}
const isDeg = (f, x) =>
  f == 'f' ||
  f == 'dew' ||
  f == 'hi' ||
  (f == 'v' && FORM_STATE.job && x.ty == 'ev' && (x.e == 'cold' || x.e == 'hot'));
const formValue = (f, i) => {
  const x = FORM_STATE.x,
    v = i == null ? x[f] : Array.isArray(x[f]) ? x[f][i] : null;
  if (v == null || (WIDEST_LIMITS[f] && v == WIDEST_LIMITS[f][i]) || (f == 'p' && v >= 100)) return '';
  return isDeg(f, x) ? shownDegrees(v) : v;
};
const numberInput = (f, i, t, ph = 'any', dec) =>
  `<input type="number" inputmode="${dec ? 'decimal' : 'numeric'}" step="any" ` +
  `value="${formValue(f, i)}" placeholder="${ph}" data-of="${f}${i == null ? '' : '.' + i}" ` +
  `aria-label="${t}${i == null ? '' : i ? ', most' : ', least'}">`;
const oneNumberRow = (f, t, u, ph, dec) =>
    `<div class="lmr"><span>${t}</span>${numberInput(f, null, t, ph, dec)}<u>${u}</u></div>`,
  twoNumberRow = (f, t, u) =>
    `<div class="lmr"><span>${t}</span>${numberInput(f, 0, t)}<em>to</em>${numberInput(f, 1, t)}<u>${u}</u></div>`;
const selectRow = (f, t, v, L) =>
  `<div class="lmr"><span>${t}</span><select data-of="${f}" ` +
  `aria-label="${t}">${L.map(([k, n]) => `<option value="${k}"${k == v ? ' selected' : ''}>${n}</option>`).join('')}</select>` +
  `</div>`;
function seasonRows(x) {
  const m = x.mo,
    k = m == 'grow' ? 'grow' : m ? 'mon' : '';
  return (
    selectRow('mo', 'Time of year', k, [
      ['', 'All year'],
      ['grow', 'Growing season'],
      ['mon', 'Certain months']
    ]) +
    (k == 'mon'
      ? selectRow(
          'mo.0',
          'From',
          m[0],
          MONTH_NAMES.map((n, i) => [i + 1, n])
        ) +
        selectRow(
          'mo.1',
          'Through',
          m[1],
          MONTH_NAMES.map((n, i) => [i + 1, n])
        )
      : k == 'grow'
        ? '<p class="cap">Mild days with no frost in the forecast.</p>'
        : '')
  );
}
function formBody() {
  const x = FORM_STATE.x,
    j = FORM_STATE.job,
    good = !j || x.ty == 'good',
    deg = degreeSign(),
    E = EVENT_KINDS[x.e] || EVENT_KINDS.rain;
  const F = good
    ? twoNumberRow('f', 'Feels like', deg) +
      twoNumberRow('w', 'Wind', 'mph') +
      oneNumberRow('p', 'Chance of rain or snow up to', '%') +
      oneNumberRow('r', 'Good hours in a row, at least', 'hrs', '2') +
      oneNumberRow('db', 'Dry before it, at least', 'hrs', '0') +
      oneNumberRow('da', 'Dry after it, at least', 'hrs', '0') +
      (j ? oneNumberRow('soon', 'Only if rain follows within', 'days', '–') : '') +
      selectRow('lit', 'Time of day', x.lit || 'day', Object.entries(LIGHT_CHOICES)) +
      (j ? seasonRows(x) : '') +
      (`<details class="fold" data-k="xtra"><summary><h3>More ` +
        `limits<span>${['g', 'dew', 'sky', 'air', 'snow', 'moon'].filter(f => x[f] != null).length + (x.sea ? 1 : 0) || 'None'} ` +
        `set</span></h3>` +
        (`</summary>${oneNumberRow('g', 'Gusts up to', 'mph')}${oneNumberRow('dew', 'Dew point up to', deg)}${twoNumberRow('sky', 'Cloud', '%')}${oneNumberRow('air', 'Air quality up to', '')}` +
          (x.lit == 'night' ? oneNumberRow('moon', 'Moon lit up to', '%') : '') +
          `` +
          (j
            ? ''
            : oneNumberRow('snow', 'Snow on the ground, at least', 'in') +
              (x.snow
                ? oneNumberRow('melt', 'Snow lost to melting, up to', '%') +
                  oneNumberRow('back', 'Look back over', 'days', '5')
                : '') +
              `<button class="tg" role="switch" aria-checked="${!!x.sea}" data-own="sea"><span>It’s on the water</span><i></i></button>`) +
          `</details>`))
    : x.ty == 'ev'
      ? selectRow(
          'e',
          'What weather',
          x.e,
          Object.entries(EVENT_KINDS).map(([k, v]) => [k, v[0]])
        ) +
        (x.e == 'storm'
          ? ''
          : oneNumberRow(
              'v',
              x.e == 'cold'
                ? 'At or below'
                : x.e == 'hot'
                  ? 'At or above'
                  : x.e == 'wind'
                    ? 'Gusts of at least'
                    : 'At least',
              E[1] == '°' ? deg : E[1],
              '',
              1
            )) +
        (E[1] == 'in' ? oneNumberRow('vx', 'No more than', 'in', 'any', 1) : '') +
        selectRow('at', 'When to do it', x.at, Object.entries(EVENT_TIMINGS)) +
        (x.at == 's' ? oneNumberRow('hrs', 'And after that, wait', 'hrs', '0') : '') +
        seasonRows(x)
      : oneNumberRow('v', 'Less rain than', 'in', '', 1) +
        oneNumberRow('days', 'Over the next', 'days', '3') +
        oneNumberRow('hi', 'Highs of at least', deg) +
        seasonRows(x);
  return (
    `${
      FORM_STATE.pick
        ? `<div class="sg" role="group" aria-label="What is it">${[
            [1, 'Job to do'],
            [0, 'Activity']
          ]
            .map(
              ([k, t]) =>
                `<button data-own="kind:${k}" class="${k == j ? 'on' : ''}" aria-pressed="${k == j}">${t}</button>`
            )
            .join('')}</div>`
        : ''
    }
 ` +
    ` <div class="two1"><label><small>Name</small><input class="nmi" value="${escapeHtml(x.n || '')}" ` +
    `maxlength="40" data-of="n" placeholder="${j ? 'Such as Wash the car' : 'Such as Golf'}" ` +
    `autocomplete="off"></label><div><small>Icon</small><button class="icb" data-own="icons" ` +
    `aria-label="Change the icon">${iconSvg(x.ic, 26)}${BACK_ICON}</button></div></div>
 ` +
    (` ` +
      (j
        ? `<h4>When should it show?</h4><div class="sg" role="group" aria-label="When should it show">` +
          [
            ['good', 'Good weather'],
            ['ev', 'Bad weather'],
            ['dry', 'Dry spell']
          ]
            .map(
              ([k, t]) =>
                `<button data-own="ty:${k}" class="${k == x.ty ? 'on' : ''}" aria-pressed="${k == x.ty}">${t}</button>`
            )
            .join('') +
          `</div><p class="cap">` +
          {
            good: 'On days that suit it, like washing the car.',
            ev: 'Before, during or after rain, snow, wind, cold, heat or storms.',
            dry: 'When little rain is coming, like watering.'
          }[x.ty] +
          `</p>`
        : '<h4>What counts as good</h4>') +
      `
 `) +
    ` <div ` +
    (`class="fr">${F}` +
      (j ? oneNumberRow('rest', 'Once ticked off, keep it away for', 'days', '0') : '') +
      `</div>` +
      (good
        ? '<p class="cap">Leave a box empty if it doesn’t matter. Dry means no rain or snow, and a chance of 30% or less.</p>'
        : '') +
      `` +
      (FORM_STATE.note ? `<p class="cap">${FORM_STATE.note}</p>` : '') +
      `
 `) +
    ` <div class="ft"><p class="pv" id="wk" role="status"></p><p class="msg err" role="alert"></p>` +
    `<button class="wide dn" ` +
    `data-own="save">${FORM_STATE.k ? 'Save' : j ? 'Add to my jobs' : 'Add to my activities'}</button>` +
    `</div>${FORM_STATE.k ? '<button class="wide" data-own="drop">Remove it</button>' : ''}`
  );
}
const formItem = () => cleanItem({ ...FORM_STATE.x, n: cleanName(FORM_STATE.x.n) || 'It' }, FORM_STATE.job);
function week() {
  const e = document.getElementById('wk');
  if (e) {
    const t = drawSafely(weekSay, shownModel, formItem(), FORM_STATE.job, state.act.air);
    e.innerHTML = t;
    e.hidden = !t;
  }
}
// typing changes the green line at once. Leaving a box puts its number within reason
function formType(e, done) {
  const [f, i] = e.dataset.of.split('.'),
    x = FORM_STATE.x;
  if (f == 'n') {
    x.n = e.value;
    if (done) e.value = x.n = cleanName(x.n);
    return;
  }
  if (e.tagName == 'SELECT') {
    if (f == 'mo')
      x.mo =
        i != null
          ? x.mo.map((m, k) => (k == i ? +e.value : m))
          : e.value == 'mon'
            ? [4, 10]
            : e.value || null;
    else {
      x[f] = e.value;
      if (f == 'e') {
        x.v = EVENT_DEFAULTS[e.value] ?? null;
        x.vx = null;
      }
      if (f == 'at' && e.value == 's' && x.hrs == null) x.hrs = 24;
      if (f == 'lit' && e.value != 'night') x.moon = null;
    }
    ownStay();
    return;
  }
  const raw = e.value.trim() === '' ? NaN : +e.value,
    up = i == 1 || f == 'dew' || (f == 'v' && x.e == 'cold');
  let v = Number.isFinite(raw)
    ? isDeg(f, x)
      ? up
        ? lowestDegreeShownAs(Math.round(raw) + 1) - 1
        : lowestDegreeShownAs(Math.round(raw))
      : raw
    : null;
  if (i != null) {
    const p = Array.isArray(x[f]) ? x[f].slice() : WIDEST_LIMITS[f].slice();
    p[i] = v ?? WIDEST_LIMITS[f][i];
    x[f] = p;
  } else x[f] = v;
  if (done) {
    const c = formItem();
    x[f] = c[f] ?? (i != null ? WIDEST_LIMITS[f].slice() : null);
    settingsDialog()
      .querySelectorAll(`[data-of^="${f}"]`)
      .forEach(o => {
        const [g, k] = o.dataset.of.split('.');
        if (g == f) o.value = formValue(f, k == null ? null : +k);
      });
    if (f == 'snow' && !x.snow == !!settingsDialog().querySelector('[data-of="melt"]')) {
      ownStay();
      return;
    }
  }
  week();
}
// ---- every tap in the pop-up ----
function ownTap(d, b) {
  const [a, v] = d.split(':');
  if (a == 'back') ownBack();
  else if (a == 'more' || a == 'dup') {
    AD = +v;
    ownGo(a);
  } else if (a == 'side') {
    AD = +v;
    ownShow('more');
  } else if (a == 'code') ownGo('code');
  else if (a == 'new')
    openForm({
      title: 'Make your own',
      job: AD,
      pick: true,
      x: { n: '', ic: 'star', ty: 'good', ...DEFAULT_GOOD_RULE }
    });
  else if (a == 'lib') {
    const x = libItem(AD, v);
    openForm({ title: x.n, job: AD, x });
  } else if (a == 'add') {
    if (ownItemsOf(AD).length >= MAX_OWN_ITEMS) return showToast(LIST_FULL_NOTE);
    ownAdd([[sideName(AD), libItem(AD, v)]]);
    ownStay();
    showToast(addedSay(AD));
  } else if (a == 'has' || a == 'edit') {
    const j = a == 'has' ? AD : +v[0],
      x = a == 'has' ? ownItemsOf(AD).find(x => x.l == v) : ownItemsOf(j).find(x => x.k == v.slice(1));
    if (x) openForm({ title: 'Change it', job: j, k: x.k, x: { ...x } });
  } else if (a == 'copy') {
    const x = copyOf(AD, v, state);
    openForm({ title: 'Your copy', job: AD, note: (AD && LEFT_OUT_OF_COPIES[v]) || '', x });
  } else if (a == 'kind') {
    FORM_STATE.job = +v;
    if (FORM_STATE.job && !FORM_STATE.x.ty) FORM_STATE.x.ty = 'good';
    if (!FORM_STATE.job) FORM_STATE.x = { ...DEFAULT_GOOD_RULE, ...FORM_STATE.x };
    ownStay();
  } else if (a == 'ty') {
    const x = FORM_STATE.x;
    if (v != x.ty) {
      FORM_STATE.was = { ...FORM_STATE.was, [x.ty]: x };
      FORM_STATE.x = {
        ...(FORM_STATE.was[v] || DEFAULT_RULES[v]),
        n: x.n,
        ic: x.ic,
        l: x.l,
        mo: x.mo,
        rest: x.rest,
        ty: v
      };
    }
    ownStay();
  } // each kind of rule keeps what was typed in it
  else if (a == 'sea') {
    FORM_STATE.x.sea = !FORM_STATE.x.sea;
    ownStay();
  } else if (a == 'icons') ownGo('icons');
  else if (a == 'ic') {
    FORM_STATE.x.ic = v;
    ownBack();
  } else if (a == 'save') {
    const j = FORM_STATE.job,
      t = sideName(j),
      x = cleanItem(FORM_STATE.x, j);
    if (!x) {
      settingsDialog().querySelector('.err').textContent = 'Give it a name first.';
      settingsDialog().querySelector('.nmi').focus();
      return;
    }
    if (FORM_STATE.k)
      ownPut({ ...state.own, [t]: state.own[t].map(o => (o.k == FORM_STATE.k ? { ...x, k: o.k } : o)) });
    else {
      if (state.own[t].length >= MAX_OWN_ITEMS) return showToast(LIST_FULL_NOTE);
      ownAdd([[t, x]]);
    }
    AD = j;
    ownBack();
    showToast(FORM_STATE.k ? 'Saved' : addedSay(j));
  } else if (a == 'drop') {
    if (!b.classList.contains('sure')) {
      b.classList.add('sure');
      b.textContent = 'Tap again to remove it';
      return;
    }
    const t = sideName(FORM_STATE.job);
    ownPut({ ...state.own, [t]: state.own[t].filter(o => o.k != FORM_STATE.k) });
    ownBack();
    showToast('Removed');
  } else if (a == 'share') {
    SR = new Set(shareable().map(([, x]) => x.k));
    ownGo('share');
  } else if (a == 'pick') {
    SR.has(v) ? SR.delete(v) : SR.add(v);
    ownStay();
  } else if (a == 'send' || a == 'copycode') sendOwn(a == 'send');
  else if (a == 'check') {
    const L = unpackOwn(document.getElementById('cd').value);
    if (!L)
      settingsDialog().querySelector('.msg').textContent =
        'That code isn’t whole. Copy all of it and try again.';
    else gotOwn(L);
  } else if (a == 'want') {
    GT.on[+v] = !GT.on[+v];
    ownStay();
  } else if (a == 'take') {
    const L = GT.L.filter((_, i) => GT.on[i]),
      n = ownAdd(L);
    SHEET_STACK = [];
    settingsDialog().close();
    showToast(
      n < L.length
        ? `Added ${n}. The rest didn’t fit, because a list holds ${MAX_OWN_ITEMS}`
        : `Added ${n == 1 ? L[0][1].n : n}. Change ${n == 1 ? 'it' : 'them'} in Settings`
    );
  }
}
async function sendOwn(link) {
  const code = packOwn(shareable().filter(([, x]) => SR.has(x.k))),
    url = location.origin + location.pathname + '#add=' + code,
    n = SR.size;
  if (link && navigator.share)
    try {
      await navigator.share({
        title: 'For your weather app',
        text: `${n == 1 ? 'A job or activity' : n + ' jobs and activities'} for your weather app`,
        url
      });
      return;
    } catch (e) {
      if (e && e.name == 'AbortError') return;
    }
  try {
    await navigator.clipboard.writeText(link ? url : code);
    showToast(link ? 'Link copied. Paste it in a message' : 'Code copied. Paste it in a message');
  } catch {
    const q = settingsDialog().querySelector('.sheet');
    let t = q.querySelector('textarea');
    if (!t) {
      t = document.createElement('textarea');
      t.rows = 5;
      t.readOnly = true;
      t.setAttribute('aria-label', 'Copy this');
      q.append(t);
    }
    t.value = link ? url : code;
    t.scrollIntoView();
    t.select();
    showToast('Copy the text at the bottom');
  }
}
// ---- what someone sent. It is checked part by part, shown first, and added only on a tap ----
function gotOwn(L) {
  const had = L.map(([t, x]) => state.own[t].some(o => sameItem(o, x)));
  GT = { L, had, on: had.map(h => !h) };
  if (settingsDialog().open) ownGo('got');
  else {
    SHEET_STACK = [];
    ownShow('got');
  }
}
function ownLink() {
  if (!/^#add=/i.test(location.hash)) return;
  const L = unpackOwn(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  if (L) gotOwn(L);
  else showToast('That link didn’t come through whole. Ask for it again');
}
