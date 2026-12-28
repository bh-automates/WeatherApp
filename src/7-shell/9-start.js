// the preview page shows one saved forecast instead of asking for one
function loadPreviewSnapshot() {
  const DEMO = PREVIEW_SNAPSHOT.place;
  state.places = [DEMO];
  state.at = 0;
  state.data = {
    [placeKey(DEMO)]: Object.assign(
      { at: PREVIEW_SNAPSHOT.now, lat: DEMO.lat, lon: DEMO.lon },
      PREVIEW_SNAPSHOT.src
    )
  };
}
// light or dark: set it now, and again whenever the device or the page changes it
function followTheme() {
  applyTheme();
  const th = () => {
    applyTheme();
    draw();
  };
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', th);
  new MutationObserver(th).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}
// the tab to start on, and a tab named in the address (#24, #5, #7, #radar, #sky, #my)
function openFirstTab() {
  state.tab = state.home && tabsShown().includes(MY_PAGE_TAB) ? MY_PAGE_TAB : tabsShown()[0];
  const link = () => {
    const i = ['24', '5', '7', 'radar', 'sky', 'my'].indexOf(location.hash.slice(1).toLowerCase());
    if (i >= 0) goToTab(i);
  };
  link();
  addEventListener('hashchange', link);
}
// once a minute, and whenever the app comes back to the front: ask again for whatever has grown old
function startTimers() {
  const tick = () => {
    if (!placeNow()) return;
    const key = placeKey(placeNow()),
      d = state.data[key];
    if (
      (!d || nowMs() - d.at > 20 * 6e4) &&
      !(forecastFailure.k == key && isBackingOff(forecastFailure.n, forecastFailure.at, [1, 2, 5, 10]))
    )
      return refresh();
    const a = state.al[key];
    if (!a || (a.err ? !isBackingOff(a.ef || 1, a.et || 0, [1, 2, 4.5]) : nowMs() - a.at > 4.5 * 6e4))
      fetchAlerts();
    checkSides();
    if (wantsRadar()) loadRadar();
    draw();
  };
  setInterval(() => {
    if (!document.hidden && !settingsDialog().open) tick();
  }, 6e4);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
  addEventListener('online', () => refresh());
}
// the arrow keys walk the hours of the wheel, and Escape lets go
function wireKeys() {
  document.addEventListener('keydown', e => {
    if (!e.target.closest || !e.target.closest('.wheel')) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) {
      e.preventDefault();
      state.sel =
        state.sel == null
          ? d > 0
            ? 0
            : 23
          : (state.sel + d + shownModel.n24.length) % shownModel.n24.length;
    } else if (e.key == 'Escape') state.sel = null;
    else return;
    redrawWheel();
    document.querySelector('.wheel').focus();
  });
}
// a number typed or a choice made in an editor
function wireFormChanges() {
  document.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.sn)
      stepTo(
        e.target.dataset.sn[0],
        +e.target.dataset.sn[1],
        e.target.value.trim() === '' ? NaN : +e.target.value
      );
    else if (e.target.dataset && e.target.dataset.b != null) bandChange(e.target);
    else if (e.target.dataset && e.target.dataset.lim) limChange(e.target);
    else if (e.target.dataset && e.target.dataset.jlim) jobChange(e.target);
    else if (e.target.dataset && e.target.dataset.of) formType(e.target, true);
  });
  document.addEventListener('input', e => {
    if (e.target.dataset && e.target.dataset.of && e.target.tagName != 'SELECT') formType(e.target);
  });
}
// the add-a-place form: look the town or zip code up, then add it or ask which one
function wirePlaceSearch() {
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const q = e.target.elements.q.value.trim(),
      m = e.target.parentElement.querySelector('.msg');
    if (!q) return;
    if (PREVIEW_SNAPSHOT) {
      m.textContent = 'Adding a place works once the app has its own address.';
      return;
    }
    m.textContent = 'Looking…';
    try {
      placesFound = await findPlaces(q);
      if (!placesFound.length) m.textContent = 'No match. Try a 5-digit zip code.';
      else if (placesFound.length == 1) addPlace(placesFound[0]);
      else
        m.innerHTML =
          'Which one?' +
          placesFound
            .map(
              (p, i) =>
                `<div class="pl2"><button data-found="${i}"><b>${escapeHtml(p.name)}</b><span>${escapeHtml(p.county)}</span></button></div>`
            )
            .join('');
    } catch (x) {
      m.textContent = x.stop
        ? 'No match for that zip code.'
        : 'The lookup didn’t answer. Try again in a moment.';
    }
  });
}
// the first tap goes full screen when that was asked for
function wireFullScreenOnFirstTap() {
  document.addEventListener(
    'click',
    e => {
      if (
        fullScreenArmed &&
        placeNow() &&
        !settingsDialog().open &&
        !e.target.closest('input,[data-do=share],[data-do=settings]')
      )
        goFull(true);
    },
    true
  );
}
// when a sheet closes, the button that opened it gets the focus back
function wireFocusAfterClose() {
  settingsDialog().addEventListener('close', () => {
    const b = document.querySelector(
      SHEET_NOW == 'info' ? '.inf' : /^edit/.test(SHEET_NOW) ? 'button.ed' : '.ib[data-do=settings]'
    );
    if (b) b.focus({ preventScroll: true });
  });
}
// every tap on a button: what the button carries says what to do
function wireTaps() {
  document.addEventListener('click', e => {
    if (document.querySelector('.rs.sure') && !(e.target.closest && e.target.closest('.rs'))) {
      disarm();
      document.querySelectorAll('.toast').forEach(x => x.remove());
    } // a tap anywhere else calls a reset off
    if (e.target === settingsDialog()) {
      settingsDialog().close();
      return;
    }
    const hb = e.target.closest('.hm3');
    if (hb) {
      heatTap(hb, e);
      return;
    }
    const b = e.target.closest('button'),
      g = e.target.closest('.hr');
    if (g) {
      state.sel = state.sel === +g.dataset.i ? null : +g.dataset.i;
      redrawWheel();
      return;
    }
    if (!b) return;
    const d = b.dataset;
    for (const [fits, run] of BUTTON_TAPS) if (fits(d)) return run(d, b, e);
  });
}
// the offline helper, on the published site only
function registerOfflineHelper() {
  if ('serviceWorker' in navigator && !PREVIEW_SNAPSHOT && location.protocol == 'https:')
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
// ---- start-up: everything above is wired here, in this order, and then the app runs ----
function startApp() {
  if (PREVIEW_SNAPSHOT) loadPreviewSnapshot();
  followTheme();
  openFirstTab();
  draw();
  refresh();
  ownLink();
  addEventListener('hashchange', ownLink);
  addEventListener('resize', draw);
  wireSwipes(document.getElementById('app'));
  wireDrags(settingsDialog());
  wireHolds();
  startTimers();
  wireKeys();
  wireFormChanges();
  wirePlaceSearch();
  wireFullScreenOnFirstTap();
  wireFocusAfterClose();
  wireTaps();
  registerOfflineHelper();
}
if (typeof document != 'undefined' && document.getElementById('app')) startApp();
