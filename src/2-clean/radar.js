// the real picture, without the faint speckle around each radar. The service colors each strength; anything
// from about 11 dBZ up is kept
// (2 = steady rain or heavier, 1 = light), and a dot counts only if it has neighbors, fewer for the stronger
// ones
const radarEchoKind = (R, G, B) => (Math.min(R, G, B) < 60 || R > 235 ? 2 : G >= 120 && G - R >= 45 ? 1 : 0);
function cleanRadarPixels(p) {
  const on = new Uint8Array(65536);
  for (let i = 0; i < 65536; i++)
    on[i] = p[4 * i + 3] ? radarEchoKind(p[4 * i], p[4 * i + 1], p[4 * i + 2]) : 0;
  for (let i = 0; i < 65536; i++) {
    const x = i & 255,
      y = i >> 8;
    let ok = on[i] > 0;
    if (ok && x > 0 && x < 255 && y > 0 && y < 255) {
      let n = 0;
      for (const a of [-257, -256, -255, -1, 1, 255, 256, 257]) if (on[i + a]) n++;
      ok = n >= (on[i] == 2 ? 2 : 4);
    }
    if (!ok) p[4 * i + 3] = 0;
  }
}
