// ---- sharing: the items themselves, packed into a link or a code. No places, and nothing kept anywhere else
// ----
const packOwn = L => {
  const b = new TextEncoder().encode(
    JSON.stringify(
      L.map(([t, x]) => {
        const { k, ...y } = x;
        return [t, y];
      })
    )
  );
  let s = '';
  b.forEach(c => (s += String.fromCharCode(c)));
  return 'W1' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
function unpackOwn(t) {
  // takes a whole link or just its code. Gives null for anything that isn't one
  t = String(t).slice(0, 60000);
  const m = /(?:#add=|^\s*)(W1[A-Za-z0-9_-]+)\s*$/.exec(t.replace(/\s+/g, ''));
  if (!m) return null;
  try {
    const s = atob(m[1].slice(2).replace(/-/g, '+').replace(/_/g, '/')),
      a = JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, c => c.charCodeAt(0)))
      );
    if (!Array.isArray(a)) return null;
    const L = a
      .slice(0, 2 * MAX_OWN_ITEMS)
      .map(e => {
        if (!Array.isArray(e)) return null;
        const t = e[0] === 'job' ? 'job' : e[0] === 'act' ? 'act' : '',
          x = t && cleanItem(e[1], t == 'job');
        return x && [t, x];
      })
      .filter(Boolean);
    return L.length ? L : null;
  } catch {
    return null;
  }
}
// installing: Chrome and Edge hand over their own question to show on a tap. Elsewhere the steps are said in
// words
let installPrompt = null;
if (window.addEventListener) {
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
  });
  addEventListener('appinstalled', () => {
    installPrompt = null;
    showToast('Installed. Open it from its own icon.');
  });
}
const installed = () =>
  navigator.standalone === true ||
  (!isFull() &&
    ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches));
async function install(m) {
  if (installPrompt) {
    const a = installPrompt;
    installPrompt = null;
    try {
      await a.prompt();
    } catch {}
    return;
  }
  const u = navigator.userAgent;
  m.textContent =
    /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)
      ? 'Tap Share, then Add to Home Screen.'
      : /Android/.test(u)
        ? 'Open your browser’s menu, then tap Add to Home screen.'
        : 'In Chrome or Edge, open the menu and look for Install. In Chrome it is under Cast, save, and share.';
}
// ---- sharing the app itself: Settings, Share this app. The phone's own share list where there is one.
// Elsewhere the link is copied, and if even that is refused it is written out to copy by hand ----
async function shareAppLink(message) {
  if (navigator.share)
    try {
      await navigator.share({
        title: 'Weather',
        text: 'A weather app I use. Free, no ads, no account.',
        url: APP_LINK
      });
      return;
    } catch (e) {
      if (e && e.name == 'AbortError') return;
    }
  try {
    await navigator.clipboard.writeText(APP_LINK);
    message.textContent = 'Link copied. Paste it in a message.';
  } catch {
    message.textContent = APP_LINK;
  }
}
// ---- checking for an update. The offline helper opens the app from the copy on this device and fetches the
// newest page for next time, so a new version normally shows on the second open. This asks the site which
// version it serves now. When that is another one, it has the helper fetch the new page, waits until the
// helper has kept it, and opens the app again. Places and settings stay on the device and are not touched ----
async function checkForUpdate(message) {
  const say = text => {
    message.textContent = text;
  };
  say('Checking…');
  let newest;
  try {
    const answer = await fetch(`version.json?now=${Date.now()}`, { cache: 'no-store' });
    newest = (await answer.json()).version;
    if (!answer.ok || typeof newest != 'string' || !newest) throw new Error('no version');
  } catch {
    say('Couldn’t check. Try again when you are online.');
    return;
  }
  if (newest === APP_VERSION) {
    say('You have the latest version.');
    return;
  }
  say(`Found version ${newest}. Updating…`);
  await keepNewPage(newest);
  location.reload();
}
// asking for the page makes the helper fetch the new one behind its kept copy. This waits until the kept copy
// is the new version, ten seconds at most, so that opening the app again shows it
async function keepNewPage(newest) {
  try {
    await fetch('index.html', { cache: 'reload' });
    if (!window.caches || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    for (let tries = 0; tries < 25; tries++) {
      const kept = await caches.match('index.html');
      if (kept && (await kept.text()).includes(`const APP_VERSION = '${newest}';`)) return;
      await new Promise(done => setTimeout(done, 400));
    }
  } catch {}
}
// ---- share: one picture with the sentence, the wheel and the 5 days. It is made of the app's own parts on a
// phone's width, in the app's own styles, so whatever changes on the pages changes here too ----
function shareCard() {
  const W = 390,
    cls = document.documentElement.classList.contains('dark') ? 'phone dark' : 'phone',
    from = shownModel.obs
      ? (shownModel.obs.est ? 'Estimated from nearby stations now' : 'Measured now') +
        ', then weather.gov’s forecast' +
        (shownModel.src.adj ? ', adjusted to match' : '')
      : 'Forecast from weather.gov';
  const d = document.createElement('div');
  d.className = cls;
  d.style.cssText = `width:${W}px;background:var(--bg);color:var(--ink);font:16px/1.35 Carlito,Calibri,sans-serif`;
  d.innerHTML =
    `<header style="position:static"><div class="pl"><b>${escapeHtml(placeNow().name)}</b>` +
    `<span>${shortDay(shownModel.nd)}, ${clockText(shownModel.nh)}. ${from}</span></div>` +
    `</header>${alertBar(alertsNow(), nowMs(), shownModel.src.tz).replace(/<em>.*?<\/em>/, '')}<div ` +
    `class="say"><span>${shownModel.line}</span></div><main ` +
    `style="padding-bottom:18px">${drawWheel(shownModel, null)}${drawFiveDays(shownModel)}</main>`;
  const css = document.getElementById('css').textContent,
    box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px`;
  document.body.append(box); // laid out once, apart from the page's own size and styles, to learn how tall it is
  const r = box.attachShadow({ mode: 'open' });
  r.innerHTML = `<style>${css}</style>`;
  r.append(d);
  const b = d.getBoundingClientRect(),
    h = Math.ceil((b.height / b.width) * W) || 900;
  box.remove();
  return {
    w: W,
    h,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}">` +
      `<style>${css}</style><foreignObject width="100%" ` +
      `height="100%">${new XMLSerializer().serializeToString(d)}</foreignObject></svg>`
  };
}
async function sharePicture() {
  if (!shownModel) return;
  if (PREVIEW_SNAPSHOT) {
    showToast('Sharing works once the app has its own address');
    return;
  }
  try {
    const c = shareCard(),
      img = new Image();
    await new Promise((ok, no) => {
      img.onload = ok;
      img.onerror = no;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.svg);
    });
    const k = document.createElement('canvas');
    k.width = c.w * 4;
    k.height = c.h * 4;
    const x = k.getContext('2d');
    x.scale(4, 4);
    x.drawImage(img, 0, 0, c.w, c.h);
    const blob = await new Promise(r => k.toBlob(r, 'image/png')),
      f = new File([blob], 'weather.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] }))
      await navigator.share({ files: [f], title: 'Weather for ' + placeNow().name });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'weather.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
      showToast('Picture saved to your downloads');
    }
  } catch (e) {
    if (e && e.name == 'AbortError') return;
    showToast('That picture didn’t work. Try once more.');
  }
}
