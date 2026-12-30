// ---- meaning of the numbers: the default temperature bands, until someone sets their own ----
const DEFAULT_TEMP_BANDS = [
  [-99, 'Subzero', '#44546a'],
  [10.01, 'Freezing', '#4472c4'],
  [20.01, 'Cold', '#5b9bd5'],
  [30.01, 'Chilly', '#00a3dd'],
  [40.01, 'Brisk', '#92d050'],
  [50.01, 'Refreshing', '#00a14a'],
  [65.01, 'Warmer', '#ffc000'],
  [75.01, 'Hot', '#ed7d31'],
  [82.01, 'Sweltering', '#c00000'],
  [100, 'Scorching', '#7a0000']
];
let TEMP_BANDS = DEFAULT_TEMP_BANDS,
  IS_DARK = false,
  SHOW_CELSIUS = false;
// Celsius is only for showing: the forecast, 'feels like', bands and colors all stay in Fahrenheit.
// weather.gov's temperatures are whole Fahrenheit degrees, so nothing is lost
const toCelsius = f => (f - 32) / 1.8,
  shownDegrees = f => (SHOW_CELSIUS ? Math.round(toCelsius(f)) + 0 : Math.round(f)),
  degreesText = (f, u = '°') => (f == null ? '–' : shownDegrees(f) + u),
  degreeSign = () => (SHOW_CELSIUS ? '°C' : '°');
// the lowest whole Fahrenheit degree that shows as this number, so a band starts just where its number first
// shows
const lowestDegreeShownAs = v => {
  if (!SHOW_CELSIUS) return v;
  let f = Math.floor((v - 0.5) * 1.8 + 32) - 1;
  while (Math.round(toCelsius(f)) < v) f++;
  return f;
};
const tempBandOf = t => TEMP_BANDS.reduce((a, b) => (t >= b[0] ? b : a));
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  luminance = c =>
    rgbOf(c)
      .map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0),
  contrastRatio = (a, b) => {
    const x = luminance(a) + 0.05,
      y = luminance(b) + 0.05;
    return x > y ? x / y : y / x;
  };
const defaultBandIndexOfColor = c => DEFAULT_TEMP_BANDS.findIndex(b => b[2] == c);
// dark or white numbers on a band's color: whichever of the two is easier to read on it. A default color is
// measured the same way as one someone picked, so no band is left with faint numbers
const inkOnColor = c => (contrastRatio(c, '#1a1a1a') >= contrastRatio(c, '#ffffff') ? '#1a1a1a' : '#fff');
// numbers on a 5-day bar: white on every default color but the four light ones. White was chosen for the bars
// because it looks brighter there than dark numbers do. The hill inside the bar is made dark enough for it,
// so only the big number at the top sits on the plain color. A color someone picked is measured, as above
const barInkOnColor = c =>
  defaultBandIndexOfColor(c) < 0
    ? inkOnColor(c)
    : ['#92d050', '#ffc000', '#5b9bd5', '#ed7d31'].includes(c)
      ? '#1a1a1a'
      : '#fff';
// a deeper shade of a band's color, for the hill inside its bar: clearly apart from the color, and dark
// enough for white numbers. With dark numbers a color too dark to deepen gets a lighter hill instead
const mixColor = (c, to, k) =>
  '#' +
  rgbOf(c)
    .map(v =>
      Math.round(v + (to - v) * k)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
function deeperShade(c) {
  const ink = barInkOnColor(c) == '#fff' ? '#ffffff' : '#1a1a1a',
    go = to => {
      let o = c;
      for (let k = 0.01; k <= 0.6; k += 0.01) {
        o = mixColor(c, to, k);
        if (contrastRatio(o, c) >= 1.27 && (ink == '#1a1a1a' || contrastRatio(o, ink) >= 4.5)) break;
      }
      return o;
    },
    d = go(0);
  return ink == '#1a1a1a' && contrastRatio(d, ink) < 4.5 ? go(255) : d;
}
// quieter ink for what comes second inside a bar: mixed toward the bar's color by k, or by less where it
// would stop being easy to read (m: the least contrast)
const quieterInk = (ink, bg, k, m) => {
  const to = rgbOf(bg),
    at = k =>
      '#' +
      rgbOf(ink)
        .map((v, i) =>
          Math.round(v + (to[i] - v) * k)
            .toString(16)
            .padStart(2, '0')
        )
        .join('');
  while (k > 0.005 && contrastRatio(at(k), bg) < m) k -= 0.01;
  return at(Math.max(k, 0));
};
// a band's color as text on the page: a color someone picked is darkened or lightened until it can be read
function bandTextColor(b) {
  const i = defaultBandIndexOfColor(b[2]);
  if (i >= 0) return `var(--t${i})`;
  const to = IS_DARK ? 255 : 0;
  for (let k = 0; k < 1; k += 0.05) {
    const c = mixColor(b[2], to, k);
    if (contrastRatio(c, IS_DARK ? '#1d2024' : '#f3f4f5') >= 4.5) return c;
  }
  return IS_DARK ? '#ffffff' : '#000000';
}
// bands someone changed: whole degrees, lowest first, plain words. Anything odd in the saved copy is ignored
function cleanTempBands(a) {
  if (!Array.isArray(a) || a.length < 2 || a.length > 12) return null;
  const o = a.map((b, i) =>
    Array.isArray(b)
      ? [
          i ? Math.round(+b[0]) : -99,
          String(b[1])
            .replace(/[<>&"]/g, '')
            .trim()
            .slice(0, 14),
          String(b[2]).toLowerCase()
        ]
      : []
  );
  return o.every(
    (b, i) => b[1] && /^#[0-9a-f]{6}$/.test(b[2]) && Number.isFinite(b[0]) && (!i || b[0] > o[i - 1][0])
  )
    ? o
    : null;
}
const tempBandsInWholeDegrees = () => TEMP_BANDS.map((b, i) => [i ? Math.ceil(b[0]) : -99, b[1], b[2]]);
const rainChanceLevel = p => (p >= 60 ? 3 : p >= 35 ? 2 : p >= 10 ? 1 : 0);
// ---- wind and cloud bands: four steps each, and the number where the second, third and fourth start. The
// defaults, until someone sets their own.
// Wind in mph: the wind ring of the clock darkens with each step, and two arrows show over the first number.
// Cloud in percent of the sky: the cloud ring, every sky icon and its word ----
const DEFAULT_WIND_STARTS = [8, 11, 18],
  DEFAULT_CLOUD_STARTS = [25, 45, 75];
let WIND_STARTS = DEFAULT_WIND_STARTS,
  CLOUD_STARTS = DEFAULT_CLOUD_STARTS;
const stepOf = (B, v) => (v >= B[2] ? 3 : v >= B[1] ? 2 : v >= B[0] ? 1 : 0),
  windLevel = w => stepOf(WIND_STARTS, w),
  cloudLevel = s => stepOf(CLOUD_STARTS, s);
// a saved set of starts is kept only as three whole numbers that rise, from 1 to hi
const cleanBandStarts = (a, hi) =>
  Array.isArray(a) &&
  a.length == 3 &&
  a.every((v, i) => Number.isInteger(v) && v >= 1 && v <= hi && (!i || v > a[i - 1]))
    ? a.slice()
    : null;
const CLOUD_WORDS = ['Clear', 'Open', 'Partly', 'Cloudy'];
// ---- UV index: its levels, a small tag, and a day's highest. A day counts only when the forecast covers its
// strong hours ----
const UV_BANDS = [
    [0, 'Low', 'No protection needed for most', '#cfe9c0', '#1c2b14'],
    [3, 'Moderate', 'Sunscreen and some shade', '#ffc62e', '#2b2000'],
    [6, 'High', 'Sunscreen, a hat and shade', '#ff9640', '#2b1500'],
    [8, 'Very high', 'Skin burns fast. Keep to the shade', '#d13a30', '#fff'],
    [11, 'Extreme', 'Skin burns in minutes. Stay in the shade', '#8f48bd', '#fff']
  ],
  uvBandOf = v => UV_BANDS.reduce((a, b) => (Math.round(v) >= b[0] ? b : a));
// ---- air quality: the U.S. index, 0 to 500, hour by hour. Bands and words are the EPA's ----
const AIR_BANDS = [
  [0, 'Good', '#8fd07f'],
  [51, 'Moderate', '#f7dc5a'],
  [101, 'Unhealthy for some', '#f6a04d'],
  [151, 'Unhealthy', '#e0574f'],
  [201, 'Very unhealthy', '#a86bb5'],
  [301, 'Hazardous', '#8a4152']
];
const airBandOf = v => AIR_BANDS.reduce((a, b) => (v >= b[0] ? b : a)),
  airInkOn = v => (v >= 151 ? '#fff' : '#1a1a1a');
