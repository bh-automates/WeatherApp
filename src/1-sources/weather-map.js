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
    [a, f] = await Promise.all([getJson(u(1)), getJson(u(2))]),
    say = ((a.features[0] || f.features[0] || {}).properties || {}).popupconte || '',
    v = say.match(/Valid:\s*\w+\s*(.*?)\s*([A-Z][a-z]{2}) (\d+) (\d{4})/);
  if (!v) throw new Error('no chart');
  const m = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(v[2]) + 1,
    pt = w =>
      a.features
        .filter(x => x.geometry && new RegExp('^' + w).test(x.properties.feat))
        .map(x => ({ ll: [x.geometry.coordinates[1], x.geometry.coordinates[0]] }));
  return {
    d: `${v[4]}-${String(m).padStart(2, '0')}-${v[3].padStart(2, '0')}`,
    part: v[1].toLowerCase(),
    H: pt('High'),
    L: pt('Low'),
    F: f.features
      .filter(x => x.geometry)
      .flatMap(x =>
        (x.geometry.type == 'LineString' ? [x.geometry.coordinates] : x.geometry.coordinates).map(c => ({
          k: frontKind(x.properties.feat || x.properties.popupconte || ''),
          P: c.map(p => [p[1], p[0]])
        }))
      )
      .filter(f => f.P.length > 1)
  };
}
// every airport's latest reading, for the lines of equal pressure and the wind arrows. A big download, so it
// is asked for only when the map is open
async function fetchAirports() {
  const now = Date.now(),
    L = (await getJson(IOWA_MESONET_URL + 'api/1/currents.json?networkclass=ASOS&country=US', 4e4, 2)).data
      .filter(
        s => s.lat > 22 && s.lat < 52 && s.lon > -127 && s.lon < -65 && now - Date.parse(s.utc_valid) < 9e6
      )
      .map(s => ({
        a: s.lat,
        o: s.lon,
        p: s.mslp > 940 && s.mslp < 1070 ? s.mslp : null,
        s: s.sknt == null ? null : s.sknt * 1.15078,
        d: s.drct
      }));
  if (L.length < 200) throw new Error('few stations');
  return {
    n: L.length,
    w: L.filter(s => s.s != null && s.d != null).map(s => ({ a: s.a, o: s.o, s: s.s, d: s.d })),
    g: fetchPressureGrid(L.filter(s => s.p != null))
  };
}
// pressures at every whole degree, each the average of the stations around it, nearer ones counting more. A
// reading 5 millibars off its neighbors is left out
const PRESSURE_GRID_COLUMNS = 63,
  PRESSURE_GRID_ROWS = 31;
function fetchPressureGrid(S) {
  const box = q => {
      const b = new Map();
      for (const s of q) {
        const k = Math.floor(s.a) + ',' + Math.floor(s.o);
        b.has(k) ? b.get(k).push(s) : b.set(k, [s]);
      }
      return b;
    },
    at = (b, a, o) => {
      let w = 0,
        v = 0,
        n = 0;
      const c = Math.cos(a * DEGREE),
        A = Math.floor(a),
        O = Math.floor(o);
      for (let i = -4; i <= 4; i++)
        for (let j = -6; j <= 6; j++) {
          const q = b.get(A + i + ',' + (O + j));
          if (q)
            for (const s of q) {
              const x = (s.o - o) * c,
                y = s.a - a,
                d = x * x + y * y;
              if (d < 20) {
                const g = Math.exp(-d / 3.2);
                w += g;
                v += g * s.p;
                if (d < 6) n++;
              }
            }
        }
      return n > 1 ? v / w : NaN;
    };
  let b = box(S);
  b = box(S.filter(s => Math.abs(at(b, s.a, s.o) - s.p) < 5));
  return Array.from({ length: PRESSURE_GRID_ROWS }, (_, j) =>
    Array.from({ length: PRESSURE_GRID_COLUMNS }, (_, i) => {
      const v = at(b, 22 + j, -127 + i);
      return isNaN(v) ? null : +v.toFixed(1);
    })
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
