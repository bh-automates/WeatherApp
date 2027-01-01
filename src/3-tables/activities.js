// ---- good to do: every limit must hold ----
// lit: 'gold' is near sunrise and sunset, 'night' is full dark, 'any' is any hour, and nothing is daylight.
// f: feels like, w: wind, g: gusts, p: chance of rain or snow, dew: dew point, sky: cloud, moon: how much of
// it is lit while it is up,
// snow: inches on the ground, melt: how much of the deepest snow of the last 'back' days may be gone, ice:
// inches of lake ice by the app's estimate, with no thaw holding it back, r: good hours in a row. Degrees are
// Fahrenheit
const figureIcon = (c, d) => `<circle cx="${c[0]}" cy="${c[1]}" r="1.7"/><path d="${d}"/>`;
const WATER_CAVEAT =
    'The forecast can’t see waves, water temperature, ice, or wind that blows you away from shore.',
  TRAIL_CAVEAT = 'The forecast can’t see ice, snow or mud on the ground.';
const ACTIVITIES = [
  {
    k: 'walk',
    n: 'Walking',
    s: 'Walk',
    f: [25, 82],
    w: [0, 20],
    p: 30,
    r: 2,
    no: TRAIL_CAVEAT,
    i: figureIcon(
      [12.6, 3.8],
      'M12.400 7.500 11 13.200l3.200 3 1 5M11 13.200l-1.600 4-2.700 4M12.400 8l3 3.200 2.800.6M12 7.800 8.700 9.900l-1 3.300'
    )
  },
  {
    k: 'run',
    n: 'Running',
    s: 'Run',
    f: [30, 68],
    w: [0, 15],
    p: 30,
    dew: 62,
    r: 2,
    no: TRAIL_CAVEAT,
    i: figureIcon(
      [15.6, 4],
      'M13.300 7.700 10.400 13l4.100 2.500-1.300 5.700M10.400 13l-2 3.700H4M13.300 7.700l-4.500.2-2.500 3.400M13.300 7.700l2.700 3.700 3.800-.3'
    )
  },
  {
    k: 'hike',
    n: 'Hiking',
    s: 'Hike',
    f: [35, 80],
    w: [0, 20],
    g: 30,
    p: 25,
    r: 3,
    no: TRAIL_CAVEAT,
    i: figureIcon(
      [12.3, 3.8],
      'M12.300 7.500 11.700 13.200l3 3.200.7 4.800M11.700 13.200l-1.700 4-2.300 4M12.300 8.300l2.900 2.900 ' +
        '3.300.4M18.700 8.500v12.700M9.900 7.300 7 7.900v5.200l2.800-.3'
    )
  },
  {
    k: 'bike',
    n: 'Biking',
    s: 'Bike',
    f: [45, 85],
    w: [0, 15],
    g: 25,
    p: 20,
    r: 2,
    no: TRAIL_CAVEAT,
    i:
      '<circle cx="5.800" cy="16" r="3.700"/><circle cx="18.200" cy="16" r="3.700"/><path d="M5.800 16 9 ' +
      '9.300h6.200l3 6.700M9 9.300l3.300 6.700 2.900-6.700M5.800 16h6.500M7.400 9.300h3M15.200 ' +
      '9.300l-.8-2.800h2.800"/>'
  },
  {
    k: 'photo',
    n: 'Photography',
    s: 'Photos',
    f: [0, 100],
    w: [0, 20],
    p: 30,
    sky: [20, 70],
    r: 1,
    lit: 'gold',
    when: 'Only near sunrise and sunset, when the light is warm and low.',
    i: '<path d="M3.500 8h4L9 5.500h6L16.500 8h4v11.200h-17Z"/><circle cx="12" cy="13.300" r="3.400"/>'
  },
  {
    k: 'stars',
    n: 'Stargazing',
    s: 'Stars',
    f: [10, 85],
    w: [0, 12],
    p: 10,
    sky: [0, 25],
    moon: 50,
    r: 2,
    lit: 'night',
    when: 'Only in full dark. The moon counts only while it is up.',
    no: 'The forecast can’t see street lights, haze or thin high cloud.',
    i:
      '<path d="M10.500 4.200 12.500 9l5.100.4-3.900 3.400 1.200 5-4.400-2.700-4.400 2.700 1.200-5L3.400 ' +
      '9.400 8.500 9ZM19 3v3.600M17.200 4.800h3.600M19.300 16.200v2.800M17.900 17.600h2.800"/>'
  },
  {
    k: 'swim',
    n: 'Swimming',
    s: 'Swim',
    f: [80, 105],
    w: [0, 10],
    p: 20,
    r: 2,
    no: WATER_CAVEAT,
    i:
      '<circle cx="17.200" cy="8.200" r="1.900"/><path d="M3.300 14.700 10.300 11 7.800 7.300l4.700-1.700 ' +
      '4 6.300M2.800 17.300c1.500 0 1.500 1.200 3.100 1.200s1.500-1.200 3-1.200 1.600 1.200 3.100 1.200 ' +
      '1.600-1.200 3.100-1.200 1.500 1.200 3 1.200 1.600-1.200 3.100-1.200"/>'
  },
  {
    k: 'sail',
    n: 'Sailing',
    s: 'Sail',
    f: [55, 92],
    w: [8, 16],
    g: 24,
    p: 30,
    r: 2,
    no: WATER_CAVEAT,
    i: '<path d="M12 3v13M12 3.500c4 3 6.200 7 6.600 11.700H12M9.800 6.500c-2.300 2.500-3.600 5.500-4 8.700h4M3.800 18.200h16.400l-2 2.900H5.800Z"/>'
  },
  {
    k: 'surf',
    n: 'Windsurfing',
    s: 'Windsurf',
    f: [60, 95],
    w: [14, 25],
    g: 33,
    p: 40,
    r: 2,
    no: WATER_CAVEAT,
    i:
      '<path d="M3 20.500c5 .9 12 .9 18-.4M10 20.300 14.300 3c3.700 3.700 5.200 8 4.600 ' +
      '12.600l-7.500-1.900"/><circle cx="6.900" cy="8.300" r="1.600"/><path d="M7 11l.4 4.700 1.400 ' +
      '4.300M7 11.700l4.900.4"/>'
  },
  {
    k: 'surfing',
    n: 'Surfing',
    s: 'Surfing',
    f: [45, 100],
    w: [0, 18],
    g: 28,
    p: 50,
    r: 2,
    coast: true,
    wave: [2, 8],
    when: 'Only on a coast, with waves from 2 to 8 ft and no surf or rip current warning.',
    no: WATER_CAVEAT,
    i: '<path d="M4.500 19.500C9 19 15.500 13.500 19.500 4.500 12 6.500 5.500 12.500 4.500 19.500ZM9 15l6.500-6.500M2 21.500c1.700-1 3.300-1 5 0s3.300 1 5 0"/>'
  },
  {
    k: 'beach',
    n: 'Beach day',
    s: 'Beach',
    f: [70, 98],
    w: [0, 15],
    g: 22,
    p: 20,
    r: 2,
    coast: true,
    wave: [0, 6],
    when: 'Only on a coast, with waves under 6 ft and no surf or rip current warning.',
    no: WATER_CAVEAT,
    i: '<path d="M12 21V9M3.500 11C4.500 6 8 3 12 3s7.500 3 8.500 8c-1.500-1.500-3-1.500-4.200 0-1.300-1.500-2.900-1.500-4.300 0-1.400-1.500-3-1.500-4.300 0-1.200-1.500-2.700-1.500-4.200 0ZM5 21h14"/>'
  },
  {
    k: 'paddle',
    n: 'Paddling',
    s: 'Paddle',
    f: [50, 95],
    w: [0, 10],
    g: 15,
    p: 30,
    r: 2,
    water: true,
    when: 'Only while the lakes are free of ice by the app’s estimate. Never in an hour with thunder.',
    no: WATER_CAVEAT,
    i: '<path d="M2.500 14.500c3-1.300 6.200-2 9.500-2s6.500.700 9.500 2c-3 2.300-6.200 3.500-9.500 3.500s-6.500-1.200-9.500-3.500ZM6.500 4.500l11 15M5.200 3.200l2.600 2.600M16.200 18.200l2.600 2.600"/>'
  },
  {
    k: 'boat',
    n: 'Boating',
    s: 'Boat',
    f: [50, 98],
    w: [0, 15],
    g: 20,
    p: 30,
    r: 2,
    water: true,
    when: 'Only while the lakes are free of ice by the app’s estimate. Never in an hour with thunder.',
    no: WATER_CAVEAT,
    i: '<path d="M3 13.500h18l-2.800 4.500H5.800ZM8 13.500V9h5l3.200 4.500M11 9V5.500M2.500 21c1.600-1 3.200-1 4.800 0s3.200 1 4.700 0 3.200-1 4.800 0 3.100 1 4.700 0"/>'
  },
  {
    k: 'ski',
    n: 'Skiing',
    s: 'Ski',
    f: [0, 40],
    w: [0, 20],
    g: 35,
    p: 20,
    snow: 4,
    melt: 50,
    back: 5,
    r: 2,
    no: 'It can’t see ice, groomed trails, man-made snow or which lifts are open, and a mountain can hold more snow than the town below it.',
    i:
      '<circle cx="14.800" cy="4.300" r="1.700"/><path d="M12.900 8.200 9.600 12l4.300 2-1.900 ' +
      '4.300M12.900 8.200l2.800 3.100 3.300.2M12.900 8.200 8.300 8.500M19 11.500 16.700 17M8.300 8.500 ' +
      '5.200 13.700M3 15.800l15.200 5.200c1.100.3 2-.1 2.500-1"/>'
  },
  {
    k: 'snowshoe',
    n: 'Snowshoeing',
    s: 'Snowshoe',
    f: [0, 40],
    w: [0, 20],
    g: 35,
    p: 30,
    snow: 6,
    melt: 50,
    back: 5,
    r: 2,
    no: 'It can’t see how the snow has packed, or ice under it. Before crossing a lake, look at Lake ice.',
    i: figureIcon(
      [12.6, 3.8],
      'M12.400 7.500 11 13.200l3.200 3 .800 3.700M11 13.200l-1.600 3.500-1.900 2.700M12.400 8l3 3.200 2.800.6M12 7.800 8.700 9.900l-1 3.300M4.500 20.300h6.500M12.500 20.800h7'
    )
  },
  {
    k: 'snowmobile',
    n: 'Snowmobiling',
    s: 'Snowmobile',
    f: [-10, 35],
    w: [0, 25],
    g: 40,
    p: 40,
    snow: 4,
    melt: 50,
    back: 5,
    r: 2,
    no: 'It can’t see groomed trails or which are open. Before riding onto a lake, look at Lake ice: a snowmobile needs 5 to 7 inches.',
    i: '<path d="M3.800 15.200h9.400a1.900 1.900 0 0 1 0 3.800H3.800a1.900 1.900 0 0 1 0-3.800ZM4.300 15.200l1-3.400h5.400l1.800-2.600h2.700l3.300 6M12 9.200l-1.300-2.700M17.500 15.200v3.800M14.500 19.800h5.700l1.500-1.500"/>'
  },
  {
    k: 'icefish',
    n: 'Ice fishing',
    s: 'Ice fish',
    f: [-10, 40],
    w: [0, 15],
    g: 30,
    p: 40,
    ice: 4,
    r: 3,
    no: 'It goes by the app’s lake ice estimate, which can’t see one lake’s springs or current. Measure the ice yourself before you set up.',
    i: '<path d="M3 12.500h6M15 12.500h6M5 4.500l7 3.200v8.300M9.300 18.700c1.700-1.500 3.700-1.500 5.400 0-1.700 1.500-3.700 1.500-5.400 0ZM14.700 18.700l1.800-1.300v2.600Z"/>'
  }
];
// the limits someone can change: name, unit, least and most allowed. Two numbers are a range, 'up' is a most
// and 'low' a least
const LIMIT_FIELDS = {
  f: ['Feels like', '°', -40, 120],
  w: ['Wind', 'mph', 0, 60],
  g: ['Gusts up to', 'mph', 5, 90],
  p: ['Chance of rain or snow up to', '%', 0, 100],
  dew: ['Dew point up to', '°', 20, 80],
  sky: ['Cloud', '%', 0, 100],
  moon: ['Moon lit up to', '%', 0, 100],
  snow: ['Snow on the ground, at least', 'in', 0, 60],
  melt: ['Snow lost to melting, up to', '%', 0, 100],
  back: ['Look back over', 'days', 1, 6],
  ice: ['Lake ice by estimate, at least', 'in', 4, 40],
  air: ['Air quality up to', '', 0, 500],
  db: ['Dry before it, at least', 'hrs', 0, 48],
  da: ['Dry after it, at least', 'hrs', 0, 96],
  soon: ['Rain has to follow within', 'days', 1, 6],
  r: ['Good hours in a row, at least', '', 1, 12]
};
// a saved copy keeps only what differs, and anything odd in it is dropped
function cleanAct(o) {
  o = o && typeof o == 'object' ? o : {};
  const L = {},
    num = (v, f) =>
      v !== null && v !== '' && Number.isFinite(+v)
        ? Math.min(LIMIT_FIELDS[f][3], Math.max(LIMIT_FIELDS[f][2], Math.round(+v)))
        : null;
  for (const a of ACTIVITIES) {
    const s = o.lim && o.lim[a.k];
    if (!s || typeof s != 'object') continue;
    for (const f in LIMIT_FIELDS) {
      if (a[f] == null || s[f] == null) continue;
      const two = Array.isArray(a[f]),
        v = two
          ? Array.isArray(s[f]) && s[f].length == 2
            ? s[f].map(x => num(x, f))
            : [null]
          : num(s[f], f);
      if (two ? v.includes(null) || v[0] > v[1] || v.join() == a[f].join() : v == null || v === a[f])
        continue;
      (L[a.k] = L[a.k] || {})[f] = v;
    }
  }
  return {
    show: o.show !== false,
    off: Array.isArray(o.off) ? ACTIVITIES.map(a => a.k).filter(k => o.off.includes(k)) : [],
    lim: L,
    air: o.air >= 0 && o.air <= 500 ? Math.round(o.air) : 100
  };
}
// official warnings that rule things out while they last, and the ones that only matter on the water
const STORM_ALERT_WORDS =
    /(tornado|severe thunderstorm|flash flood|hurricane|tropical storm|storm surge|tsunami|blizzard|winter storm|ice storm|snow squall|lake effect snow|high wind|extreme wind|dust storm|extreme cold|wind chill|extreme heat|excessive heat|avalanche)\b.*\bwarning/i,
  ROUGH_WATER_ALERT_WORDS =
    /small craft|gale|rip current|surf|beach hazard|marine|hazardous seas|lakeshore|lakewind|lake wind/i;
// some jobs and activities need it dry for a while before or after, or rain on the way. Dry means no rain or
// snow and a chance of 30% or less.
// Hours that nobody knows about count as not dry. Worked out once: how many dry hours lead up to each hour,
// and how many follow it
const RAINY = 0.1;
