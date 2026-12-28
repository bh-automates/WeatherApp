// ---- official warnings from the National Weather Service ----
const alertLevelClass = e => (/warning|emergency/i.test(e) ? 'w3' : /watch/i.test(e) ? 'w2' : 'w1'),
  ALERT_SECTION_HEADS = {
    WHAT: 'What',
    HAZARD: 'What',
    WHERE: 'Where',
    WHEN: 'When',
    IMPACTS: 'What it means',
    IMPACT: 'What it means',
    'ADDITIONAL DETAILS': 'More'
  };
const ALERT_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function alertFrom(p) {
  // the service's text comes as "* WHAT...Heavy snow." blocks with hard line breaks
  const parts = [];
  for (const b of String(p.description || '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)) {
    const t = b.replace(/\s*\n\s*/g, ' ').trim();
    if (!t) continue;
    const m = t.match(/^\*?\s*([A-Z][A-Z \/]{2,30}?)\.\.\.\s*(.+)$/);
    if (m) parts.push([ALERT_SECTION_HEADS[m[1]] || m[1][0] + m[1].slice(1).toLowerCase(), m[2]]);
    else parts.push(['', t.replace(/^\*\s*/, '')]);
  }
  const todo = String(p.instruction || '')
    .split(/\n\s*\n/)
    .map(x => x.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
  if (todo) parts.push(['What to do', todo]);
  const end = Date.parse(p.ends || '') || 0;
  return {
    event: String(p.event || 'Weather alert'),
    ends: end,
    off: end || Date.parse(p.expires || '') || 0,
    from: Date.parse(p.onset || p.effective || '') || 0,
    office: String(p.senderName || '').replace(/^NWS\s*/, ''),
    sev: ['Extreme', 'Severe', 'Moderate', 'Minor'].indexOf(p.severity),
    parts
  };
}
const alertList = j => {
  const L = (j.features || [])
      .map(f => f.properties || {})
      .filter(
        p =>
          (!p.status || p.status == 'Actual') &&
          p.messageType != 'Cancel' &&
          !/^\s*The [^.]{3,70} (has been (replaced|cancell?ed)|is no longer in effect|has expired)/i.test(
            p.description || ''
          )
      )
      .map(alertFrom),
    r = a => +alertLevelClass(a.event)[1];
  return L.filter((a, i) => L.findIndex(b => b.event == a.event && b.ends == a.ends) == i).sort(
    (a, b) => r(b) - r(a) || (a.sev < 0 ? 9 : a.sev) - (b.sev < 0 ? 9 : b.sev) || a.ends - b.ends
  );
};
