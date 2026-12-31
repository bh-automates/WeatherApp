// ---- the app's address as a QR code, for Settings, Share this app. The square comes finished from
// 3-tables/app-link.js. It is always black on white with a clear white margin four squares wide, in dark mode
// too, because that is what a phone's camera reads best ----
const QR_MARGIN = 4;
function drawAppQr() {
  const across = APP_LINK_QR.length + 2 * QR_MARGIN;
  let dark = '';
  APP_LINK_QR.forEach((row, r) => {
    // each run of dark squares in a row is one bar
    for (const run of row.matchAll(/1+/g))
      dark += `M${run.index + QR_MARGIN} ${r + QR_MARGIN}h${run[0].length}v1h-${run[0].length}z`;
  });
  return (
    `<svg class="qr" viewBox="0 0 ${across} ${across}" role="img" shape-rendering="crispEdges" ` +
    `aria-label="QR code that opens ${APP_LINK_SHOWN}"><rect width="${across}" height="${across}" fill="#fff"/>` +
    `<path d="${dark}" fill="#000"/></svg>`
  );
}
// the Settings section. One button: it hands the link to the phone's own share list, or copies it where there is none
const shareAppRow = () =>
  PREVIEW_SNAPSHOT
    ? ''
    : settingsFold(
        'shareapp',
        'Share this app',
        'QR code and link',
        `<div class="qrb">${drawAppQr()}<b>${APP_LINK_SHOWN}</b></div>` +
          `<p>Have someone point their phone’s camera at the square, or send them the link. The app opens in ` +
          `their browser. It is free, with no account, and their places stay on their own phone.</p>` +
          `<button class="wide" data-do="sharelink">${navigator.share ? 'Send the link' : 'Copy the link'}</button>` +
          `<div class="msg" role="status"></div>` +
          `<p>To keep it like an app, on an iPhone: tap Share, then Add to Home Screen. On Android: open the ` +
          `browser’s menu, then tap Add to Home screen.</p>`
      );
