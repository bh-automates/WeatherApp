// the days for the lake ice estimate as plain records: the date, the day's average in Fahrenheit and the
// snow that fell in inches. A day with no average takes the middle of its high and low. A day with neither
// ends the list, because the running total can't skip a day. Too few days is no answer at all
function cleanLakeDays(j) {
  const d = j && j.daily,
    days = [];
  if (!d || !Array.isArray(d.time)) throw new Error('no lake days');
  const number = v => (typeof v == 'number' && Number.isFinite(v) ? v : null);
  for (let i = 0; i < d.time.length; i++) {
    const mean = number((d.temperature_2m_mean || [])[i]),
      high = number((d.temperature_2m_max || [])[i]),
      low = number((d.temperature_2m_min || [])[i]),
      t = mean ?? (high != null && low != null ? (high + low) / 2 : null);
    if (t == null || !/^\d{4}-\d\d-\d\d$/.test(d.time[i]) || t < -90 || t > 140) {
      if (days.length) break;
      continue;
    }
    days.push({ d: d.time[i], t: +t.toFixed(1), snow: Math.max(0, number((d.snowfall_sum || [])[i]) || 0) });
  }
  if (days.length < 30) throw new Error('too few lake days');
  return { days };
}
