// ---- radar: the real picture now, then the HRRR model's forecast radar, from Iowa State University's Mesonet ----
const IEM = 'https://mesonet.agron.iastate.edu/';
async function radarRun() {
  const j = await get(IEM + 'data/gis/images/4326/hrrr/refp_1080.json'),
    t = Date.parse(j.model_init_utc);
  if (!t) throw new Error('no run');
  return t;
}
const radarSeen = async () => {
  try {
    return Date.parse((await get(IEM + 'data/gis/images/4326/USCOMP/n0q_0.json')).meta.valid) || 0;
  } catch {
    return 0;
  }
};
