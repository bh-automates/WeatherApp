function nowLine() {
  const k = id(here()),
    o = S.obs[k] || {},
    T = `<b>${degreesText(M.cur.t)}</b>`,
    z = ms => {
      const q = zoned(M.src.tz)(ms);
      return clock(q.h + q.m / 60);
    },
    m = M.obs;
  if (m && m.est)
    return `${T} is an estimate for ${z(m.ms)}, worked out from ${m.n > 1 ? `${m.n} weather stations within ${away(m.far)}` : 'the nearest weather station'} and the forecast’s change since they reported. The closest last measured ${degreesText(m.last.t)} at ${z(m.last.ms)}, ${away(m.last.mi)} away. The number is worked out again every minute, and new readings are looked for every 5.`;
  return `${m ? `${T} was measured at ${z(m.ms)}, ${away(m.mi)} away.` : `${T} is the forecast for this hour. ${SNAP ? '' : asked['o' + k] && !o.err ? 'Checking the weather stations…' : o.err > (o.at || 0) ? 'The weather stations didn’t answer.' : 'No station nearby has a fresh reading.'}`}`;
}
function adjText(M) {
  const a = M.src.adj,
    at = h => Math.round(keepAt(h) * 100) + '%';
  return `${a && Math.abs(a.gap) >= 0.5 ? `Right now it’s ${gapSay(a.gap)} than weather.gov’s forecast, so the hours until ${hourSay(M, a.to)} are ${a.gap > 0 ? 'raised' : 'lowered'}. ` : 'When it’s warmer or colder than weather.gov’s forecast, the next hours are corrected. Right now the two agree. '}The whole gap counts now, ${at(1)} of it in an hour, ${at(3)} in 3 hours, ${at(6)} in 6 and none after 9. Those shares made past forecasts in Minnesota and Wisconsin the most accurate. Dew point is corrected the same way. Tap an hour on the clock to see what it was before.</p><p>Today’s earlier hours are what the nearest station measured. Wind, clouds and rain, the days ahead and official warnings are weather.gov’s own.`;
}
