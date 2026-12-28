// ---- the pop-up for adding your own: the ready-made list, one form for making, copying and changing, the icons, and sharing ----
const BK = `<svg ${'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"'}><path d="M14.500 5.500 8 12l6.500 6.500"/></svg>`;
let STK = [],
  AD = 1,
  FM = null,
  SR = null,
  GT = null;
// where Back goes, the side showing (1 for jobs), the item in the form, what to share, what someone sent
const icoI = (k, z = 26) =>
    `<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k] || ICO.star}</svg>`,
  side_ = j => (j ? 'job' : 'act'),
  ownOf = j => S.own[side_(j)];
const topBar = (t, back = 1) =>
  `<h2 class="bt">${back ? `<button class="ib bk" data-own="back" aria-label="Back">${BK}</button>` : ''}<span>${t}</span><button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2>`;
const itemRow = (ic, n, say, main, end) =>
  `<div class="rw"><button class="rb" data-own="${main}">${icoI(ic)}<span><b>${n}</b><small>${say}</small></span></button>${end}</div>`;
// the buttons under the switch in Settings: copy one you have, or add more
const ownBar = j =>
  `<div class="ob"><button data-own="dup:${j}">Duplicate one</button><button class="dn" data-own="more:${j}">Add more</button></div>`;
const ownList = (j, rows) =>
  rows
    ? `<h4>Yours</h4>${rows}<button class="wide" data-own="share">Share yours</button><h4>Came with the app</h4>`
    : '';
const DIALOG = {
  more: 'Add more',
  form: 'Set it up',
  icons: 'Pick an icon',
  dup: 'Duplicate one',
  share: 'Share yours',
  got: 'Add these?',
  code: 'Add from a code'
};
const PAGES = {
  more() {
    const mine = new Set(ownOf(AD).map(x => x.l));
    return (
      topBar('Add more') +
      `<div class="sg" role="group" aria-label="Jobs or activities">${[
        [1, 'House and yard jobs'],
        [0, 'Activities']
      ]
        .map(
          ([j, t]) =>
            `<button data-own="side:${j}" class="${j == AD ? 'on' : ''}" aria-pressed="${j == AD}">${t}</button>`
        )
        .join('')}</div>
  <button class="mk1" data-own="new"><i>+</i><span><b>Make your own</b><small>Name it, pick an icon, set its weather</small></span></button>
  <p class="cap up">Or start from one of these. Tap + to add it as it is, or tap its name to change it first.</p>
  ${(AD ? LIBJ : LIBA)
    .map(
      ([g, L]) =>
        `<h4>${g}</h4>${L.map(([k]) => {
          const x = libItem(AD, k),
            on = mine.has(k);
          return itemRow(
            x.ic,
            x.n,
            ruleSay(x, AD),
            `lib:${k}`,
            `<button class="plus${on ? ' on' : ''}" data-own="${on ? 'has' : 'add'}:${k}" aria-label="${on ? x.n + ' is on your list. Change it' : 'Add ' + x.n}">${on ? '✓' : '+'}</button>`
          );
        }).join('')}`
    )
    .join('')}
  <button class="wide" data-own="code">Add from a code someone sent</button>`
    );
  },
  dup() {
    const L = AD ? JOBS : ACT;
    return (
      topBar('Duplicate one') +
      `<p class="cap up">Your copy starts with the same rule. The one you copy stays as it is.</p>${L.filter(
        x => x.own
      )
        .concat(L.filter(x => !x.own))
        .map(
          x =>
            `<div class="rw"><button class="rb" data-own="copy:${x.k}">${icoI(x.own ? x.ic : x.k)}<span><b>${x.n}</b><small>${AD && !x.own ? jobSay(x.k, S.job) : ruleSay(AD || x.own ? x : rules(S.act, x.k), AD)}</small></span><em>${BK}</em></button></div>`
        )
        .join('')}`
    );
  },
  form() {
    return topBar(FM.title) + formBody();
  },
  icons() {
    return (
      topBar('Pick an icon') +
      ICOS.map(
        ([t, L]) =>
          `<h4>${t}</h4><div class="gd">${L.map(k => `<button data-own="ic:${k}" class="${k == FM.x.ic ? 'on' : ''}" aria-label="${k}" aria-pressed="${k == FM.x.ic}">${icoI(k, 27)}</button>`).join('')}</div>`
      ).join('')
    );
  },
  share() {
    const A = shareable(),
      L = A.filter(([t, x]) => SR.has(x.k)),
      n = L.length;
    return (
      topBar('Share yours') +
      `<p class="cap up">Send these to someone, or to your other phone or computer.</p>${A.map(([t, x]) => pickRow(`pick:${x.k}`, SR.has(x.k), x, t == 'job')).join('')}
  ${n ? `<button class="wide dn" data-own="send">Send the link</button><button class="wide" data-own="copycode">Copy it as a code</button>` : '<p class="cap">Turn on at least one to share it.</p>'}<p class="cap">The link holds only ${n == 1 ? 'this item' : 'these items'}. Your places and other settings aren’t in it. Someone without the app gets the app along with ${n == 1 ? 'it' : 'them'}. On an iPhone with the app on its home screen, send the code instead, because links open in Safari there.</p>`
    );
  },
  got() {
    const n = GT.on.filter(Boolean).length;
    return (
      topBar(`Add ${GT.L.length == 1 ? 'this' : 'these ' + GT.L.length}?`, STK.length) +
      `<p class="cap up">Someone shared ${GT.L.length == 1 ? 'this' : 'these'} with you. Nothing is added until you say so.</p>${GT.L.map(([t, x], i) => pickRow(`want:${i}`, GT.on[i], x, t == 'job', GT.had[i] ? 'Already on your list' : t == 'job' ? 'House and yard job' : 'Activity')).join('')}
  <button class="wide dn" data-own="take"${n ? '' : ' disabled'}>${n == GT.L.length && n > 1 ? (n == 2 ? 'Add both' : `Add all ${n}`) : n == 1 ? 'Add it' : `Add ${n}`}</button><button class="wide" data-do="close">Not now</button>`
    );
  },
  code() {
    return (
      topBar('Add from a code') +
      '<p class="cap up">Paste the code or the whole link that someone sent you.</p><textarea id="cd" rows="5" aria-label="Code or link" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="msg" role="status"></p><button class="wide dn" data-own="check">See what’s in it</button>'
    );
  }
};
const pickRow = (d, on, x, job, tag) =>
  `<button class="tg pk1" role="switch" aria-checked="${!!on}" data-own="${d}">${icoI(x.ic)}<span><b>${x.n}</b>${tag ? `<small>${tag}</small>` : ''}<small>${ruleSay(x, job)}</small></span><i></i></button>`;
const shareable = () => [...S.own.job.map(x => ['job', x]), ...S.own.act.map(x => ['act', x])];
// ---- moving between the pages of the pop-up. Settings comes back with the same parts open and at the same place ----
const sheetAt = () => {
  const b = dlg().querySelector('.sheet');
  return {
    sh: SH,
    y: b ? b.scrollTop : 0,
    open: [...dlg().querySelectorAll('details[open]')].map(x => x.dataset.k)
  };
};
function ownShow(sh, y = 0, open = []) {
  const q = dlg();
  SH = sh;
  if (sh == 'set') q.innerHTML = sheet();
  else q.innerHTML = `<div class="sheet own" tabindex="-1">${PAGES[sh]()}</div>`;
  q.setAttribute('aria-label', sh == 'set' ? 'Settings' : DIALOG[sh]);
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
  STK.push(sheetAt());
  ownShow(sh);
  const b = dlg().querySelector('.bk');
  if (b) b.focus({ preventScroll: true });
}
function ownBack(n = 1) {
  let p = null;
  while (n-- > 0 && STK.length) p = STK.pop();
  if (p) ownShow(p.sh, p.y, p.open);
  else dlg().close();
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
    const n = dlg().querySelector(k);
    if (n) n.focus({ preventScroll: true });
  }
}
// ---- keeping them ----
let ownN = 0;
const newKey = () =>
  'u' + Date.now().toString(36) + (ownN++).toString(36) + Math.floor(Math.random() * 1296).toString(36);
function ownPut(o) {
  S.own = setOwn(o);
  S.act = cleanAct(S.act);
  S.job = cleanJob(S.job);
  save();
  shown = '';
  draw();
  checkSides();
}
function ownAdd(L) {
  let n = 0;
  const o = { act: S.own.act.slice(), job: S.own.job.slice() };
  for (const [t, x] of L)
    if (o[t].length < MAXOWN) {
      o[t].push({ ...x, k: newKey() });
      n++;
    }
  ownPut(o);
  return n;
}
const FULL = `That’s ${MAXOWN}, which is as many as it can hold. Remove one first`,
  addedSay = j =>
    j
      ? S.job.show
        ? 'Added. It shows when the weather calls for it'
        : 'Added. House and yard jobs are switched off right now'
      : S.act.show
        ? 'Added. It shows on days that suit it'
        : 'Added. Activity icons are switched off right now';
function openForm(o) {
  FM = { note: '', k: '', pick: false, ...o };
  ownGo('form');
}
const isDeg = (f, x) =>
  f == 'f' ||
  f == 'dew' ||
  f == 'hi' ||
  (f == 'v' && FM.job && x.ty == 'ev' && (x.e == 'cold' || x.e == 'hot'));
const fVal = (f, i) => {
  const x = FM.x,
    v = i == null ? x[f] : Array.isArray(x[f]) ? x[f][i] : null;
  if (v == null || (WIDE[f] && v == WIDE[f][i]) || (f == 'p' && v >= 100)) return '';
  return isDeg(f, x) ? shownDegrees(v) : v;
};
const inp = (f, i, t, ph = 'any', dec) =>
  `<input type="number" inputmode="${dec ? 'decimal' : 'numeric'}" step="any" value="${fVal(f, i)}" placeholder="${ph}" data-of="${f}${i == null ? '' : '.' + i}" aria-label="${t}${i == null ? '' : i ? ', most' : ', least'}">`;
const row1 = (f, t, u, ph, dec) =>
    `<div class="lmr"><span>${t}</span>${inp(f, null, t, ph, dec)}<u>${u}</u></div>`,
  row2 = (f, t, u) =>
    `<div class="lmr"><span>${t}</span>${inp(f, 0, t)}<em>to</em>${inp(f, 1, t)}<u>${u}</u></div>`;
const sel = (f, t, v, L) =>
  `<div class="lmr"><span>${t}</span><select data-of="${f}" aria-label="${t}">${L.map(([k, n]) => `<option value="${k}"${k == v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`;
function seasonRows(x) {
  const m = x.mo,
    k = m == 'grow' ? 'grow' : m ? 'mon' : '';
  return (
    sel('mo', 'Time of year', k, [
      ['', 'All year'],
      ['grow', 'Growing season'],
      ['mon', 'Certain months']
    ]) +
    (k == 'mon'
      ? sel(
          'mo.0',
          'From',
          m[0],
          MON.map((n, i) => [i + 1, n])
        ) +
        sel(
          'mo.1',
          'Through',
          m[1],
          MON.map((n, i) => [i + 1, n])
        )
      : k == 'grow'
        ? '<p class="cap">Mild days with no frost in the forecast.</p>'
        : '')
  );
}
function formBody() {
  const x = FM.x,
    j = FM.job,
    good = !j || x.ty == 'good',
    deg = degreeSign(),
    E = EV[x.e] || EV.rain;
  const F = good
    ? row2('f', 'Feels like', deg) +
      row2('w', 'Wind', 'mph') +
      row1('p', 'Chance of rain or snow up to', '%') +
      row1('r', 'Good hours in a row, at least', 'hrs', '2') +
      row1('db', 'Dry before it, at least', 'hrs', '0') +
      row1('da', 'Dry after it, at least', 'hrs', '0') +
      (j ? row1('soon', 'Only if rain follows within', 'days', '–') : '') +
      sel('lit', 'Time of day', x.lit || 'day', Object.entries(LITS)) +
      (j ? seasonRows(x) : '') +
      `<details class="fold" data-k="xtra"><summary><h3>More limits<span>${['g', 'dew', 'sky', 'air', 'snow', 'moon'].filter(f => x[f] != null).length + (x.sea ? 1 : 0) || 'None'} set</span></h3></summary>${row1('g', 'Gusts up to', 'mph')}${row1('dew', 'Dew point up to', deg)}${row2('sky', 'Cloud', '%')}${row1('air', 'Air quality up to', '')}${x.lit == 'night' ? row1('moon', 'Moon lit up to', '%') : ''}${j ? '' : row1('snow', 'Snow on the ground, at least', 'in') + (x.snow ? row1('melt', 'Snow lost to melting, up to', '%') + row1('back', 'Look back over', 'days', '5') : '') + `<button class="tg" role="switch" aria-checked="${!!x.sea}" data-own="sea"><span>It’s on the water</span><i></i></button>`}</details>`
    : x.ty == 'ev'
      ? sel(
          'e',
          'What weather',
          x.e,
          Object.entries(EV).map(([k, v]) => [k, v[0]])
        ) +
        (x.e == 'storm'
          ? ''
          : row1(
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
        (E[1] == 'in' ? row1('vx', 'No more than', 'in', 'any', 1) : '') +
        sel('at', 'When to do it', x.at, Object.entries(ATS)) +
        (x.at == 's' ? row1('hrs', 'And after that, wait', 'hrs', '0') : '') +
        seasonRows(x)
      : row1('v', 'Less rain than', 'in', '', 1) +
        row1('days', 'Over the next', 'days', '3') +
        row1('hi', 'Highs of at least', deg) +
        seasonRows(x);
  return `${
    FM.pick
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
  <div class="two1"><label><small>Name</small><input class="nmi" value="${esc(x.n || '')}" maxlength="40" data-of="n" placeholder="${j ? 'Such as Wash the car' : 'Such as Golf'}" autocomplete="off"></label><div><small>Icon</small><button class="icb" data-own="icons" aria-label="Change the icon">${icoI(x.ic, 26)}${BK}</button></div></div>
  ${
    j
      ? `<h4>When should it show?</h4><div class="sg" role="group" aria-label="When should it show">${[
          ['good', 'Good weather'],
          ['ev', 'Bad weather'],
          ['dry', 'Dry spell']
        ]
          .map(
            ([k, t]) =>
              `<button data-own="ty:${k}" class="${k == x.ty ? 'on' : ''}" aria-pressed="${k == x.ty}">${t}</button>`
          )
          .join(
            ''
          )}</div><p class="cap">${{ good: 'On days that suit it, like washing the car.', ev: 'Before, during or after rain, snow, wind, cold, heat or storms.', dry: 'When little rain is coming, like watering.' }[x.ty]}</p>`
      : '<h4>What counts as good</h4>'
  }
  <div class="fr">${F}${j ? row1('rest', 'Once ticked off, keep it away for', 'days', '0') : ''}</div>${good ? '<p class="cap">Leave a box empty if it doesn’t matter. Dry means no rain or snow, and a chance of 30% or less.</p>' : ''}${FM.note ? `<p class="cap">${FM.note}</p>` : ''}
  <div class="ft"><p class="pv" id="wk" role="status"></p><p class="msg err" role="alert"></p><button class="wide dn" data-own="save">${FM.k ? 'Save' : j ? 'Add to my jobs' : 'Add to my activities'}</button></div>${FM.k ? '<button class="wide" data-own="drop">Remove it</button>' : ''}`;
}
const formItem = () => cleanItem({ ...FM.x, n: cleanName(FM.x.n) || 'It' }, FM.job);
function week() {
  const e = document.getElementById('wk');
  if (e) {
    const t = safe(weekSay, M, formItem(), FM.job, S.act.air);
    e.innerHTML = t;
    e.hidden = !t;
  }
}
// typing changes the green line at once. Leaving a box puts its number within reason
function formType(e, done) {
  const [f, i] = e.dataset.of.split('.'),
    x = FM.x;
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
        x.v = EV0[e.value] ?? null;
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
    const p = Array.isArray(x[f]) ? x[f].slice() : WIDE[f].slice();
    p[i] = v ?? WIDE[f][i];
    x[f] = p;
  } else x[f] = v;
  if (done) {
    const c = formItem();
    x[f] = c[f] ?? (i != null ? WIDE[f].slice() : null);
    dlg()
      .querySelectorAll(`[data-of^="${f}"]`)
      .forEach(o => {
        const [g, k] = o.dataset.of.split('.');
        if (g == f) o.value = fVal(f, k == null ? null : +k);
      });
    if (f == 'snow' && !x.snow == !!dlg().querySelector('[data-of="melt"]')) {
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
    openForm({ title: 'Make your own', job: AD, pick: true, x: { n: '', ic: 'star', ty: 'good', ...GOOD0 } });
  else if (a == 'lib') {
    const x = libItem(AD, v);
    openForm({ title: x.n, job: AD, x });
  } else if (a == 'add') {
    if (ownOf(AD).length >= MAXOWN) return toast(FULL);
    ownAdd([[side_(AD), libItem(AD, v)]]);
    ownStay();
    toast(addedSay(AD));
  } else if (a == 'has' || a == 'edit') {
    const j = a == 'has' ? AD : +v[0],
      x = a == 'has' ? ownOf(AD).find(x => x.l == v) : ownOf(j).find(x => x.k == v.slice(1));
    if (x) openForm({ title: 'Change it', job: j, k: x.k, x: { ...x } });
  } else if (a == 'copy') {
    const x = copyOf(AD, v, S);
    openForm({ title: 'Your copy', job: AD, note: (AD && LEFT[v]) || '', x });
  } else if (a == 'kind') {
    FM.job = +v;
    if (FM.job && !FM.x.ty) FM.x.ty = 'good';
    if (!FM.job) FM.x = { ...GOOD0, ...FM.x };
    ownStay();
  } else if (a == 'ty') {
    const x = FM.x;
    if (v != x.ty) {
      FM.was = { ...FM.was, [x.ty]: x };
      FM.x = { ...(FM.was[v] || RULE0[v]), n: x.n, ic: x.ic, l: x.l, mo: x.mo, rest: x.rest, ty: v };
    }
    ownStay();
  } // each kind of rule keeps what was typed in it
  else if (a == 'sea') {
    FM.x.sea = !FM.x.sea;
    ownStay();
  } else if (a == 'icons') ownGo('icons');
  else if (a == 'ic') {
    FM.x.ic = v;
    ownBack();
  } else if (a == 'save') {
    const j = FM.job,
      t = side_(j),
      x = cleanItem(FM.x, j);
    if (!x) {
      dlg().querySelector('.err').textContent = 'Give it a name first.';
      dlg().querySelector('.nmi').focus();
      return;
    }
    if (FM.k) ownPut({ ...S.own, [t]: S.own[t].map(o => (o.k == FM.k ? { ...x, k: o.k } : o)) });
    else {
      if (S.own[t].length >= MAXOWN) return toast(FULL);
      ownAdd([[t, x]]);
    }
    AD = j;
    ownBack();
    toast(FM.k ? 'Saved' : addedSay(j));
  } else if (a == 'drop') {
    if (!b.classList.contains('sure')) {
      b.classList.add('sure');
      b.textContent = 'Tap again to remove it';
      return;
    }
    const t = side_(FM.job);
    ownPut({ ...S.own, [t]: S.own[t].filter(o => o.k != FM.k) });
    ownBack();
    toast('Removed');
  } else if (a == 'share') {
    SR = new Set(shareable().map(([, x]) => x.k));
    ownGo('share');
  } else if (a == 'pick') {
    SR.has(v) ? SR.delete(v) : SR.add(v);
    ownStay();
  } else if (a == 'send' || a == 'copycode') sendOwn(a == 'send');
  else if (a == 'check') {
    const L = unpackOwn(document.getElementById('cd').value);
    if (!L) dlg().querySelector('.msg').textContent = 'That code isn’t whole. Copy all of it and try again.';
    else gotOwn(L);
  } else if (a == 'want') {
    GT.on[+v] = !GT.on[+v];
    ownStay();
  } else if (a == 'take') {
    const L = GT.L.filter((_, i) => GT.on[i]),
      n = ownAdd(L);
    STK = [];
    dlg().close();
    toast(
      n < L.length
        ? `Added ${n}. The rest didn’t fit, because a list holds ${MAXOWN}`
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
    toast(link ? 'Link copied. Paste it in a message' : 'Code copied. Paste it in a message');
  } catch {
    const q = dlg().querySelector('.sheet');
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
    toast('Copy the text at the bottom');
  }
}
// ---- what someone sent. It is checked part by part, shown first, and added only on a tap ----
function gotOwn(L) {
  const had = L.map(([t, x]) => S.own[t].some(o => sameItem(o, x)));
  GT = { L, had, on: had.map(h => !h) };
  if (dlg().open) ownGo('got');
  else {
    STK = [];
    ownShow('got');
  }
}
function ownLink() {
  if (!/^#add=/i.test(location.hash)) return;
  const L = unpackOwn(location.hash);
  history.replaceState(null, '', location.pathname + location.search);
  if (L) gotOwn(L);
  else toast('That link didn’t come through whole. Ask for it again');
}
