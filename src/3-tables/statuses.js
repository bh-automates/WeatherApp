// ---- local statuses: the lines under Best times outside that show only where and when they apply. Lake ice
// is one (3-tables/lake-ice.js). These are the other three. Every number they use is here, with its reason ----
// key, name, and the words beside its switch in Settings. The order is the order they stand in
const LOCAL_STATUSES = [
  ['lake', 'Lake ice', 'Lake ice estimate'],
  ['coast', 'Tides and surf', 'Tides and surf'],
  ['water', 'On the water', 'On the water'],
  ['hot', 'Heat', 'Heat'],
  ['dry', 'Dry ground', 'Dry ground']
];
const statusName = k => LOCAL_STATUSES.find(s => s[0] == k)[1];

// ---- on the water: what the wind allows on a small to average lake. The wind limits are the app's own
// cautious choices, not an official table ----
const ON_WATER = {
  from: 6, // the hours of the day it looks at: 6 AM to 9 PM
  to: 21,
  waterDays: 14, // the water is taken to be near the average air temperature of this many days
  cold: 60, // water colder than this takes your breath if you fall in
  warmEnough: 40 // with no past days to go by, it speaks only if every forecast hour is warmer than this
};
// the ladder, easiest upset first: wind and gusts must both stay under these, in mph
const ON_WATER_RUNGS = [
  {
    k: 'paddle',
    name: 'Paddle',
    also: 'canoe, kayak, paddleboard',
    wind: 10,
    gust: 15,
    good: 'Good for paddling',
    line: 'paddling'
  },
  {
    k: 'small',
    name: 'Small boat',
    also: 'fishing boat, small sailboat',
    wind: 15,
    gust: 20,
    good: 'Fine for a small boat',
    line: 'small boats'
  },
  {
    k: 'big',
    name: 'Pontoon or bigger',
    also: 'wind',
    wind: 20,
    gust: 30,
    good: 'Fine for a pontoon or bigger',
    line: 'bigger boats'
  }
];
const ON_WATER_SMALL_PRINT =
  'The app’s own reading of the wind forecast, for a small to average lake. Big lakes build bigger waves in ' +
  'the same wind. The wind limits are the app’s own cautious choices.';

// ---- heat: the National Weather Service's heat index levels, which are measured in shade ----
const HEAT = {
  showsFrom: 90, // it speaks when some hour of the next day feels this hot
  hours: 24,
  warmNight: 80, // a night that stays this warm gives little relief
  sunAdds: 15, // the weather service's own note: full sun can add up to this many degrees
  wakeFrom: 5, // the best hours outside are looked for between these hours
  wakeTo: 22
};
const HEAT_LEVELS = [
  { from: 80, name: 'Caution', says: 'tiring with long effort' },
  { from: 90, name: 'Extreme caution', says: 'cramps, exhaustion possible' },
  { from: 103, name: 'Danger', says: 'heat stroke possible' },
  { from: 125, name: 'Extreme danger', says: 'heat stroke likely' }
];
const HEAT_SMALL_PRINT = 'Levels are the National Weather Service’s heat index, which is measured in shade.';

// ---- dry ground: the top foot of soil as a bucket. Rain fills it, up to what it holds. Each day's drying
// takes some out, and takes less as it empties. How full it is gives the step ----
const DRY_GROUND = {
  holds: 2, // inches of water the top foot of soil holds for plants. The app's own round number for loam
  soaking: 0.5, // a day with this much rain counts as a soaking
  warmWeek: 40, // it speaks only when the last week averaged this warm, and no day of the last two froze
  lookBack: 21, // "rain in the last 3 weeks"
  shown: 30 // days in its chart
};
// how full the bucket is, from fullest. It shows under Best times only at the steps marked `tell`
const DRY_GROUND_STEPS = [
  { k: 'soaked', name: 'Soaked', from: 0.85, tell: true, title: 'Ground is soaked' },
  { k: 'moist', name: 'Moist', from: 0.6, title: 'Ground is moist' },
  { k: 'drying', name: 'Drying', from: 0.4, title: 'Ground is drying' },
  { k: 'dry', name: 'Dry', from: 0.2, tell: true, title: 'Ground is dry' },
  { k: 'hard', name: 'Hard, dry', from: 0, tell: true, title: 'Ground is hard and dry' }
];
const DRY_GROUND_SMALL_PRINT =
  'The app’s own estimate from rain and evaporation, for open ground. Shade, soil and watering change it.';

const STATUS_ICONS = {
  water:
    'M12 3v11M12 4l6 9h-6M12 6l-5 7h5M4 16h16l-2.500 3.500h-11zM2 22c1.700-1.200 3.300-1.200 5 0s3.300 1.200 5 0 3.300-1.200 5 0 3.300 1.200 5 0',
  hot: 'M10 14.200V5a2 2 0 0 1 4 0v9.200a4 4 0 1 1-4 0zM12 9v8M17.500 5h3M17.500 8.500h2M17.500 12h3',
  dry: 'M12 2.500c2.600 3.300 4 5.500 4 7.500a4 4 0 0 1-8 0c0-2 1.400-4.200 4-7.500zM2 17h20M6 17l1.500 2.500L6.500 22M12 17l-1 2 1.500 3M18 17l-1.500 2.500 1 2.500'
};
const statusIcon = (k, size = 26) =>
  `<svg class="aci" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STATUS_ICONS[k]}"/></svg>`;
