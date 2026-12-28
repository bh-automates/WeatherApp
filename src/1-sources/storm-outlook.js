// ---- the Storm Prediction Center's outlook for severe storms, for the lower 48 ----
const STORM_RISK_WORDS = {
  TSTM: ['Storms possible', 'Thunder, but severe weather is unlikely'],
  MRGL: ['Low risk', 'Level 1 of 5'],
  SLGT: ['Some risk', 'Level 2 of 5'],
  ENH: ['Raised risk', 'Level 3 of 5'],
  MDT: ['High risk', 'Level 4 of 5'],
  HIGH: ['Very high risk', 'Level 5 of 5']
};
const NOAA_OUTLOOK_URL = 'https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/';
async function fetchStormOutlook(p) {
  const L = (
    await getJson(
      `${NOAA_OUTLOOK_URL}SPC_wx_outlks/MapServer/1/query?geometry=${roundToTenth(p.lon)},${roundToTenth(p.lat)}&geometryType=esriGeometryPoint` +
        `&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=dn,label,expire&returnGeometry=false&f=json`
    )
  ).features;
  if (!L) throw new Error('no outlook');
  const a = L.map(f => f.attributes)
    .filter(a => STORM_RISK_WORDS[a.label])
    .sort((a, b) => b.dn - a.dn)[0];
  return {
    v: {
      l: a ? a.label : '',
      to:
        a && /^\d{12}$/.test(a.expire)
          ? Date.parse(a.expire.replace(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/, '$1-$2-$3T$4:$5Z'))
          : 0
    }
  };
}
