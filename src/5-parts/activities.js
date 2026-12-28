const activityIcon = (a, z = 24) =>
  `<svg class="aci" width="${z}" height="${z}" viewBox="0 0 24 24" aria-hidden="true">${a.i}</svg>`;
// one icon to tap for its name and hours. A dashed edge: it fits as far as anyone can tell, but a forecast
// stops short
const activityButton = (model, d, [a, r, g], z) => {
  const t = `${a.n}, ${d == model.nd ? 'today' : shortDay(d)}: ${longSpan(r)}${g ? `. The ${g} forecast doesn’t reach that far yet` : ''}`;
  return `<button data-say="${t}" aria-label="${t}" title="${t}"${g ? ' class="du"' : ''}>${activityIcon(a, z)}</button>`;
};
// under the 5 days: just the icons, two across, in a section that folds
function dayIcons(model, o) {
  if (!activitiesShown(o).length) return '';
  const A = dayActs(model, o),
    D = model.days
      .slice(0, 5)
      .map((x, i) => x && [x.d, A[i]])
      .filter(Boolean),
    told = d => model.H.some(h => h.d == d && h.wind != null && h.pop != null);
  const N = [
    model.airErr ? 'Air quality didn’t answer, so it isn’t counted.' : '',
    model.gndErr
      ? `${activitiesShown(o)
          .filter(a => a.snow != null)
          .map(a => a.n)
          .join(' and ')} left out, because the snow readings didn’t come.`
      : ''
  ]
    .filter(Boolean)
    .join(' ');
  return foldSec(
    'good',
    'Good to do',
    `<div ` +
      (`class="d5">` +
        D.map(
          ([d, L]) =>
            `<div>` +
            (L.map(x => activityButton(model, d, x, 24)).join('') || `<em>${told(d) ? 'None' : '–'}</em>`) +
            `</div>`
        ).join('') +
        `</div>${N ? `<p class="cap">${N}</p>` : ''}`)
  );
}
// at the end of each row of the 7 days: small icons (on a phone, eight at most in the space of six), and one
// tap on a day names them all with their hours
function weekIcons(model, o) {
  if (!activitiesShown(o).length) return null;
  return dayActs(model, o).map((L, i) => {
    const x = model.days[i];
    if (!x) return '';
    const n = i ? shortDay(x.d) : 'Today',
      t = L.length
        ? `${n}: ${L.map(([a, r]) => `${a.s.toLowerCase()} ${r.a == 0 ? 'now ' : ''}${windowText(r)}`).join(', ')}`
        : '';
    return (
      `<td ` +
      (`class="ga">` +
        (t
          ? `<button data-say="${t}" aria-label="Good to do, ${t}"${L.length > 6 ? ' class="mny"' : ''}>` +
            L.map(
              ([a, , g], k) =>
                `<span class="${g ? 'du' : ''}${L.length > 8 && k > 6 ? ' xt' : ''}">${activityIcon(a, 19)}</span>`
            ).join('') +
            `` +
            (L.length > 8 ? `<em class="mr">+${L.length - 7}</em>` : '') +
            `</button>`
          : `<em>` +
            (model.H.some(h => h.d == x.d && h.wind != null && h.pop != null) ? 'None' : '–') +
            `</em>`) +
        `</td>`)
    );
  });
}
