function drawHeatmaps(model) {
  const D = model.days.map((d, i) => [i ? shortDay(d ? d.d : model.nd) : 'Today', d]).filter(x => x[1]);
  const tell = (i, j) => {
    const p = D[i][1].per[j],
      n = `${D[i][0]}, ${model.parts[j][0].toLowerCase()}`;
    if (!p || p.empty) return `${n}: ${p ? 'already over' : 'no forecast yet'}`;
    return (
      `${n}: ` +
      [
        p.tx == null ? '' : model.parts[j][4] + ' ' + degreesText(p.tx),
        p.sky == null ? '' : Math.round(p.sky) + '% cloud',
        p.pop == null ? '' : p.pop + '% chance of rain or snow',
        p.wind == null ? '' : `wind up to ${p.wind} mph`
      ]
        .filter(Boolean)
        .join(', ')
    );
  };
  const map = ([cl, name, unit, of, least]) => {
    const V = D.map(([, d]) => d.per.map(p => (!p || p.empty ? null : of(p)))),
      A = V.flat().filter(v => v != null);
    if (!A.length) return '';
    const hi = Math.max(...A),
      lo = Math.min(...A),
      T = !least,
      at = v =>
        T
          ? hi - lo < 1
            ? 0.5
            : 0.07 + (0.93 * (v - lo)) / (hi - lo)
          : v < 0.5
            ? 0
            : 0.07 + (0.93 * v) / Math.max(hi, least),
      say = v => (T ? degreesText(v).replace('°', '') : Math.round(v));
    const box = (v, i, j) =>
      `<i${v == null ? ' class="hn"' : ` style="--a:${at(v).toFixed(2)}"`} data-hb="${i * 4 + j}" data-say="${tell(i, j)}"></i>`;
    return (
      `<div class="hm ${cl}" role="img" aria-label="${name} by part of the day over 7 ` +
      `days, ${T ? `${say(lo)} to ${say(hi)} degrees` : `up to ${say(hi)} ${unit}`}">` +
      `<h4>${name}</h4>${V.map((r, i) => r.map((v, j) => box(v, i, j)).join('')).join('')}</div>`
    );
  };
  const o = HEATMAPS.map(map).join('');
  return (
    o &&
    `<section class="hms" id="heat"><h3 class="hmt">Heatmaps</h3><div class="hm3"><div class="hd"><h4>` +
      `</h4>${D.map(x => `<b>${x[0].split(' ')[0]}</b>`).join('')}</div>${o}</div></section>`
  );
}
// inches under the percent in one of today's blocks, only for the kinds that are switched on and on the way
const blockAmt = (model, x) =>
  AMOUNT_KEYS.filter(k => model.amt[k] && x[k] && x[k].v >= AMOUNT_KINDS[k].min)
    .map(k => {
      const t = AMOUNT_KINDS[k].say(x[k].v);
      return `<small>${AMOUNT_KINDS[k].ic(12)}<span class="vh">${AMOUNT_KINDS[k].name} </span>${t}${x[k].part ? '+' : ''}${t == 'trace' ? '' : ' in'}</small>`;
    })
    .join('');
function drawToday(model) {
  const d = model.days[0],
    [lo, w] = tempSwing(d),
    sp = Math.max(8, w || 0);
  return (
    `<section id="today"><h2>Today</h2><div ` +
    (`class="big4">` +
      model.parts
        .map((p, i) => {
          const x = d.per[i];
          if (!x) return '';
          const n = `<span class="nm">${p[0]}<small>${
            x.past
              ? 'Earlier today'
              : i == model.curP
                ? 'Now to ' +
                  hourLabel(p[3] % 24)
                    .replace(' ', '')
                    .toLowerCase()
                : p[1]
          }</small></span>`;
          return x.empty
            ? `<div class="p past">${n}<span class="gone">Already over</span></div>`
            : `<div ` +
                `class="p${i == model.curP ? ' now' : ''}${x.past ? ' past' : ''}">${drawHump(x, lo - sp * 0.15, sp * 1.3, 'gt' + i)}${n}<span ` +
                `class="T">${degreesText(x.tx)}` +
                (x.at == null ? '' : `<small>${p[4]}<u>, ${hourLabel(x.at)}</u></small>`) +
                `</span><span class="m"><span>${skyIcon(x.sky, x.dark, 24)}` +
                (x.sky == null ? '–' : CLOUD_WORDS[cloudLevel(x.sky)]) +
                (`</span>` +
                  `<span>${arrowIcon(x.dir, x.wind, 16)}${x.dir || ''} ${valueText(x.wind)}</span>${!x.past && x.uv >= 0.5 ? uvTag(x.uv) : ''}</span>` +
                  `<i ` +
                  `class="r${rainChanceLevel(x.pop)}">${valueText(x.pop, '%')}${x.past ? '' : blockAmt(model, x)}</i>` +
                  `</div>`);
        })
        .join('') +
      `</div>`) +
    `</section>`
  );
}
