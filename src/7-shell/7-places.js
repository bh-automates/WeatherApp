function add(p) {
  const i = S.places.findIndex(x => id(x) == id(p));
  if (i >= 0) S.at = i;
  else {
    S.places = S.places.concat({ zip: p.zip, name: p.name, lat: p.lat, lon: p.lon });
    S.at = S.places.length - 1;
  }
  S.sel = null;
  save();
  dlg().close();
  refresh();
}
// ---- my location: asked for only when tapped. Rounded to about half a mile, kept on this device, and sent only to weather.gov. The radar asks for the pictures around it ----
const where = () =>
  new Promise((ok, no) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          g => ok({ lat: +g.coords.latitude.toFixed(2), lon: +g.coords.longitude.toFixed(2) }),
          no,
          { timeout: 15e3, maximumAge: 6e5 }
        )
      : no({ code: 2 })
  );
async function follow(p) {
  // on later visits it moves with you, but only if the browser won't have to ask again
  try {
    if ((await navigator.permissions.query({ name: 'geolocation' })).state != 'granted') return;
    const q = await where();
    if (q.lat != p.lat || q.lon != p.lon) Object.assign(p, q, { name: '' });
  } catch {}
}
async function locate(m) {
  if (SNAP) {
    m.textContent = 'Your location works once the app has its own address.';
    return;
  }
  m.textContent = 'Finding you…';
  try {
    const q = { me: 1, zip: '', name: '', ...(await where()) },
      i = S.places.findIndex(x => x.me);
    if (i >= 0) S.places[i] = q;
    else S.places = S.places.concat(q);
    S.at = S.places.indexOf(q);
    S.sel = null;
    S.err = false;
    save();
    dlg().close();
    S.busy ? draw() : refresh();
  } catch (e) {
    m.textContent =
      e && e.code == 1
        ? 'Your browser is blocking location for this page. Allow it in the browser’s site settings, or type a zip code.'
        : 'Your location didn’t come through. Try again, or type a zip code.';
  }
}
