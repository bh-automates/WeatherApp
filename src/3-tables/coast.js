// ---- tides and surf: the local status for a place on an ocean coast. Tide times are NOAA's predictions for the
// nearest tide station. Waves and water temperature are Open-Meteo's marine forecast for open water off the coast ----
const COAST = {
  within: 10, // miles: a tide station this near makes the place a coast place
  tideDays: 8, // days of tide predictions asked for, from yesterday
  surfDays: 5,
  chartHours: 36, // the tide curve runs from the start of today to noon tomorrow
  rough: 8, // waves this high, in feet, get the note about rocks and jetties
  cold: 60, // water colder than this is wetsuit water
  warm: 75,
  sunUp: -0.83, // degrees: the sun's middle stands this far under the horizon at sunrise and sunset
  // the weather service's warnings that belong to a beach
  alerts: /rip current|surf|beach hazard|coastal flood|tsunami|storm surge|hazardous seas/i
};
// how big the waves are, in words, from the smallest. The app's own words
const SURF_SIZES = [
  { from: 0, name: 'calm' },
  { from: 1, name: 'small' },
  { from: 3, name: 'moderate' },
  { from: 6, name: 'big' },
  { from: 10, name: 'very big', bad: true }
];
const COAST_ICON =
  'M2 9c2.200-2.400 4.400-2.400 6.600 0s4.400 2.400 6.700 0 4.500-2.400 6.700 0M2 14.500c2.200-2.400 4.400-2.400 6.600 0s4.400 2.400 6.700 0 4.500-2.400 6.700 0M2 20c2.200-2.400 4.400-2.400 6.600 0s4.400 2.400 6.700 0 4.500-2.400 6.700 0';
