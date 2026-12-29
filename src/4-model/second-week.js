// ---- 14 days: the week every tab shows, then days 8 to 14 from the computer models ----
// days 8 to 14 counted from today, in order. Every one of the seven must have a high and a low, or the answer
// is null: a table with a gap in it would be worse than no table. What is saved is checked here, so a damaged
// copy counts as missing
function secondWeekDays(kept, today) {
  const saved = kept && Array.isArray(kept.days) ? kept.days : [],
    found = [];
  let date = today;
  for (let dayNumber = 1; dayNumber <= 14; dayNumber++, date = nextDate(date)) {
    if (dayNumber < 8) continue;
    const day = saved.find(x => x && x.d === date);
    if (!day || numberOrNull(day.hi) == null || numberOrNull(day.lo) == null) return null;
    found.push({ d: date, hi: day.hi, lo: day.lo, pop: numberOrNull(day.pop) });
  }
  return found;
}
// one row for each of the 14 days: its name, its high, its low and its highest chance of rain or snow.
// The first week is the forecast the other tabs show: the same high and low as the 5 days, and the highest of
// the four chances in the 7 days. Today counts only the parts of the day still to come, so a wet morning
// that is over does not make the evening look wet. far marks days 8 to 14, which are less certain
function fourteenDayRows(model) {
  const week = model.days.filter(Boolean).map(day => ({
    name: day.d == model.nd ? 'Today' : shortDay(day.d),
    hi: day.hi,
    lo: day.lo,
    pop: highest(day.per.filter(part => part && !part.empty && !part.past).map(part => part.pop)),
    far: false
  }));
  return week.concat(
    model.secondWeek.map(day => ({ name: shortDay(day.d), hi: day.hi, lo: day.lo, pop: day.pop, far: true }))
  );
}
