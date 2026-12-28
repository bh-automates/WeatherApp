function addPlace(place) {
  const i = state.places.findIndex(x => placeKey(x) == placeKey(place));
  if (i >= 0) state.at = i;
  else {
    state.places = state.places.concat({ zip: place.zip, name: place.name, lat: place.lat, lon: place.lon });
    state.at = state.places.length - 1;
  }
  state.sel = null;
  saveState();
  settingsDialog().close();
  refresh();
}
// ---- my location: asked for only when tapped. Rounded to about half a mile, kept on this device, and sent
// only to weather.gov. The radar asks for the pictures around it ----
const whereAmI = () =>
  new Promise((ok, no) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          g => ok({ lat: +g.coords.latitude.toFixed(2), lon: +g.coords.longitude.toFixed(2) }),
          no,
          { timeout: 15e3, maximumAge: 6e5 }
        )
      : no({ code: 2 })
  );
async function followLocation(place) {
  // on later visits it moves with you, but only if the browser won't have to ask again
  try {
    if ((await navigator.permissions.query({ name: 'geolocation' })).state != 'granted') return;
    const q = await whereAmI();
    if (q.lat != place.lat || q.lon != place.lon) Object.assign(place, q, { name: '' });
  } catch {}
}
async function useMyLocation(m) {
  if (PREVIEW_SNAPSHOT) {
    m.textContent = 'Your location works once the app has its own address.';
    return;
  }
  m.textContent = 'Finding you…';
  try {
    const q = { me: 1, zip: '', name: '', ...(await whereAmI()) },
      i = state.places.findIndex(x => x.me);
    if (i >= 0) state.places[i] = q;
    else state.places = state.places.concat(q);
    state.at = state.places.indexOf(q);
    state.sel = null;
    state.err = false;
    saveState();
    settingsDialog().close();
    state.busy ? draw() : refresh();
  } catch (e) {
    m.textContent =
      e && e.code == 1
        ? 'Your browser is blocking location for this page. Allow it in the browser’s site settings, or type a zip code.'
        : 'Your location didn’t come through. Try again, or type a zip code.';
  }
}
