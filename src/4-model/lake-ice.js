// ---- lake ice: how thick the ice on a small to average lake has grown by estimate, from the days in
// `record` up to `today` (a date in the place's own time). LAKE_ICE in the tables holds every number used and
// says why. Gives nothing when the days don't reach today or don't go back a month ----
function lakeIceOf(record, today) {
  const all = record && record.days,
    at = all ? all.findIndex(x => x.d == today) : -1;
  if (at < LAKE_ICE.daysShown - 1) return null;
  const days = all.slice(0, at + 1),
    ahead = all.slice(at + 1),
    R = LAKE_ICE;
  // the running total of freezing degrees. It starts again from its lowest point, which is the day the
  // weather turned cold. The lake freezes over once the total since then reaches `freezeOver`, and is open
  // again if a thaw takes the total back under it
  let total = 0,
    lowest = 0,
    frozeOn = -1,
    snowOnIce = 0,
    net = 0;
  days.forEach((x, i) => {
    total += 32 - x.t;
    if (total < lowest) lowest = total;
    net = total - lowest;
    if (net < R.freezeOver) {
      frozeOn = -1;
      snowOnIce = 0;
    } else if (frozeOn < 0) frozeOn = i;
    if (frozeOn >= 0 && i > frozeOn) snowOnIce += x.snow;
  });
  const slowed = snowOnIce >= R.snowThatSlows,
    inches =
      frozeOn < 0 ? 0 : Math.floor((slowed ? R.growthUnderSnow : R.growth) * Math.sqrt(net - R.freezeOver));
  // a thaw in the last week, and how long it has been back below freezing since
  const week = days.slice(-7),
    thawDays = week.filter(x => x.t > R.thawOver),
    count = L => {
      let n = 0;
      while (n < L.length && L[L.length - 1 - n].t <= 32) n++;
      return n;
    },
    coldRun = count(days),
    thawed =
      frozeOn >= 0 &&
      (thawDays.length >= R.thawDaysInWeek || week.some(x => x.t >= R.warmDay)) &&
      coldRun < R.daysToRefreeze;
  // the highest rung of the ladder the estimate has reached, when nothing holds it back
  const rung = thawed ? -1 : LAKE_ICE_RUNGS.reduce((a, r, i) => (inches >= r.inches ? i : a), -1),
    warmAhead = ahead.filter(x => x.t > R.thawOver);
  return {
    state: frozeOn < 0 ? 'open' : thawed ? 'thawed' : rung < 0 ? 'thin' : 'reached',
    inches,
    rung,
    frozeOn: frozeOn < 0 ? '' : days[frozeOn].d,
    coldRun,
    thaw: thawDays.length
      ? {
          days: thawDays.length,
          from: thawDays[0].d,
          to: thawDays[thawDays.length - 1].d,
          top: highest(thawDays.map(x => x.t))
        }
      : null,
    toRefreeze: Math.max(0, R.daysToRefreeze - coldRun),
    snowOnIce: Math.round(snowOnIce),
    slowed,
    // a thaw on the way: two days above freezing in the week ahead, or one very warm one
    thawAhead:
      warmAhead.length >= R.thawDaysInWeek || ahead.some(x => x.t >= R.warmDay)
        ? (warmAhead[0] || ahead[0]).d
        : '',
    shown: days.slice(-R.daysShown),
    // worth showing at all: there is ice by estimate, or a day in the last month averaged below freezing
    season: frozeOn >= 0 || days.slice(-R.daysShown).some(x => x.t < 32)
  };
}
