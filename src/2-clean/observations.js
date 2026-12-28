// ---- the nearest airport station's last seven hours: pressure, cloud heights, visibility, dew point ----
const cloudLayersOf = o => {
  const L = (o.cloudLayers || []).filter(c => c.amount),
    R = o.rawMessage || '';
  if (L.length)
    return L.filter(c => /FEW|SCT|BKN|OVC|VV/.test(c.amount) && c.base && c.base.value != null).map(c => ({
      a: c.amount,
      f: Math.round((c.base.value * 3.28084) / 100) * 100
    }));
  const m = [...R.replace(/ RMK.*/, '').matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3})/g)].map(x => ({
    a: x[1],
    f: +x[2] * 100
  }));
  return m.length ? m : /\b(CLR|SKC)\b/.test(R) ? [] : null;
};
