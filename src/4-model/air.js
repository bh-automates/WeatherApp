// the app's own heads-up, for the first stretch over 100 as far as the charts reach. A state's own air alert
// takes its place
function airAlert(model) {
  const hours = model.H.slice(0, HOURS_AHEAD),
    i = hours.findIndex(x => x.air > 100);
  if (i < 0) return null;
  let e = i;
  while (e < hours.length && hours[e].air > 100) e++;
  const p = hours.slice(i, e).reduce((a, x) => (x.air > a.air ? x : a)),
    b = airBandOf(p.air),
    at = `${hourLabel(p.h)}${p.d == model.nd ? ' today' : ' ' + shortDay(p.d).slice(0, 3)}`,
    z = e < hours.length ? `${hourLabel(hours[e].h)} ${shortDay(hours[e].d)}` : '',
    sm = i
      ? `May reach ${p.air} around ${at}`
      : `${hours[0].air} now${p.air > hours[0].air ? `, up to ${p.air} around ${at}` : ''}`;
  return {
    event: i ? 'Unhealthy air ahead' : 'Unhealthy air now',
    ends: 0,
    off: 0,
    sev: 3,
    air: 1,
    brief: sm,
    parts: [
      [
        'When',
        `${i ? `From ${hourLabel(hours[i].h)} ${shortDay(hours[i].d)}` : 'Now'}${z ? ` until about ${z}` : `, through the next ${HOURS_AHEAD} hours`}. ` +
          `Highest around ${at}, at ${p.air} (${b[1].toLowerCase()}).`
      ],
      [
        'What it means',
        p.air <= 150
          ? 'People with asthma, lung or heart trouble, children, and older adults may feel it. Most others won’t.'
          : p.air <= 200
            ? 'Anyone may feel it, and people with asthma, lung or heart trouble, children, and older adults more so.'
            : 'Everyone is likely to feel it.'
      ],
      [
        'What to do',
        p.air <= 150
          ? 'If you’re in one of those groups, take it easier outside and take more breaks.'
          : p.air <= 200
            ? 'Keep hard or long efforts outside short. If you’re in one of those groups, stay in where you can.'
            : 'Stay inside with the windows closed where you can.'
      ]
    ]
  };
}
