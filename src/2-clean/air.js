// the air ahead as one record: when it starts, the U.S. air quality index for each hour, and the UV index
function cleanAir(answer) {
  const h = answer.hourly,
    t = Date.parse(h.time[0] + 'Z');
  if (!t || !h.us_aqi.some(x => x != null)) throw new Error('no air');
  return {
    t,
    v: h.us_aqi.map(x => (x == null ? null : Math.round(x))),
    uv: (h.uv_index || []).map(x => (x == null ? null : +x.toFixed(1)))
  };
}
