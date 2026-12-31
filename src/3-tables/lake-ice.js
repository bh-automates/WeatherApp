// ---- lake ice: an estimate of how thick the ice on a small to average lake has grown, worked out from the
// daily temperatures of the last three months. It is the app's own estimate. It never says the ice is safe ----
// How the estimate works, in the Army Corps of Engineers' way: every day adds its freezing degrees (32 minus
// the day's average, in Fahrenheit) to a running total, and a day above freezing takes its degrees away.
// Thickness in inches is a number times the square root of that total, counted from the day the lake froze
// over. Every choice below leans toward thinner ice, so the estimate reads low rather than high.
const LAKE_ICE = {
  // how far back the daily temperatures are asked for, and how many of those days the chart shows
  daysBack: 92,
  daysShown: 30,
  // freezing degrees it takes, after the weather turns cold, before a small to average lake freezes over:
  // about five days that average 22 degrees. A cautious choice, not a measured one
  freezeOver: 50,
  // the Corps gives 0.5 to 0.7 for an average lake with snow. The low end is used, and lower still once this
  // many inches of snow have fallen on the ice, because snow keeps the cold out
  growth: 0.5,
  growthUnderSnow: 0.4,
  snowThatSlows: 6,
  // a thaw: a day that averages above this. Two of them in a week, or one very warm day, and the estimate
  // stops counting until it has been below freezing this many days in a row, because thawed ice is weaker
  // than its thickness says
  thawOver: 33,
  warmDay: 40,
  thawDaysInWeek: 2,
  daysToRefreeze: 5
};
// the ladder: what the ice has to carry, the Minnesota DNR's guideline for new, clear ice, and the inches at
// which the app counts it as reached. That is the top of each range
const LAKE_ICE_RUNGS = [
  {
    k: 'foot',
    name: 'On foot',
    also: 'walk, ski, snowshoe, skate',
    needs: '4 in',
    inches: 4,
    say: 'on foot'
  },
  { k: 'sled', name: 'Snowmobile or small ATV', needs: '5 to 7 in', inches: 7, say: 'for a snowmobile' },
  { k: 'side', name: 'Side-by-side', needs: '7 to 8 in', inches: 8, say: 'for a side-by-side' },
  { k: 'car', name: 'Small car', needs: '9 to 10 in', inches: 10, say: 'for a small car' }
];
const LAKE_ICE_SMALL_PRINT =
  'The app’s own estimate from the air temperature, for a small to average lake. Ponds freeze sooner; big, ' +
  'deep or windy lakes and moving water later. It can’t see a lake’s springs or current. Ice is never 100% ' +
  'safe. Guidelines: Minnesota DNR, for new, clear ice.';
const lakeIceIcon = (size = 26) =>
  `<svg class="aci" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 ` +
  `12.500h18M9 8l-1.500 2.300 2 2.200M15.500 8l1 2-1.500 2.500M3 17.500c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0"/></svg>`;
