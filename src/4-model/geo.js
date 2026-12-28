const milesBetween = (a, b, c, d) => {
  const r = Math.PI / 180,
    x =
      Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 7918 * Math.asin(Math.sqrt(x));
};
const bearingTo = (a, b, c, d) => {
  const r = Math.PI / 180,
    y = Math.sin((d - b) * r) * Math.cos(c * r),
    x = Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r);
  return DOME_DIRECTION_WORDS[Math.round(((Math.atan2(y, x) / r + 360) % 360) / 45) % 8];
};
const nearCity = ([a, o]) => {
  const c = US_CITIES.concat(CANADA_CITIES)
    .map(c => [c.n, milesBetween(a, o, c.lat, c.lon)])
    .sort((x, y) => x[1] - y[1])[0];
  return c[1] < 220 ? c[0] : '';
};
