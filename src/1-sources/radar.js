// ---- radar: the real picture now, then the HRRR model's forecast radar, from Iowa State University's
// Mesonet ----
const IOWA_MESONET_URL = 'https://mesonet.agron.iastate.edu/';
async function fetchRadarForecastTime() {
  const j = await getJson(IOWA_MESONET_URL + 'data/gis/images/4326/hrrr/refp_1080.json'),
    t = Date.parse(j.model_init_utc);
  if (!t) throw new Error('no run');
  return t;
}
const fetchRadarPictureTime = async () => {
  try {
    return (
      Date.parse((await getJson(IOWA_MESONET_URL + 'data/gis/images/4326/USCOMP/n0q_0.json')).meta.valid) || 0
    );
  } catch {
    return 0;
  }
};
