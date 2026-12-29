// the days after the week as one record: a list of days, each with its date, its high and low in degrees F
// and its highest chance of rain or snow. A day without both a high and a low is dropped. A chance that did
// not come stays empty
const numberOrNull = value => (typeof value == 'number' && isFinite(value) ? value : null);
function cleanSecondWeek(answer) {
  const daily = answer.daily,
    column = name => (Array.isArray(daily[name]) ? daily[name] : []),
    highs = column('temperature_2m_max'),
    lows = column('temperature_2m_min'),
    chances = column('precipitation_probability_max');
  const days = column('time')
    .map((date, i) => {
      const chance = numberOrNull(chances[i]);
      return {
        d: date,
        hi: numberOrNull(highs[i]),
        lo: numberOrNull(lows[i]),
        pop: chance == null ? null : Math.max(0, Math.min(100, Math.round(chance)))
      };
    })
    .filter(day => /^\d{4}-\d\d-\d\d$/.test(day.d) && day.hi != null && day.lo != null);
  if (!days.length) throw new Error('no second week');
  return { days };
}
