// ---- more numbers ----
function numsCard(model) {
  const s = model.stn || {},
    z = pressOf(model),
    n = model.now,
    L = [],
    tile = (a, b, c) => L.push(`<div class="tl"><small>${a}</small><b>${b}</b><p>${c}</p></div>`),
    H24 = model.n24,
    dew = s.dew != null ? s.dew * 1.8 + 32 : n.dew,
    hum = s.hum ?? n.hum;
  if (z) tile('Air pressure', pressureText(z.now[1]), `Average is ${SHOW_CELSIUS ? '1013' : '29.92'}`);
  if (dew != null)
    tile(
      'Dew point',
      degreesText(dew),
      dew < 50
        ? 'Dry air'
        : dew < 60
          ? 'Comfortable'
          : dew < 65
            ? 'A bit humid'
            : dew < 70
              ? 'Humid'
              : 'Very humid'
    );
  if (hum != null) tile('Humidity', Math.round(hum) + '%', 'How full the air is for its temperature');
  if (s.vis != null) {
    const v = s.vis / 1609.34;
    tile(
      'Visibility',
      v >= 9.5
        ? '10+ miles'
        : v < 1
          ? `${v < 0.2 ? 'Under ¼' : v < 0.38 ? '¼' : v < 0.63 ? '½' : '¾'} mile`
          : `${+v.toFixed(v < 3 ? 1 : 0)} mile${v.toFixed(1) == '1.0' ? '' : 's'}`,
      v >= 6 ? 'Clear for driving' : v >= 1 ? 'Hazy or wet' : 'Thick fog or heavy snow. Slow down'
    );
  }
  if (s.cl) {
    const c = s.cl.find(c => /BKN|OVC|VV/.test(c.a));
    tile(
      'Cloud ceiling',
      c ? c.f.toLocaleString('en-US') + ' ft' : 'None',
      c ? 'Where the main cloud starts' : 'Mostly open sky below 12,000 feet'
    );
  }
  const g = H24.reduce((a, x) => (x.gust != null && (!a || x.gust > a.gust) ? x : a), null);
  if (g)
    tile(
      'Strongest gust',
      g.gust + ' mph',
      g === n ? 'Right now' : `Around ${hourLabel(g.h)}${g.d == model.nd ? '' : ' tomorrow'}`
    );
  if (model.spc) {
    const c = STORM_RISK_WORDS[model.spc.l],
      q = model.spc.to > model.ms && inTimeZone(model.src.tz)(model.spc.to);
    tile(
      'Severe storms',
      c ? c[0] : 'None expected',
      `${c ? c[1] + '. ' : ''}${q ? `Through ${hourLabel(q.h)}${q.d == model.nd ? '' : ' tomorrow'}` : 'Today and tonight'}`
    );
  }
  return L.length < 2
    ? ''
    : foldSec(
        'nums',
        'More numbers',
        `<div class="tls">${L.join('')}</div>`,
        dew != null ? 'dew point ' + degreesText(dew) : ''
      );
}
