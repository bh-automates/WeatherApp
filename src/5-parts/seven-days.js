// id: a name for the shape's gradient, its own on the page and the same at every drawing
function drawHump(p, lo, sp, id) {
  const n = p.ln.length - 1,
    L = p.ln
      .map((v, i) =>
        v == null ? null : [n ? (i / n) * 100 : 0, Math.max(2, Math.min(100, 100 - ((v - lo) / sp) * 100)), v]
      )
      .filter(Boolean);
  if (!L.length) return '';
  if (L.length < 2) L.push([100, L[0][1], L[0][2]]);
  const f = v => v.toFixed(1),
    S = [];
  // colors four times an hour, so a fast change still blends; the ones that repeat both neighbors are left
  // out
  L.forEach((q, i) => {
    const r = L[i + 1];
    for (let k = 0; k < (r ? 4 : 1); k++)
      S.push([
        ((q[0] + (r ? ((r[0] - q[0]) * k) / 4 : 0)) / 100).toFixed(3),
        blend(q[2] + (r ? ((r[2] - q[2]) * k) / 4 : 0)).join()
      ]);
  });
  const G = S.filter((q, i) => !i || i == S.length - 1 || q[1] != S[i - 1][1] || q[1] != S[i + 1][1])
    .map(([x, c]) => {
      const [a, b, k] = c.split(',');
      return `<stop offset="${x}" style="--a:${a}${b ? `;--b:${b};--k:${k}%" class="bl` : ''}"/>`;
    })
    .join('');
  return (
    `<svg class="shp" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path ` +
    `d="M${f(L[0][0])} 100L${L.map(q => f(q[0]) + ' ' + f(q[1])).join('L')}L${f(L[L.length - 1][0])} ` +
    `100Z" fill="url(#${id})"/><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" ` +
    `x2="100" y2="0">${G}</linearGradient></svg>`
  );
}
function sevenDayCell(p, lo, sp, id) {
  if (!p) return '<td class="none">–</td>';
  if (p.empty) return '<td class="none past">Past</td>';
  return (
    `<td class="hs${p.night ? ' ov' : ''}${p.past ? ' past' : ''}">${drawHump(p, lo, sp, id)}<div><b ` +
    `style="color:${bandTextColor(tempBandOf(p.t))}">${degreesText(p.tx)}</b>${arrowIcon(p.dir, p.wind, 16)}</div>` +
    `<div>${skyIcon(p.sky, p.dark, 20)}<i class="r${rainChanceLevel(p.pop)}">${valueText(p.pop, '%')}</i>` +
    `</div></td>`
  );
}
function drawSevenDays(model, G) {
  // G: what is good to do each day, a last column when it is given
  // one scale for the whole week: the warmest hour of all the days stands highest and the coldest lowest, so
  // the days can be compared, and no shape reaches the edge of its row
  const S = model.days
      .filter(Boolean)
      .map(tempSwing)
      .filter(x => x[1] != null),
    wl = lowest(S.map(x => x[0])) || 0,
    wd = Math.max(8, (highest(S.map(x => x[0] + x[1])) || 0) - wl);
  return (
    `<section id="seven"><h2>7 days by time of day</h2><table class="grid${G ? ' gA' : ''}"><thead><tr>` +
    `<th><span class="vh">Day</span>` +
    (`</th>` +
      model.parts
        .map(
          (p, i) =>
            `<th scope="col" class="${i == model.curP ? 'cur' : ''}">${p[0]}<small><b>${capitalizeFirst(p[4])}</b> ${p[1]}</small></th>`
        )
        .join('') +
      `` +
      (G ? '<th scope="col" class="gh">Good<small>to do</small></th>' : '') +
      `</tr>`) +
    `</thead>` +
    (`<tbody>` +
      model.days
        .map((d, i) =>
          d
            ? `<tr><th scope="row">` +
              (i ? shortDay(d.d).replace(' ', ' <br>') : 'Today') +
              `` +
              (d.uv == null ? '' : `<span class="dUV">${uvTag(d.uv)}</span>`) +
              `</th>` +
              d.per.map((p, j) => sevenDayCell(p, wl - wd * 0.14, wd * 1.24, `gw${i}${j}`)).join('') +
              `${G ? G[i] : ''}</tr>`
            : ''
        )
        .join('') +
      `</tbody>`) +
    `</table></section>`
  );
}
