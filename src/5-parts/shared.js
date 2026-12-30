// the foot of a bar: the low in bold, and the day's highest dew point beside it, softer, each under a quiet
// label. The degree sign hangs a little, so the labels sit over the digits
const foot = (x, c) => {
  const ink = barInkOnColor(c) == '#fff' ? '#ffffff' : '#1a1a1a',
    bg = deeperShade(c),
    l = `style="color:${quieterInk(ink, bg, 0.36, 3.7)}"`;
  return (
    `<div class="lw"><span><em ${l}>low</em><b>${degreesText(x.lo)}</b></span><span ` +
    `style="color:${quieterInk(ink, bg, 0.24, 4.1)}"><em ${l}>dew</em><b>${degreesText(x.dew)}</b></span>` +
    `</div>`
  );
};
const uvTag = v => {
  const b = uvBandOf(v);
  return `<span class="uvt" style="background:${b[3]};color:${b[4]}">UV ${Math.round(v)}</span>`;
};
const dropIcon = (z = 14) =>
  `<svg class="dp" width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 ` +
  `1.6C10.4 5 12.6 7.5 12.6 10.100a4.6 4.6 0 0 1-9.2 0C3.4 7.5 5.6 5 8 1.600Z"/></svg>`;
const flakeIcon = (z = 14) =>
  `<svg class="fk" width="${z}" height="${z}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 ` +
  `1.2v13.6M2.1 4.6l11.8 6.8M2.1 11.4l11.8-6.8M6.2 2.4 8 4l1.8-1.6M6.2 13.6 8 12l1.8 1.6M2.2 ` +
  `7l2.3-.8-.4-2.4M13.8 9l-2.3.8.4 2.4M2.2 9l2.3.8-.4 2.4M13.8 7l-2.3-.8.4-2.4"/></svg>`;
// ---- drawing ----
// every section that folds, on every page: its title, a short word on what is inside while it is closed, and
// the same arrow. FOLDS_SHUT lists the closed ones
let FOLDS_SHUT = [];
const foldSec = (k, t, body, sum = '') => {
  const open = !FOLDS_SHUT.includes(k);
  return (
    `<div class="fs${open ? '' : ' shut'}"><h3><button data-fold="${k}" ` +
    `aria-expanded="${open}">${t}${!open && sum ? `<span>${sum}</span>` : ''}<i></i></button>` +
    `</h3>${open ? `<div class="fb">${body}</div>` : ''}</div>`
  );
};
// how each kind of amount is written and drawn. 'min' is the least that counts as any at all
const AMOUNT_KINDS = {
    rain: { min: 0.005, say: rainAmountText, ic: dropIcon, name: 'Rain', row: 'rnw', box: 'rbk', txt: 'kr' },
    snow: { min: 0.02, say: snowAmountText, ic: flakeIcon, name: 'Snow', row: 'snw', box: 'sbk', txt: 'ks' }
  },
  AMOUNT_KEYS = ['rain', 'snow'];
const arrowIcon = (dir, w, s = 16) =>
  !dir || w == null
    ? ''
    : `<svg class="ar" width="${s}" height="${s}" viewBox="-8 -8 16 16" role="img" aria-label="wind from ${dir}, ${w} mph">${wheelArrow(0, 0, dir, w)}</svg>`;
function skyIcon(s, night, z = 20) {
  if (s == null) return '';
  const l = cloudLevel(s),
    cl = 'M6 17h10a3.6 3.6 0 0 0 .4-7.2A5.2 5.2 0 0 0 6.6 11 3.1 3.1 0 0 0 6 17Z';
  const sunp = night
    ? '<path class="mo" d="M15.5 13.2A6 6 0 0 1 8.6 4.6a6 6 0 1 0 6.9 8.6Z"/>'
    : '<g class="su"><circle cx="11" cy="11" r="4"/><path d="M11 3.2v2M11 16.8v2M3.2 11h2M16.8 11h2M5.5 ' +
      '5.5l1.4 1.4M15.1 15.1l1.4 1.4M16.5 5.5l-1.4 1.4M6.9 15.1l-1.4 1.4"/></g>';
  return (
    `<svg class="sk" width="${z}" height="${z}" viewBox="0 0 22 22" role="img" ` +
    `aria-label="${CLOUD_WORDS[l]} ` +
    (`sky">` +
      (l == 3
        ? ''
        : `<g transform="` +
          (l == 2 ? 'translate(4.5 -1.5) scale(.75)' : l == 1 ? 'translate(1.5 0) scale(.9)' : '') +
          `">${sunp}</g>`) +
      `` +
      (l >= 2
        ? `<path class="cl${l == 3 ? ' dk' : ''}" d="${cl}"/>`
        : l == 1
          ? `<path class="cl" transform="translate(7 9) scale(.6)" d="${cl}"/>`
          : '') +
      `</svg>`)
  );
}
const escapeHtml = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
