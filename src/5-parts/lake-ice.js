// ---- lake ice: one line under Best times outside that says whether the ice on a small to average lake is
// thick enough yet by the app's estimate. It folds open to the ladder, the last month's temperatures and the
// reasons. It never says the ice is safe: it says stay off, or thick enough by estimate, and to measure ----
const lakeDate = d => `${MONTH_NAMES[+d.slice(5, 7) - 1].slice(0, 3)} ${+d.slice(8)}`,
  inchesOfIce = n => (n < 1 ? 'Under 1 inch' : `About ${n} ${n == 1 ? 'inch' : 'inches'}`),
  daysWord = n => `${n} ${n == 1 ? 'day' : 'days'}`;
// what the estimate says in words: the line for the closed fold, the heading, the two lines under it, whether
// it is a "stay off", and the reasons
function lakeIceWords(L) {
  const reached = L.rung >= 0 ? LAKE_ICE_RUNGS[L.rung] : null,
    next = LAKE_ICE_RUNGS[L.rung + 1],
    why = [];
  if (L.state == 'open') {
    why.push(
      L.coldRun
        ? `Below freezing for ${daysWord(L.coldRun)}, which is not yet long enough for a lake to freeze over.`
        : 'It has not stayed cold long enough for a lake to freeze over.'
    );
  } else {
    why.push(`By this estimate lakes here froze over around ${lakeDate(L.frozeOn)}.`);
    if (L.thaw)
      why.push(
        `Above freezing on ${daysWord(L.thaw.days)} of the last week` +
          `${L.thaw.from == L.thaw.to ? ` (${lakeDate(L.thaw.from)})` : ` (${lakeDate(L.thaw.from)} to ${lakeDate(L.thaw.to)})`}, ` +
          `up to a daily average of ${degreesText(L.thaw.top)}.`
      );
    else if (L.coldRun > 1) why.push(`Below freezing ${daysWord(L.coldRun)} in a row.`);
    if (L.state == 'thawed')
      why.push(
        `It needs ${L.toRefreeze} more ${L.toRefreeze == 1 ? 'day' : 'days'} below freezing before this estimate counts again.`
      );
    if (L.snowOnIce >= 3)
      why.push(
        `About ${L.snowOnIce} inches of snow has fallen on the ice. ` +
          (L.slowed
            ? 'Snow keeps the cold out, so this estimate is lower than the cold alone would give.'
            : 'Snow on the ice slows the freeze.')
      );
    if (L.snowOnIce >= 3 && L.thaw)
      why.push('Where snow has melted and frozen again into white ice, double every number here.');
    if (L.state == 'reached' && next) why.push(`Not yet ${next.say}: wait for ${next.inches} inches.`);
  }
  if (L.thawAhead)
    why.push(`A thaw is forecast from ${lakeDate(L.thawAhead)}. Expect this to go back to stay off.`);
  return L.state == 'open'
    ? {
        bad: true,
        head: 'stay off, no ice yet',
        title: 'Stay off: no ice yet',
        now: 'No ice cover yet, by estimate',
        note: 'On foot needs 4 inches of new, clear ice.',
        why
      }
    : L.state == 'thawed'
      ? {
          bad: true,
          head: 'stay off after the thaw',
          title: 'Stay off after the thaw',
          now: `${inchesOfIce(L.inches)} by estimate, but weakened`,
          note: 'Thawed ice is weaker than its thickness says.',
          why
        }
      : L.state == 'thin'
        ? {
            bad: true,
            head: `stay off, ${inchesOfIce(L.inches).toLowerCase()}`,
            title: 'Stay off the ice',
            now: `${inchesOfIce(L.inches)} by estimate`,
            note: 'On foot needs 4 inches of new, clear ice.',
            why
          }
        : {
            bad: false,
            head: `${inchesOfIce(L.inches).toLowerCase()}, ${L.rung ? 'up to ' + reached.say.replace('for ', '') : 'on foot only'}`,
            title: `Thick enough ${reached.say}, by estimate`,
            now: `${inchesOfIce(L.inches)} by estimate`,
            note: 'Measure before you go, and as you go.',
            why
          };
}
// one line for an activity that waits on the ice: where the estimate stands now
const lakeIceNow = model =>
  model.lake
    ? `Lake ice now: ${lakeIceWords(model.lake).now.toLowerCase()}.`
    : 'Lake ice: no estimate right now.';
// the last month's daily averages as bars from the freezing line: blue below it, orange above
function lakeDaysChart(shown) {
  const W = 332,
    up = Math.max(1, ...shown.map(x => x.t - 32)),
    down = Math.max(1, ...shown.map(x => 32 - x.t)),
    scale = Math.min(1.2, 24 / up, 34 / down),
    zero = 4 + up * scale,
    step = W / shown.length,
    mid = shown[shown.length >> 1];
  return (
    `<svg class="lic" viewBox="0 0 ${W} ${(zero + down * scale + 20).toFixed(0)}" role="img" aria-label="Daily average ` +
    `temperature, last ${shown.length} days, against freezing">` +
    shown
      .map((x, i) => {
        const h = Math.max(1, Math.abs(x.t - 32) * scale);
        return `<rect class="${x.t > 32 ? 'wm' : 'cd'}" x="${(i * step + 1).toFixed(1)}" y="${(x.t > 32 ? zero - h : zero).toFixed(1)}" width="${(step - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1"/>`;
      })
      .join('') +
    `<path class="frz" d="M0 ${zero.toFixed(1)}H${W}"/><text class="fz" x="${W}" y="${(zero - 4).toFixed(1)}">${degreesText(32)}</text>` +
    `<text x="0" y="${(zero + down * scale + 16).toFixed(1)}">${lakeDate(shown[0].d)}</text>` +
    `<text class="md" x="${W / 2}" y="${(zero + down * scale + 16).toFixed(1)}">${lakeDate(mid.d)}</text>` +
    `<text class="fz" x="${W}" y="${(zero + down * scale + 16).toFixed(1)}">today</text></svg>`
  );
}
const lakeLadder = L =>
  `<div class="lad">` +
  LAKE_ICE_RUNGS.map((r, i) => {
    const ok = L.rung >= i;
    return (
      `<div class="rg ${ok ? 'ok' : 'no'}"><i>${ok ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3.200L13 4.800"/></svg>' : ''}</i>` +
      `<span><b>${r.name}</b>${r.also ? `<small>${r.also}</small>` : ''}</span><em>${r.needs}</em><u>${ok ? 'reached' : 'not yet'}</u></div>`
    );
  }).join('') +
  `</div>`;
function drawLakeIce(model) {
  const L = model.lake;
  // the days did not come: say so where the estimate would be, when it is cold enough to matter
  if (!L)
    return model.lakeErr && model.H.some(x => x.t <= 32)
      ? foldSec(
          'lake',
          'Lake ice',
          `<div class="jb icj">${lakeIceIcon()}<span><b>No estimate right now</b><strong class="bad">The past temperatures ` +
            `did not load</strong><small>Treat the ice as not thick enough until you have measured it.</small></span></div>`,
          `<b class="bad">no estimate right now</b>`
        )
      : '';
  if (!L.season) return '';
  const say = lakeIceWords(L);
  return foldSec(
    'lake',
    'Lake ice',
    // two halves: side by side on a desktop, one under the other on a phone
    `<div class="lig"><div><div class="jb icj">${lakeIceIcon()}<span><b>${say.title}</b>` +
      `<strong${say.bad ? ' class="bad"' : ''}>${say.now}</strong><small>${say.note}</small></span></div>` +
      lakeLadder(L) +
      `</div><div><p class="lil">Daily average temperature, last ${L.shown.length} days</p>${lakeDaysChart(L.shown)}` +
      `<ul class="liw">${say.why.map(w => `<li>${w}</li>`).join('')}</ul></div></div>` +
      `<p class="cap">${LAKE_ICE_SMALL_PRINT}</p>${statusOff('lake')}`,
    say.bad ? `<b class="bad">${say.head}</b>` : say.head
  );
}
