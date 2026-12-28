function drawCurve(model, t, ks, unit, lab, W = 360, Hh = 84) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    main = ks[0][0],
    all = ks.flatMap(k => hours.map(x => x[k[0]]));
  if (highest(hours.map(x => x[main])) == null) return '';
  let lo = unit == '%' ? 0 : lowest(all),
    hi = unit == '%' ? 100 : highest(all);
  if (unit == ' mph') lo = 0;
  const X = i => (i / Math.max(hours.length - 1, 1)) * W,
    up = Hh < 50 ? 14 : 22,
    Y = v => up + (1 - (v - lo) / (hi - lo || 1)) * (Hh - up - 4);
  const runs = k => {
      const r = [];
      let c = null;
      hours.forEach((x, i) => {
        if (x[k] == null) c = null;
        else {
          if (!c) r.push((c = []));
          c.push([X(i), Y(x[k])]);
        }
      });
      return r;
    },
    ln = r => 'M' + r.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');
  let ax = '';
  hours.forEach((x, i) => {
    if (x.h % 12 == 0 && i > 3 && i < HOURS_AHEAD - 3)
      ax += `<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh + 14}">${x.h ? 'Noon' : shortDay(x.d)}</text>`;
  });
  const pk = hours.reduce(
      (a, b, i) => (b[main] != null && (hours[a][main] == null || b[main] > hours[a][main]) ? i : a),
      0
    ),
    lx = Math.min(Math.max(X(pk), 30), W - 30);
  return (
    `<div class="cv"><h3>${t}<span>${lab}</span></h3><svg viewBox="0 0 ${W} ${Hh + 18}" role="img" ` +
    `aria-label="${t}, next ${HOURS_AHEAD} ` +
    `hours">${ax}${runs(main)
      .map(
        r =>
          `<path class="${ks[0][1]} ar0" d="${ln(r)}L${r[r.length - 1][0].toFixed(1)} ${Hh}L${r[0][0].toFixed(1)} ${Hh}Z"/>`
      )
      .join('')}${ks
      .map(k =>
        runs(k[0])
          .map(r => `<path class="${k[1]} li" d="${ln(r)}"/>`)
          .join('')
      )
      .reverse()
      .join('')}<text ` +
    `class="pk" x="${lx}" ` +
    `y="${Y(hours[pk][main]) - 6}">${unit == '°' ? degreesText(hours[pk][main]) : hours[pk][main] + unit}</text>` +
    `</svg></div>`
  );
}
function amtBars(model, k, W = 360, Hh = 84) {
  const A = AMOUNT_KINDS[k],
    bk = k[0] + 'b',
    hours = model.H.slice(0, HOURS_AHEAD),
    B = [];
  hours.forEach((x, i) => {
    if (x[k] == null) return;
    const l = B[B.length - 1];
    if (l && l.id === x[bk] && l.b == i) ((l.v += x[k]), (l.b = i + 1));
    else B.push({ id: x[bk], a: i, b: i + 1, v: x[k] });
  });
  const tot = B.reduce((s, b) => s + b.v, 0),
    T = A.say(tot);
  if (tot < A.min) return '';
  const more = hours.some(x => x[k] == null) ? '+' : '';
  const X = i => (i / Math.max(hours.length - 1, 1)) * W,
    kn = hours.reduce((a, x, i) => (x[k] == null ? a : i + 1), 0),
    xk = kn < hours.length ? X(kn) : W,
    top = Math.max(...B.map(b => b.v), k == 'snow' ? 1 : 0.1);
  let ax = '';
  hours.forEach((x, i) => {
    if (x.h % 12 == 0 && i > 3 && i < HOURS_AHEAD - 3)
      ax += `<path class="gl" d="M${X(i)} 6V${Hh}"/><text x="${X(i)}" y="${Hh + 14}">${x.h ? 'Noon' : shortDay(x.d)}</text>`;
  });
  return (
    `<div class="cv"><h3>${A.name}<span><b ` +
    `class="${A.txt}">${T}${more} ${T == 'trace' ? 'of snow' : T == '1' ? 'inch' : 'inches'}</b> in ` +
    `all</span></h3><svg viewBox="0 0 ${W} ${Hh + 18}" role="img" aria-label="${A.name}, ` +
    `next ${HOURS_AHEAD} hours: ${T} inches in all${more ? `, not all given yet` : ``}">${ax}<path ` +
    `class="gl" ` +
    (`d="M0 ${Hh}H${xk.toFixed(1)}"/>` +
      (W - xk < 12
        ? ''
        : `<rect class="nay" x="${xk.toFixed(1)}" y="6" width="${(W - xk).toFixed(1)}" height="${Hh - 6}" rx="4"/>` +
          (W - xk < 80
            ? ''
            : `<text x="${((xk + W) / 2).toFixed(1)}" y="${(Hh / 2 + 8).toFixed(1)}">Not given yet</text>`)) +
      `` +
      B.filter(b => b.v >= A.min)
        .map(b => {
          const x0 = X(b.a) + 1,
            x1 = Math.min(X(b.b), W) - 1,
            h = Math.max((b.v / top) * (Hh - 20), 2);
          return (
            `<rect class="${A.box}" x="${x0.toFixed(1)}" y="${(Hh - h).toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>` +
            (x1 - x0 < (k == 'rain' ? 17 : 13)
              ? ''
              : `<text class="pk bv" x="` +
                Math.min(Math.max((x0 + x1) / 2, 12), W - 12).toFixed(1) +
                `" y="${(Hh - h - 4).toFixed(1)}">` +
                (x1 - x0 < 26 ? A.say(b.v).replace(/^0\./, '.') : A.say(b.v)) +
                `</text>`)
          );
        })
        .join('') +
      `</svg>`) +
    `</div>`
  );
}
function chartGroupSummary(model, g, ids) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    top = f => hours.reduce((a, x) => (f(x) != null && (!a || f(x) > f(a)) ? x : a), null),
    dw = x => (x.d == model.nd ? 'today' : shortDay(x.d).slice(0, 3)),
    big = (t, on) => (on ? `<b>${t}</b>` : t),
    NA = 'no answer right now';
  if (g == 'gtemp') {
    const T = hours.map(x => x.t).filter(v => v != null);
    return T.length
      ? `${degreesText(Math.min(...T)).replace('°', '')} to ${degreesText(Math.max(...T))}`
      : '';
  }
  if (g == 'gwet') {
    const p = top(x => x.pop),
      k = ['snow', 'rain'].find(k => {
        const z = model.amt[k] && sumOf(hours, k);
        return z && z.v >= AMOUNT_KINDS[k].min;
      });
    if (k) {
      const z = sumOf(hours, k),
        n = AMOUNT_KINDS[k].say(z.v),
        w = top(x => x[k]);
      return big(
        `${n == 'trace' ? 'a trace' : n + (z.part ? '+' : '') + ' in'} of ${k} ${dw(w)}`,
        (k == 'snow' && z.v >= 1) || (p && p.pop >= 50)
      );
    }
    return !p ? '' : p.pop >= 15 ? big(`${p.pop}% ${dw(p)}`, p.pop >= 50) : 'dry';
  }
  if (g == 'gwind') {
    const f = x => (x.wind == null ? null : Math.max(x.wind, x.gust ?? x.wind)),
      w = top(f);
    return w
      ? big(
          `${w.gust > w.wind ? 'gusts to' : 'up to'} ${f(w)}${w.gust > w.wind ? '' : ' mph'} ${dw(w)}`,
          f(w) >= 35
        )
      : '';
  }
  if (g == 'gsun') {
    const u = ids.includes('uv') && top(x => x.uv),
      a = ids.includes('air') && top(x => x.air),
      o = [
        u && (u.uv < 2.5 ? 'UV low' : big(`UV ${Math.round(u.uv)} ${dw(u)}`, u.uv >= 7.5)),
        a && big(`air ${Math.round(a.air)} ${dw(a)}`, a.air > 100)
      ]
        .filter(Boolean)
        .join(', ');
    return o || NA;
  }
  const z = pressOf(model);
  if (!z || z.F.length < 6) return NA;
  const V = hours.map((x, i) => [x, i ? z.at(x.ms) : z.now[1]]).filter(p => p[1] != null),
    lo = V.reduce((a, b) => (b[1] < a[1] ? b : a)),
    hi = V.reduce((a, b) => (b[1] > a[1] ? b : a)),
    dn = z.now[1] - lo[1],
    up = hi[1] - z.now[1];
  return Math.max(dn, up) < 4 ? 'steady' : dn >= up ? `lowest ${dw(lo[0])}` : `highest ${dw(hi[0])}`;
}
function drawCurves(model, W, Hh, Hs, ids = CHART_KEYS, folds = 0) {
  const am = ids.includes('amt')
      ? AMOUNT_KEYS.filter(k => model.amt[k])
          .map(k => amtBars(model, k, W, Hs || Hh))
          .join('')
      : '',
    z = [W, (am && Hs) || Hh],
    C = {
      air: () => airCurve(model, ...z),
      uv: () => uvCurve(model, ...z),
      amt: () => am,
      pop: () =>
        drawCurve(
          model,
          'Rain, snow and cloud',
          [
            ['pop', 'kr'],
            ['sky', 'kc']
          ],
          '%',
          '<b class="kr">rain or snow</b>, <b class="kc">cloud</b>',
          ...z
        ),
      temp: () =>
        drawCurve(
          model,
          'Temperature',
          [
            ['t', 'kt'],
            ['dew', 'kd']
          ],
          '°',
          '<b class="kt">temperature</b>, <b class="kd">dew point</b>',
          ...z
        ),
      wind: () => windCurve(model, ...z),
      press: () => pressCurve(model, ...z)
    };
  let o = '';
  if (!folds) o = ids.map(k => C[k]()).join('');
  else
    for (let i = 0; i < ids.length;) {
      const g = CHART_GROUPS.find(g => g[2].includes(ids[i])),
        r = [];
      while (i < ids.length && g[2].includes(ids[i])) r.push(ids[i++]);
      let b = r.map(k => C[k]()).join('');
      if (!b) continue;
      const t = g[0] == 'gsun' && r.length < 2 ? (r[0] == 'uv' ? 'UV index' : 'Air quality') : g[1];
      if (b.split('<h3>').length == 2) b = b.replace(`<h3>${t}<span>`, '<h3><span>');
      o += foldSec(g[0], t, b, chartGroupSummary(model, g[0], r));
    }
  return o && `<section id="ahead"><h2>Next ${HOURS_AHEAD} hours</h2>${o}</section>`;
}
