const endWords = (a, ms, tz, brief) => {
  if (a.brief) return a.brief + (brief ? '' : '.');
  if (!a.ends) return brief ? 'In effect now' : 'No end time given.';
  const z = zoned(tz),
    q = z(a.ends),
    n = z(ms),
    t = q.m ? clock(q.h + q.m / 60) : hr(q.h),
    w = WEEK[new Date(q.d + 'T12:00Z').getUTCDay()];
  return `Until ${t}${q.d == n.d ? ' today' : ' ' + (brief ? w.slice(0, 3) : w)}${brief ? '' : '.'}`;
};
const alertBar = (A, ms, tz) =>
  !A.length
    ? ''
    : `<button class="alert ${LEVEL(A[0].event)}" data-do="alerts"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19Z"/><path d="M12 9.5v5M12 17.2v.3"/></svg><span><b>${esc(A[0].event)}</b><small>${endWords(A[0], ms, tz, 1)}${A.length > 1 ? `, and ${A.length - 1} more` : ''}</small></span><em>Details</em></button>`;
const alertSheet = (A, ms, tz) =>
  `<div class="sheet"><h2>Weather warnings<button class="ib" data-do="close" aria-label="Close warnings">${I.x}</button></h2>${SHOW_CELSIUS && A.some(a => a.parts.some(p => /\bdegrees?\b|°|below zero|wind chill|heat ind|temperature/i.test(p[1]))) ? '<p>These are weather.gov’s own words, so temperatures in them are in Fahrenheit.</p>' : ''}${A.map(a => `<div class="fold al ${LEVEL(a.event)}"><h3>${esc(a.event)}</h3><p>${endWords(a, ms, tz)} ${a.air ? 'This is the app’s own heads-up, from a computer forecast for the area around you.' : `From the National Weather Service${a.office ? ', ' + esc(a.office) : ''}.`}</p>${a.parts.map(([h, t]) => `${h ? `<h4>${esc(h)}</h4>` : ''}<div>${esc(t)}</div>`).join('')}</div>`).join('')}</div>`;
