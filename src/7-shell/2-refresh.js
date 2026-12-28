const LATE = 6e3;
// after this long without an answer, the page says it is still waiting
async function refresh() {
  if (S.busy || SNAP || !here()) return;
  S.busy = true;
  S.late = false;
  const p = here(),
    slow = setTimeout(() => {
      S.late = true;
      draw();
    }, LATE);
  draw();
  if (p.me) await follow(p);
  checkAlerts();
  checkSides();
  if (wantsRadar()) loadRadar();
  try {
    S.data[id(p)] = await load(p);
    S.err = false;
    fail.n = 0;
    if (!p.name) p.name = S.data[id(p)].city;
    const ids = S.places.map(id);
    for (const k in S.data) if (!ids.includes(k)) delete S.data[k];
    for (const k in S.al) if (!ids.includes(k)) delete S.al[k];
    for (const o of [S.air, S.gnd, S.obs, S.past, S.met, S.stn, S.norm, S.spc, S.grid])
      for (const k in o) if (!ids.includes(k)) delete o[k];
    save();
    checkSides();
  } catch (e) {
    S.err = e && e.stop ? 'far' : true;
    fail.n = fail.k == id(p) ? fail.n + 1 : 1;
    fail.k = id(p);
    fail.at = nowMs();
    console.warn('forecast:', e && e.message);
  }
  clearTimeout(slow);
  S.busy = S.late = false;
  draw();
  if (p !== here()) refresh();
}
// ---- warnings are asked for on their own, every few minutes, so a failed forecast can't hide them ----
let asking = '',
  alLate = '';
// ---- air quality and snow on the ground, each asked for on its own: the air every hour, the snow every six and only when it could matter for skiing ----
const asked = {};
async function side(o, p, age, f) {
  const k = id(p),
    n =
      (o == S.air
        ? 'a'
        : o == S.gnd
          ? 'g'
          : o == S.met
            ? 'm'
            : o == S.stn
              ? 's'
              : o == S.norm
                ? 'n'
                : o == S.spc
                  ? 'c'
                  : o == S.past
                    ? 'p'
                    : 'o') + k,
    c = o[k];
  if (asked[n] || (c && nowMs() - Math.max(c.at || 0, c.err || 0) < (c.err > (c.at || 0) ? 5 * 6e4 : age)))
    return;
  asked[n] = 1;
  try {
    o[k] = { ...(await f(p, nowMs())), at: nowMs() };
  } catch (e) {
    o[k] = { ...c, err: nowMs() };
    console.warn('extra data:', e && e.message);
  }
  delete asked[n];
  if (S.places.some(x => id(x) == k)) save();
  else delete o[k];
  draw();
  const e = document.getElementById('sn');
  if (e && M) e.textContent = snowSay(M.gnd, nowMs(), rules(S.act, 'ski').back);
}
const skiable = p => {
  const d = S.data[id(p)];
  return actsOn(S.act).some(a => a.snow != null) && !!d && d.hours.some(x => x.t <= 45);
};
// a thaw and a freeze close together: worth knowing whether there is snow on the ground
const thaws = p => {
  const d = M && M.src.lat == p.lat && M.src.lon == p.lon ? M.src : S.data[id(p)],
    t = d
      ? d.hours
          .filter(x => x.ms > nowMs() - 9 * 36e5 && x.ms < nowMs() + ICE_HOURS_AHEAD * 36e5)
          .map(x => x.t)
      : [];
  return S.warn.ice && min(t) <= 32 && max(t) >= 35;
};
const uses = (...K) => K.some(k => on(k) || onMy(k));
// is any of these parts switched on somewhere
function checkSides() {
  const p = here();
  if (!p || SNAP) return;
  const k0 = id(p),
    D0 = S.data[k0];
  if (uses('baro', 'press', 'nums', 'clouds')) {
    side(S.met, p, 36e5, metFor);
    side(S.stn, p, 15 * 6e4, stnFor);
  }
  if (D0 && uses('norm')) {
    const v = (S.norm[k0] || {}).v;
    side(S.norm, p, v && v.d == zoned(D0.tz)(nowMs()).d ? 864e5 : 0, normFor);
  }
  if (uses('nums') && covers(p)) side(S.spc, p, 36e5, spcFor);
  side(S.air, p, 36e5, airFor);
  if (S.data[id(p)]) {
    side(S.obs, p, 4.5 * 6e4, obsFor);
    if (((S.obs[k0] || {}).L || []).length)
      side(S.past, p, (S.past[k0] || {}).d == zoned(D0.tz)(nowMs()).d ? 20 * 6e4 : 0, pastFor);
  }
  if (skiable(p) || thaws(p)) side(S.gnd, p, 6 * 36e5, snowFor);
}
