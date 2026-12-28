// ---- jobs around the house: only the ones the weather calls for, each with when and why ----
const HOUSE_JOBS = [
  {
    k: 'salt',
    n: 'Put salt down',
    i: '<path d="M8 9.500h8l1 11H7ZM9 9.500V5.500h6v4M10.300 13.500h.01M13.700 13.500h.01M12 16.500h.01"/>'
  },
  {
    k: 'shovel',
    n: 'Clear the drive',
    i: '<path d="M9.500 3.500h5M12 3.500v9M7.500 12.500h9v4.500a4.500 4.500 0 0 1-9 0Z"/>'
  },
  {
    k: 'tap',
    n: 'Let a faucet drip',
    i:
      '<path d="M3 9.500h10a5 5 0 0 1 5 5v.5M3 6.500v6M9 9.500V5M6.500 5h5M18 18c1 1.300 1.500 2 1.500 ' +
      '2.700a1.500 1.500 0 0 1-3 0c0-.700.500-1.400 1.500-2.700Z"/>'
  },
  {
    k: 'mow',
    n: 'Mow the lawn',
    i:
      '<circle cx="6.800" cy="18" r="2.400"/><circle cx="16" cy="18" r="2.400"/><path d="M4.400 ' +
      '15.500V12h8.800l3.300 3.500M13.200 12 19 4.500h2M9.200 18h4.400"/>'
  },
  {
    k: 'water',
    n: 'Skip the sprinklers',
    i: '<path d="M12 3.500c3.500 4.300 5.500 7.200 5.500 10a5.500 5.500 0 0 1-11 0c0-2.800 2-5.700 5.500-10ZM4 5l16 15"/>'
  },
  {
    k: 'wind',
    n: 'Bring in or tie down loose things',
    i: '<path d="M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h8"/>'
  },
  {
    k: 'paint',
    n: 'Paint or stain outside',
    i: '<path d="M4 4.500h13v5H4ZM17 7h3v5.500h-9V16M9.500 16h3v5h-3Z"/>'
  },
  { k: 'fresh', n: 'Open the windows', i: '<path d="M5 4h14v16H5ZM12 4v16M5 12h14"/>' },
  {
    k: 'shut',
    n: 'Close the blinds on hot days',
    i: '<path d="M4 4h16M5.500 8h13M5.500 12h13M5.500 16h13M5.500 20h13M17 4v16"/>'
  },
  {
    k: 'sunin',
    n: 'Let the winter sun in',
    i:
      '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 ' +
      '5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'
  },
  {
    k: 'leak',
    n: 'Look for drafts',
    i: '<path d="M5 21V3.500h9V21M3 21h13M11.300 12.500h.01M17 8h2.500a1.700 1.700 0 1 0-1.700-1.700M17 12h4M17 16h2a1.600 1.600 0 1 1-1.600 1.600"/>'
  }
];
// the limits someone can change: name, unit, least, most and the starting value
const JOB_LIMIT_FIELDS = {
  snow: ['Salt and clear for snow of at least', 'in', 0.5, 24, 1],
  cold: ['Drip a faucet at or below', '°', -40, 32, 5],
  rain: ['Skip sprinklers for rain of at least', 'in', 0.1, 5, 0.25],
  gust: ['Tie things down for gusts of at least', 'mph', 15, 90, 35],
  wlo: ['Open the windows from', '°', 45, 80, 60],
  whi: ['Open the windows up to', '°', 55, 95, 76],
  sunhot: ['Close the blinds for highs of at least', '°', 65, 115, 85]
};
const jobLimit = (o, f) => o.lim[f] ?? JOB_LIMIT_FIELDS[f][4];
function cleanJob(o) {
  o = o && typeof o == 'object' ? o : {};
  const lim = {};
  for (const f in JOB_LIMIT_FIELDS) {
    const v = o.lim && o.lim[f];
    if (v == null || v === '' || !Number.isFinite(+v)) continue;
    const x = Math.min(
      JOB_LIMIT_FIELDS[f][3],
      Math.max(JOB_LIMIT_FIELDS[f][2], JOB_LIMIT_FIELDS[f][1] == 'in' ? +(+v).toFixed(2) : Math.round(+v))
    );
    if (x !== JOB_LIMIT_FIELDS[f][4]) lim[f] = x;
  }
  return {
    show: o.show !== false,
    off: Array.isArray(o.off) ? HOUSE_JOBS.map(j => j.k).filter(k => o.off.includes(k)) : [],
    lim
  };
}
