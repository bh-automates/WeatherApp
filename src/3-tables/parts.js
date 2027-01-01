// four small heatmaps under the 7 days, side by side: a day in each row, its four parts across, stronger in
// color the higher it is within the whole week. No numbers in the boxes: a tap tells them
// key, name, unit, its value in a part of a day, and the least that counts as a full color, so a dry or calm
// week stays pale
const HEATMAPS = [
  ['ht', 'Temperature', 'degrees', x => x.tx ?? null],
  ['hc', 'Cloud cover', 'percent', x => x.sky ?? null, 10],
  ['hp', 'Rain or snow', 'percent', x => x.pop ?? null, 10],
  ['hw', 'Wind', 'mph', x => x.wind ?? null, 5]
];
const CHART_KEYS = ['temp', 'amt', 'pop', 'wind', 'uv', 'air', 'press'];
// the charts in groups that fold: key, title, its charts. A closed one says what is ahead, in bold when it
// stands out
const CHART_GROUPS = [
  ['gtemp', 'Temperature', ['temp']],
  ['gwet', 'Rain and snow', ['amt', 'pop']],
  ['gwind', 'Wind', ['wind']],
  ['gsun', 'UV and air', ['uv', 'air']],
  ['gpress', 'Air pressure', ['press']]
];
const SKY_ROW_KEYS = ['kc', 'km', 'ks'],
  GROUPS_SHUT_AT_FIRST = ['gwind', 'gsun', 'gpress'];
// the parts that show the hours ahead or today, so the readings correct them
const PARTS_CORRECTED_BY_READINGS = ['wheel', 'today', 'five', 'seven', 'temp', 'heat', 'doing', 'jobs'];
// ---- what can be shown: every part, its name and the tab it lives on. Each tab, and My page, can leave
// parts out; My page has its own order ----
const PARTS = [
  ['doing', 'Best times outside', 0],
  ['lake', 'Lake ice', 0],
  ['coast', 'Tides and surf', 0],
  ['water', 'On the water', 0],
  ['hot', 'Heat', 0],
  ['dry', 'Dry ground', 0],
  ['jobs', 'Around the house', 0],
  ['wheel', '24-hour wheel', 0],
  ['today', 'Today in four parts', 0],
  ['uvd', 'UV today', 0],
  ['baro', 'Air pressure', 0],
  ['norm', 'How today compares', 0],
  ['nums', 'More numbers', 0],
  ['five', 'Next 5 days', 1],
  ['tides', 'Tides by day', 1],
  ['temp', 'Temperature curve', 1],
  ['amt', 'Rain and snow bars', 1],
  ['pop', 'Rain chance and cloud', 1],
  ['wind', 'Wind, gusts and direction', 1],
  ['uv', 'UV curve', 1],
  ['air', 'Air quality', 1],
  ['press', 'Air pressure curve', 1],
  ['seven', '7 days by time of day', 2],
  ['heat', 'Heatmaps', 2],
  ['radar', 'Radar', 3],
  ['clouds', 'Clouds now', 4],
  ['moon', 'Moon tonight', 4],
  ['orbit', 'Why the Moon looks that way', 4],
  ['cal', 'Moon phases and calendar', 4],
  ['sky', 'Night sky', 4]
];
const ALL_PART_KEYS = PARTS.map(p => p[0]),
  MY_PAGE_TAB = 5,
  knownPartKeys = a => (Array.isArray(a) ? ALL_PART_KEYS.filter(x => a.includes(x)) : []);
const TAB_NAMES = ['24 hours', '5 days', '7 days', 'Radar', 'Sky', 'My page'];
// My page: the parts in their own order. Curves that follow each other share one heading, moon parts that
// follow the moon sit in its row, and wide screens fill the shortest column next
const PART_HEIGHTS = {
  uvd: 240,
  uv: 130,
  baro: 300,
  norm: 230,
  nums: 80,
  clouds: 150,
  press: 130,
  doing: 260,
  lake: 60,
  coast: 60,
  tides: 120,
  water: 60,
  hot: 60,
  dry: 60,
  jobs: 230,
  wheel: 480,
  today: 330,
  five: 450,
  amt: 150,
  pop: 130,
  temp: 130,
  wind: 130,
  air: 130,
  radar: 600,
  seven: 500,
  heat: 290,
  moon: 150,
  orbit: 400,
  cal: 430,
  sky: 150
};
const MOON_PART_KEYS = ['moon', 'orbit', 'cal'];
