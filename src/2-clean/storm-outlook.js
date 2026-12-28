// the highest storm risk that covers the place, and when that outlook ends
function cleanStormOutlook(answer) {
  const L = answer.features;
  if (!L) throw new Error('no outlook');
  const a = L.map(f => f.attributes)
    .filter(a => STORM_RISK_WORDS[a.label])
    .sort((a, b) => b.dn - a.dn)[0];
  return {
    v: {
      l: a ? a.label : '',
      to:
        a && /^\d{12}$/.test(a.expire)
          ? Date.parse(a.expire.replace(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)/, '$1-$2-$3T$4:$5Z'))
          : 0
    }
  };
}
