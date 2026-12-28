function drawBestTimesAhead(M, o) {
  const R = outRuns(M, o),
    A = dayActs(M, o),
    D = M.days.map(x => x && x.d),
    of = d => A[D.indexOf(d)] || [],
    tm = nextDate(M.nd),
    ico = (d, L = of(d)) => (L.length ? `<i>${L.map(x => activityButton(M, d, x, 22)).join('')}</i>` : '');
  const row = (t, d) => {
    const r = runOn(R, d),
      L = of(d),
      y = r ? '' : whyNot(M, o, d);
    if (!r && !L.length && !y) return '';
    const b = !r && L.slice().sort((x, z) => z[1].e - z[1].a - (x[1].e - x[1].a))[0];
    return (
      `<div class="la${r || b ? '' : ' no'}"><b>${t}</b><span>` +
      `<strong>${r ? `${r.a == 0 ? 'Now' : 'Best'} ${windowText(r)}, ${degs(M, r)}` : b ? `${b[0].n} ${spanN(b[1])}` : y}</strong>${b && y ? `<small>${y}</small>` : ''}${ico(d)}</span>` +
      `</div>`
    );
  };
  const dark = !M.up && M.nh > 12,
    st = dark && of(M.nd).filter(([a]) => a.lit == 'night'),
    rows = [
      dark
        ? st.length
          ? `<div class="la"><b>Tonight</b><span>` +
            `<strong>${st[0][0].k == 'stars' ? 'Stars' : st[0][0].n} ${spanN(st[0][1])}</strong>${ico(M.nd, st)}</span>` +
            `</div>`
          : ''
        : row('Today', M.nd),
      row('Tomorrow', tm)
    ];
  // the weekend: which day to pick, and whether an earlier one is better than both
  const w = weekdayOf(M.nd),
    sat = D.find(d => d && weekdayOf(d) == 6),
    sun = D.find(d => d && weekdayOf(d) == 0);
  if (w == 0) {
    if (sat && reaches(M, sat)) rows.push(row('Saturday', sat));
  } else if (sat && !(w == 6 && dark)) {
    const a = runOn(R, sat),
      b = sun && runOn(R, sun),
      n = r => (r ? r.e - r.a : 0),
      say = d => dayWord(M, d),
      kb = sun && reaches(M, sun),
      new_ = [sat, sun].filter(d => d && d != M.nd && d != tm);
    const because = d => {
      const i = M.H.findIndex(x => x.d == d && x.pop >= 50 && x.h < 20),
        x = M.H[i];
      if (x && !(i && M.H[i - 1].pop >= 50))
        return (
          `${capitalize(x.kind == 'storms' ? 'storms' : x.kind || (x.t <= 33 ? 'snow' : 'rain'))} ${x.kind == 'storms' ? 'start' : 'starts'} ${say(d)} ` +
          `around ${hourLabel(x.h)}.`
        );
      const y = runOn(R, d) ? '' : whyNot(M, o, d);
      return y
        ? `${dayNameOf(d)}: ${y[0].toLowerCase() + y.slice(1)}.`
        : `${capitalize(say(d))} has fewer good hours.`;
    };
    const early = longest(R.filter(r => r.d < sat && (r.d != M.nd || !dark))),
      list = [sat, sun]
        .filter(d => d && new_.includes(d))
        .map(d => {
          const r = runOn(R, d);
          return r ? `${dayNameOf(d)} ${windowText(r)}, ${degs(M, r)}` : '';
        })
        .filter(Boolean)
        .join('. ');
    let v,
      s = list,
      pick = null;
    if (!reaches(M, sat)) {
      v = '';
    } else if (!kb) {
      v = a
        ? 'Saturday looks good.'
        : `Saturday: ${whyNot(M, o, sat).replace(/^./, c => c.toLowerCase()) || 'no good stretch'}.`;
      s = [list, 'Sunday’s forecast isn’t in yet'].filter(Boolean).join('. ');
      pick = a && sat;
    } else if (!a && !b) {
      v = early
        ? `Do it before the weekend. Best is ${say(early.d)}.`
        : 'Neither day is good for long outside.';
      s = early
        ? `${capitalize(say(early.d))} ${spanN(early)}, ${degs(M, early)}. ${dayNameOf(sat)}: ${(whyNot(M, o, sat) || 'no good stretch').replace(/^./, c => c.toLowerCase())}`
        : whyNot(M, o, sat);
    } else if (n(a) > n(b) + 2) {
      v = `Do it ${say(sat) == 'tomorrow' ? 'Saturday' : say(sat)}. ${because(sun)}`;
      pick = sat;
    } else if (n(b) > n(a) + 2) {
      v = `${w == 6 ? 'Tomorrow' : 'Sunday'} is the better day. ${a && n(a) > 3 ? '' : because(sat)}`.trim();
      pick = sun;
    } else {
      v = 'Either day works.';
      pick = n(a) >= n(b) ? sat : sun;
    }
    if (v)
      rows.push(
        `<div class="la wk"><b>Weekend</b><span>` +
          `<strong>${v}</strong>${s ? `<small>${s}</small>` : ''}${pick && new_.includes(pick) ? ico(pick) : ''}</span>` +
          `</div>`
      );
  }
  const t = !dark && runOn(R, M.nd),
    u = runOn(R, tm),
    h = rows.filter(Boolean).join('');
  return (
    h &&
    foldSec(
      'best',
      'Best times outside',
      `<div class="las">${h}</div>`,
      t ? 'Today ' + spanN(t) : u ? 'Tomorrow ' + windowText(u) : ''
    )
  );
}
const jobIcon = (j, z = 26) =>
  `<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${j.i}</svg>`;
function drawHouseJobs(M, o, done, undo) {
  if (o.show === false) return ''; // the one switch for all of them. The single switches and limits are kept while it is off
  const L = jobsLeft(M, o, done);
  if (!L.length && !undo) return '';
  return foldSec(
    'jobs',
    'Around the house',
    L.map(
      j =>
        `<div class="jb">${jobIcon(HOUSE_JOBS.find(x => x.k == j.k))}<span><b>${j.t}</b>` +
        `<strong>${j.by}</strong><small>${j.y}</small></span><button class="tick" data-job="${j.k}" ` +
        `aria-label="${j.t}: tick off"><i></i></button></div>`
    ).join('') +
      (undo ? `<p class="undo">${undo} is ticked off. <button data-job="undo">Undo</button></p>` : ''),
    L.length ? L.length + ' to do' : 'All done'
  );
}
