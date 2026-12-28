// ---- your own jobs and activities: what one can hold, the ready-made ones to start from, and how each rule is worked out and said ----
// An activity has the same limits as the ten that came with the app. A job follows one of three rules (ty):
//  good: a stretch of weather that suits it, with the same kinds of limits
//  ev:   some weather (e) of at least v, and at most vx. at says when to do the job: b before it, d while it lasts, a after it, s hold off until hrs hours after it
//  dry:  less than v inches of rain over the next days, and highs of at least hi
// mo: 'grow' is mild days with no frost, two numbers are the first and last month, and nothing is all year. rest: days it stays away once ticked off
const EV = {
    rain: ['Rain', 'in', 0.05, 5],
    snow: ['Snow or ice', 'in', 0.1, 24],
    wind: ['Strong wind', 'mph', 15, 90],
    cold: ['Cold', '°', -40, 60],
    hot: ['Heat', '°', 50, 120],
    storm: ['Thunderstorms', '', 0, 0]
  },
  EV0 = { rain: 0.25, snow: 1, wind: 35, cold: 32, hot: 90 };
const LITS = { day: 'Daylight', gold: 'Near sunrise and sunset', night: 'After dark', any: 'Any time' },
  ATS = { b: 'Before it starts', d: 'While it lasts', a: 'Once it’s over', s: 'Hold off until it’s over' },
  MON = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];
const WIDE = { f: [-40, 120], w: [0, 60], sky: [0, 100] },
  MAXOWN = 30,
  ownKey = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// ---- a rule is only ever made of the parts named here, each kept within its limits. Everything typed, saved or sent by someone else goes through this ----
const cleanName = v =>
  typeof v != 'string'
    ? ''
    : v
        .slice(0, 200)
        .normalize('NFC')
        .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ')
        .replace(/['`]/g, '’')
        .replace(/&/g, 'and')
        .replace(/[<>"\\]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^.{40}.*$/su, t => [...t].slice(0, 40).join(''))
        .trim();
const numIn = (v, lo, hi, dec) => {
  if ((typeof v != 'number' && typeof v != 'string') || String(v).trim() === '' || !Number.isFinite(+v))
    return null;
  const x = Math.min(hi, Math.max(lo, +v));
  return dec ? +x.toFixed(2) : Math.round(x);
};
const cleanMo = m =>
  m == 'grow'
    ? m
    : Array.isArray(m) && m.length == 2 && m.every(x => Number.isInteger(x) && x >= 1 && x <= 12)
      ? [m[0], m[1]]
      : null;
function cleanItem(x, job) {
  if (!x || typeof x != 'object' || Array.isArray(x)) return null;
  const n = cleanName(x.n);
  if (!n) return null;
  const o = { n, ic: typeof x.ic == 'string' && ownKey(ICO, x.ic) ? x.ic : 'star' };
  if (typeof x.l == 'string' && LIBK.has((job ? 'j.' : 'a.') + x.l)) o.l = x.l;
  const lim = (f, z) => numIn(x[f], LIM[f][2], LIM[f][3]) ?? z,
    pair = f => {
      const v = Array.isArray(x[f]) ? x[f] : [],
        a = numIn(v[0], LIM[f][2], LIM[f][3]) ?? WIDE[f][0],
        b = numIn(v[1], LIM[f][2], LIM[f][3]) ?? WIDE[f][1];
      return a > b ? [b, a] : [a, b];
    };
  if (job) {
    o.ty = ['good', 'ev', 'dry'].includes(x.ty) ? x.ty : 'good';
    const m = cleanMo(x.mo);
    if (m) o.mo = m;
    const r = numIn(x.rest, 0, 365);
    if (r) o.rest = r;
  }
  if (!job || o.ty == 'good') {
    o.f = pair('f');
    o.w = pair('w');
    o.p = lim('p', 100);
    for (const f of ['g', 'dew', 'air']) {
      const v = lim(f);
      if (v != null) o[f] = v;
    }
    for (const f of ['db', 'da']) {
      const v = lim(f);
      if (v) o[f] = v;
    }
    const k = pair('sky');
    if (k[0] > 0 || k[1] < 100) o.sky = k;
    o.r = lim('r', 2);
    o.lit = typeof x.lit == 'string' && ownKey(LITS, x.lit) ? x.lit : 'day';
    if (o.lit == 'night') {
      const v = lim('moon');
      if (v != null) o.moon = v;
    }
    if (job) {
      const v = lim('soon');
      if (v) o.soon = v;
    } else {
      if (x.sea === true) o.sea = true;
      const v = lim('snow');
      if (v) {
        o.snow = v;
        o.melt = lim('melt', 100);
        o.back = lim('back', 5);
      }
    }
  } else if (o.ty == 'ev') {
    o.e = typeof x.e == 'string' && ownKey(EV, x.e) ? x.e : 'rain';
    o.at = typeof x.at == 'string' && ownKey(ATS, x.at) ? x.at : 'b';
    if (o.e != 'storm') {
      const E = EV[o.e],
        d = E[1] == 'in';
      o.v = numIn(x.v, E[2], E[3], d) ?? EV0[o.e];
      if (d) {
        const y = numIn(x.vx, E[2], E[3], 1);
        if (y != null && y > o.v) o.vx = y;
      }
    }
    if (o.at == 's') o.hrs = numIn(x.hrs, 0, 96) ?? 24;
  } else {
    o.v = numIn(x.v, 0.05, 5, 1) ?? 0.25;
    o.days = numIn(x.days, 1, 6) ?? 3;
    const h = numIn(x.hi, -40, 110);
    if (h != null) o.hi = h;
  }
  return o;
}
// ---- the ready-made list. [key, name, icon, rule] ----
const GO = (o, ty = 'good') => ({ ty, ...o }),
  E_ = (e, at, v, o) => ({ ty: 'ev', e, at, v, ...o }),
  DRY = (v, days, hi, o) => ({ ty: 'dry', v, days, hi, ...o });
const LIBJ = [
  [
    'Yard and garden',
    [
      ['garden', 'Water the garden', 'can', DRY(0.25, 4, 75, { rest: 3 })],
      ['trees', 'Give young trees a deep soak', 'tree', DRY(0.5, 5, 70, { rest: 7 })],
      ['seed', 'Spread grass seed', 'sprout', E_('rain', 'b', 0.1, { vx: 0.75, mo: 'grow', rest: 30 })],
      ['feed', 'Fertilize the lawn', 'leaf', E_('rain', 'b', 0.1, { vx: 0.5, mo: 'grow', rest: 42 })],
      ['weeds', 'Pull weeds while the soil is soft', 'pot', E_('rain', 'a', 0.25, { mo: 'grow', rest: 5 })],
      [
        'spray',
        'Spray the weeds',
        'drop',
        GO({ f: [60, 85], w: [0, 8], p: 20, da: 24, r: 2, mo: 'grow', rest: 14 })
      ],
      [
        'trim',
        'Trim the hedges',
        'leaf',
        GO({ f: [45, 85], w: [0, 15], p: 20, db: 12, da: 24, r: 2, mo: 'grow', rest: 30 })
      ],
      [
        'plant',
        'Plant before a gentle rain',
        'flower',
        GO({ f: [50, 80], w: [0, 15], p: 25, soon: 2, r: 2, mo: 'grow', rest: 7 })
      ],
      ['cover', 'Cover the plants before frost', 'flower', E_('cold', 'b', 35, { mo: [4, 10] })],
      ['potted', 'Bring the potted plants in', 'pot', E_('cold', 'b', 45, { mo: [9, 11], rest: 3 })],
      [
        'leaves',
        'Rake the leaves while they’re dry',
        'rake',
        GO({ f: [35, 75], w: [0, 12], p: 20, db: 24, r: 2, mo: [10, 12], rest: 7 })
      ],
      ['sticks', 'Pick up fallen branches', 'tree', E_('wind', 'a', 40)]
    ]
  ],
  [
    'House',
    [
      [
        'gutters',
        'Clean the gutters before rain',
        'ladder',
        GO({ f: [38, 85], w: [0, 12], p: 20, db: 24, soon: 5, r: 2, rest: 90 })
      ],
      [
        'laundry',
        'Hang laundry outside',
        'shirt',
        GO({ f: [50, 100], w: [3, 18], p: 10, dew: 65, r: 4, rest: 2 })
      ],
      [
        'glass',
        'Wash the windows',
        'window',
        GO({ f: [45, 80], w: [0, 12], p: 15, sky: [40, 100], da: 24, r: 2, rest: 60 })
      ],
      [
        'stain',
        'Stain the deck',
        'paint',
        GO({ f: [50, 85], w: [0, 12], p: 15, dew: 65, db: 48, da: 48, r: 4, mo: [4, 10], rest: 180 })
      ],
      [
        'seal',
        'Seal the driveway',
        'paint',
        GO({ f: [55, 90], w: [0, 15], p: 15, db: 24, da: 48, r: 4, mo: [5, 9], rest: 300 })
      ],
      ['drains', 'Clear the drains and downspouts', 'rake', E_('rain', 'b', 0.75, { rest: 7 })],
      ['sump', 'Check the sump pump', 'drop', E_('rain', 'b', 1.5, { rest: 7 })],
      ['hoses', 'Unhook and drain the hoses', 'tap', E_('cold', 'b', 28, { mo: [9, 12], rest: 120 })],
      ['power', 'Charge phones for a power cut', 'bolt', E_('wind', 'b', 50)]
    ]
  ],
  [
    'Car',
    [
      ['car', 'Wash the car', 'car', GO({ f: [45, 95], w: [0, 15], p: 20, da: 48, r: 2, rest: 7 })],
      [
        'roadsalt',
        'Rinse the road salt off the car',
        'car',
        GO({ f: [36, 60], w: [0, 20], p: 20, da: 24, r: 2, mo: [12, 3], rest: 10 })
      ],
      ['garage', 'Put the car under cover', 'car', E_('storm', 'b')],
      ['street', 'Move the car for the plows', 'car', E_('snow', 'b', 3)],
      ['heater', 'Plug in the engine heater', 'therm', E_('cold', 'b', 0)]
    ]
  ],
  [
    'Snow and cold',
    [
      ['roof', 'Rake snow off the roof', 'house', E_('snow', 'a', 8)],
      ['wood', 'Bring in firewood', 'flame', E_('snow', 'b', 3)],
      ['vents', 'Clear the furnace vent', 'flake', E_('snow', 'a', 6)],
      ['hydrant', 'Dig out the mailbox', 'package', E_('snow', 'a', 4)]
    ]
  ],
  [
    'Pets and people',
    [
      ['dogheat', 'Walk the dog before the heat', 'dog', E_('hot', 'b', 85)],
      ['dogcold', 'Keep the dog’s walks short', 'dog', E_('cold', 'd', 15)],
      ['petsin', 'Bring the pets inside', 'dog', E_('cold', 'b', 25)],
      ['feeder', 'Fill the bird feeder', 'bird', E_('snow', 'b', 2, { rest: 2 })],
      ['snowpants', 'Find the boots and snow pants', 'baby', E_('snow', 'b', 1, { rest: 3 })],
      ['neighbor', 'Check on a neighbor', 'heart', E_('hot', 'd', 98)],
      ['pool', 'Fill the kiddie pool', 'drop', GO({ f: [82, 105], w: [0, 12], p: 20, r: 3 })]
    ]
  ],
  [
    'Trash and patio',
    [
      ['bins', 'Tie the bin lids down', 'bin', E_('wind', 'b', 30)],
      ['umbrella', 'Close the patio umbrella', 'shade', E_('storm', 'b')],
      ['cushions', 'Bring the cushions in', 'table', E_('rain', 'b', 0.1)],
      ['grillclean', 'Clean the grill', 'grill', GO({ f: [50, 90], w: [0, 15], p: 20, r: 2, rest: 45 })]
    ]
  ]
];
const LIBA = [
  [
    'Games and wheels',
    [
      ['golf', 'Golf', 'golf', { f: [55, 88], w: [0, 15], g: 25, p: 20, r: 3 }],
      ['tennis', 'Tennis or pickleball', 'racket', { f: [50, 85], w: [0, 10], g: 16, p: 15, db: 4, r: 2 }],
      ['ballgame', 'Ball game', 'ball', { f: [50, 88], w: [0, 18], p: 25, db: 3, r: 2 }],
      ['mtb', 'Mountain biking on dry trails', 'bike', { f: [45, 85], w: [0, 20], p: 20, db: 24, r: 2 }],
      ['motor', 'Motorcycle ride', 'bike', { f: [58, 88], w: [0, 18], g: 28, p: 10, db: 3, da: 2, r: 3 }],
      ['topdown', 'Drive with the top down', 'car', { f: [62, 84], w: [0, 20], p: 5, r: 1 }]
    ]
  ],
  [
    'Trails and wildlife',
    [
      ['climb', 'Rock climbing on dry rock', 'peak', { f: [45, 75], w: [0, 18], p: 15, db: 24, r: 3 }],
      ['birds', 'Bird watching', 'bird', { f: [25, 80], w: [0, 10], p: 20, lit: 'gold', r: 1 }],
      ['dogrun', 'Long dog walk', 'dog', { f: [25, 75], w: [0, 20], p: 25, dew: 65, r: 1 }],
      ['kids', 'Playground with the kids', 'baby', { f: [45, 85], w: [0, 18], p: 20, db: 3, r: 1 }],
      ['horse', 'Horseback riding', 'tree', { f: [35, 82], w: [0, 18], g: 25, p: 20, db: 12, r: 2 }]
    ]
  ],
  [
    'Food and fire',
    [
      ['picnic', 'Picnic', 'table', { f: [62, 84], w: [0, 12], p: 15, db: 6, r: 2 }],
      ['cookout', 'Grilling', 'grill', { f: [40, 95], w: [0, 15], g: 25, p: 20, lit: 'any', r: 1 }],
      ['patio', 'Eating outside', 'table', { f: [65, 85], w: [0, 10], p: 15, dew: 68, r: 2 }],
      ['fire', 'Fire pit', 'flame', { f: [35, 72], w: [0, 8], g: 14, p: 10, lit: 'night', r: 2 }],
      ['movie', 'Outdoor movie', 'star', { f: [58, 80], w: [0, 8], p: 10, dew: 66, lit: 'night', r: 2 }]
    ]
  ],
  [
    'Sky and wind',
    [
      [
        'sunset',
        'Watching the sunset',
        'sunrise',
        { f: [30, 90], w: [0, 20], p: 20, sky: [15, 65], lit: 'gold', r: 1 }
      ],
      ['kite', 'Flying a kite', 'kite', { f: [45, 88], w: [9, 20], g: 28, p: 15, r: 2 }],
      ['drone', 'Flying a drone', 'wind', { f: [35, 95], w: [0, 12], g: 18, p: 10, r: 1 }],
      [
        'moonwalk',
        'Walk in the dark',
        'star',
        { f: [35, 80], w: [0, 12], p: 15, sky: [0, 40], lit: 'night', r: 1 }
      ]
    ]
  ],
  [
    'Water',
    [
      ['fish', 'Fishing', 'fish', { f: [45, 85], w: [0, 12], p: 35, sea: true, r: 2 }],
      [
        'kayak',
        'Kayaking or paddleboarding',
        'kayak',
        { f: [65, 95], w: [0, 9], g: 14, p: 15, sea: true, r: 2 }
      ],
      ['beach', 'Beach day', 'sun', { f: [80, 100], w: [0, 14], p: 15, sky: [0, 45], sea: true, r: 3 }]
    ]
  ],
  [
    'Snow',
    [
      ['sled', 'Sledding', 'sled', { f: [8, 34], w: [0, 15], p: 30, snow: 3, melt: 50, back: 3, r: 2 }],
      ['shoe', 'Snowshoeing', 'hike', { f: [5, 38], w: [0, 18], p: 30, snow: 6, melt: 60, back: 5, r: 2 }],
      [
        'snowman',
        'Building a snowman',
        'flake',
        { f: [28, 40], w: [0, 15], p: 30, snow: 3, melt: 60, back: 2, r: 1 }
      ]
    ]
  ]
];
const LIBK = new Set([
  ...LIBJ.flatMap(g => g[1].map(x => 'j.' + x[0])),
  ...LIBA.flatMap(g => g[1].map(x => 'a.' + x[0]))
]);
const libItem = (job, k) => {
  const x = (job ? LIBJ : LIBA).flatMap(g => g[1]).find(x => x[0] == k);
  return x ? cleanItem({ l: x[0], n: x[1], ic: x[2], ...x[3] }, job) : null;
};
// ---- a person's own items join the ones that came with the app, so every screen treats them alike ----
const ACT0 = ACT.length,
  JOBS0 = JOBS.length;
// ---- the form: make one, copy one or change one ----
const GOOD0 = { f: [50, 85], w: [0, 15], p: 20, r: 2, lit: 'day' },
  RULE0 = { good: GOOD0, ev: { e: 'rain', at: 'b', v: 0.25, vx: null }, dry: { v: 0.25, days: 3, hi: 75 } };
const LEFT = {
  salt: 'The original also says when it’s too cold for plain salt. A copy leaves that out.',
  shovel: 'The original also says when the snow will harden. A copy leaves that out.',
  mow: 'The original picks a weekend day when it can. A copy lists each good day.',
  wind: 'The original changes its words in the warm months. A copy keeps the name you give it.'
};
