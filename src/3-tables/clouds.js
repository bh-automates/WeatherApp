// ---- clouds: what is up there now, worked out from how high it is and how much of the sky it covers. No
// station reports the type ----
const CLOUD_KINDS = {
  ci: ['cirrus', 'thin, wispy ice cloud'],
  cs: ['cirrostratus', 'a thin ice veil'],
  ac: ['altocumulus', 'patches of small puffs'],
  as: ['altostratus', 'a gray sheet that dims the sun'],
  ns: ['nimbostratus', 'thick, dark cloud that rains or snows steadily'],
  sc: ['stratocumulus', 'low, lumpy rolls'],
  st: ['stratus', 'a low, flat gray sheet'],
  cu: ['cumulus', 'puffy cloud with a flat bottom'],
  cb: ['cumulonimbus', 'a thunderstorm cloud'],
  fg: ['fog', 'cloud right at the ground']
};
const CLOUD_COVER_CODES = {
  FEW: [12, 25, 'a little of it'],
  SCT: [37, 50, 'about half of it'],
  BKN: [63, 87, 'most of it'],
  OVC: [95, 100, 'all of it'],
  VV: [100, 100, 'all of it']
};
// the clouds of the moment, highest first, so that low cloud covers what is above it. pic: for the small
// circle, which looks up at the sky, instead of the side view
const CLOUD_BOXES = { high: [24, 56], mid: [110, 54], low: [196, 58], all: [30, 234] },
  CLOUD_PICTURE_SPOTS = { cs: [0, 90], as: [0, 88], st: [4, 78], ns: [8, 80], fg: [30, 60], cb: [2, 86] };
const CLOUD_KIND_WORDS = {
  ci: 'Thin, wispy ice',
  cs: 'A thin veil of ice',
  ac: 'Patches of small puffs',
  as: 'A gray sheet',
  ns: 'Thick and dark',
  sc: 'Low, lumpy rolls',
  st: 'A low, flat gray sheet',
  cu: 'Puffy, with flat bottoms',
  cb: 'A thunderstorm cloud',
  fg: 'Cloud at the ground'
};
