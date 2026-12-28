async function fetchFrontsNow() {
  const L = (await getJson('https://api.weather.gov/products/types/COD/locations/SUS'))['@graph'].slice(
      0,
      12
    ),
    x = L.find(x => x.wmoCollectiveId == 'ASUS02') || L.find(x => x.wmoCollectiveId == 'ASUS01');
  if (!x) throw new Error('no analysis');
  const r = readFrontsBulletin((await getJson(x['@id'])).productText, x.issuanceTime);
  if (!r) throw new Error('analysis unread');
  return r;
}
async function fetchFrontsAhead(n) {
  const u = k =>
      `${NOAA_OUTLOOK_URL}natl_fcst_wx_chart/MapServer/${k + 12 * n}/query?where=1%3D1&outFields=feat,popupconte&outSR=4326&geometryPrecision=2&f=geojson`,
    [a, f] = await Promise.all([getJson(u(1)), getJson(u(2))]);
  return cleanFrontsAhead(a, f);
}
// every airport's latest reading, for the lines of equal pressure and the wind arrows. A big download, so it
// is asked for only when the map is open
async function fetchAirports() {
  const now = Date.now();
  return cleanAirports(
    await getJson(IOWA_MESONET_URL + 'api/1/currents.json?networkclass=ASOS&country=US', 4e4, 2),
    now
  );
}
const satellitePictureUrl = V => {
  const m = v => (v / (256 * 2 ** V.z)) * 40075016.686 - 20037508.343,
    x0 = V.c[0] - V.W / 2 / V.s,
    x1 = V.c[0] + V.W / 2 / V.s,
    y0 = V.c[1] - V.H / 2 / V.s,
    y1 = V.c[1] + V.H / 2 / V.s,
    b = [m(x0), -m(y1), m(x1), -m(y0)].map(v => v.toFixed(0)).join(),
    k = V.W > 500 ? 1.5 : 2;
  return (
    `<img class="satp" alt="" data-u="https://nowcoast.noaa.gov/geoserver/satellite/wms?service=WMS` +
    `&amp;version=1.1.1&amp;request=GetMap&amp;layers=goes_longwave_imagery&amp;styles=&amp;srs=EPSG:3857` +
    `&amp;bbox=${b}&amp;width=${Math.round(V.W * k)}&amp;height=${Math.round(V.H * k)}&amp;transparent=true` +
    `&amp;format=image/png&amp;t=${Math.floor(nowMs() / 6e5)}" ` +
    `style="left:0;top:0;width:${V.W}px;height:${V.H}px">`
  );
};
