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
  return cleanStormOutlook(
    await getJson(
      `${NOAA_OUTLOOK_URL}SPC_wx_outlks/MapServer/1/query?geometry=${roundToTenth(p.lon)},${roundToTenth(p.lat)}&geometryType=esriGeometryPoint` +
        `&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=dn,label,expire&returnGeometry=false&f=json`
    )
  );
}
