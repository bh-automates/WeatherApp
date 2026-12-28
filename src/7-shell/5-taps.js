// the button on a page opens only when it is held for 2 seconds, so a scroll or a stray tap never does. A
// keyboard or a screen reader presses it as usual
const HOLD_MS = 2000;
function openEdit(p) {
  SHEET_NOW = 'edit:' + p;
  paintSheet();
  if (!settingsDialog().open) settingsDialog().showModal();
  settingsDialog().querySelector('.sheet').scrollTop = 0;
}
function wireHolds() {
  let t = 0,
    at = null,
    done = false;
  const stop = () => {
    clearTimeout(t);
    t = 0;
    at = null;
    document.querySelectorAll('button.ed.go').forEach(x => x.classList.remove('go'));
  };
  document.addEventListener('pointerdown', e => {
    done = false;
    stop();
    const b = e.target.closest && e.target.closest('button.ed');
    if (!b || e.button) return;
    at = [e.clientX, e.clientY];
    b.classList.add('go');
    t = setTimeout(() => {
      stop();
      done = true;
      if (navigator.vibrate)
        try {
          navigator.vibrate(25);
        } catch {}
      openEdit(b.dataset.edit);
    }, HOLD_MS);
  });
  document.addEventListener('pointermove', e => {
    if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 14) stop();
  });
  for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, stop);
  document.addEventListener('contextmenu', e => {
    if (e.target.closest && e.target.closest('button.ed')) e.preventDefault();
  });
  document.addEventListener(
    'click',
    e => {
      if (done) {
        done = false;
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  ); // letting go after a hold is not a tap on what just opened
}
const reorder = L => {
  state.ord = L;
  saveState();
  draw();
  paintSheet();
};
// drag a part by its two lines: the row follows the finger past its neighbors, and the page follows when you
// let go
function wireDrags(q) {
  let row = null;
  q.addEventListener('pointerdown', e => {
    const g = e.target.closest && e.target.closest('.gr');
    if (!g || e.button) return;
    e.preventDefault();
    row = g.closest('.er');
    row.classList.add('mvg');
    try {
      g.setPointerCapture(e.pointerId);
    } catch {}
  });
  q.addEventListener('pointermove', e => {
    if (!row) return;
    const box = q.querySelector('.sheet'),
      r = box.getBoundingClientRect();
    if (e.clientY < r.top + 60) box.scrollTop -= 9;
    else if (e.clientY > r.bottom - 60) box.scrollTop += 9;
    for (const o of row.parentElement.children) {
      if (o === row) continue;
      const b = o.getBoundingClientRect(),
        mid = b.top + b.height / 2,
        after = row.compareDocumentPosition(o) & 4;
      if (after && e.clientY > mid) o.after(row);
      else if (!after && e.clientY < mid) {
        o.before(row);
        break;
      }
    }
  });
  const end = () => {
    if (!row) return;
    row.classList.remove('mvg');
    const L = [...row.parentElement.children].map(x => x.dataset.id);
    row = null;
    reorder(L);
  };
  q.addEventListener('pointerup', end);
  q.addEventListener('pointercancel', end);
}
// the heatmap boxes are small, so a tap anywhere on them takes the nearest one, and marks that part of that
// day on all four
let hOff;
const heatTap = (m, e) => {
  const B = [...m.querySelectorAll('[data-hb]')],
    far = b => {
      const r = b.getBoundingClientRect();
      return (r.x + r.width / 2 - e.clientX) ** 2 + (r.y + r.height / 2 - e.clientY) ** 2;
    },
    b = B.includes(e.target) ? e.target : B.reduce((a, x) => (far(x) < far(a) ? x : a));
  const un = () => document.querySelectorAll('.hm .on').forEach(x => x.classList.remove('on'));
  un();
  clearTimeout(hOff);
  B.forEach(x => x.classList.toggle('on', x.dataset.hb == b.dataset.hb));
  showToast(b.dataset.say);
  const o = document.querySelector('.toast'),
    y = m.getBoundingClientRect().top;
  if (o && y > 120) o.style.bottom = innerHeight - y + 6 + 'px';
  hOff = setTimeout(un, TOAST_MS);
};
// ---- tabs: tap one, or swipe sideways. A swipe has to be quick and mostly level, so scrolling and taps on
// the wheel stay as they are,
// and one that starts at the very edge is left to the phone's own back gesture ----
function goToTab(i, from = 0) {
  if (!(i >= 0 && i < TAB_NAMES.length) || i === state.tab) return;
  stopPlaying();
  state.tab = i;
  state.sel = state.undo = null;
  state.moon = state.dark = state.frame = state.wday = 0;
  draw();
  if (wantsRadar()) loadRadar();
  scrollTo(0, 0);
  const m = document.querySelector('main');
  if (from && m && m.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches)
    m.animate(
      [
        { transform: `translateX(${from * 48}px)`, opacity: 0.3 },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 170, easing: 'ease-out' }
    );
}
let swipeStart = null;
function wireSwipes(el) {
  el.addEventListener(
    'touchstart',
    e => {
      const t = e.touches[0],
        edge = 28;
      swipeStart =
        e.touches.length == 1 &&
        shownModel &&
        !settingsDialog().open &&
        screenShape() != 'desk' &&
        !(window.visualViewport && visualViewport.scale > 1.05) &&
        t.clientX > edge &&
        t.clientX < innerWidth - edge
          ? { x: t.clientX, y: t.clientY, at: Date.now() }
          : null;
    },
    { passive: true }
  );
  el.addEventListener(
    'touchmove',
    e => {
      if (swipeStart && e.touches.length > 1) swipeStart = null;
    },
    { passive: true }
  );
  el.addEventListener(
    'touchcancel',
    () => {
      swipeStart = null;
    },
    { passive: true }
  );
  el.addEventListener(
    'touchend',
    e => {
      if (!swipeStart) return;
      const t = e.changedTouches[0],
        x = t.clientX - swipeStart.x,
        y = t.clientY - swipeStart.y,
        ms = Date.now() - swipeStart.at;
      swipeStart = null;
      if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y) && ms < 800) {
        if (fullScreenArmed && placeNow()) goFull(true);
        const V = tabsShown();
        goToTab(V[V.indexOf(state.tab) + (x < 0 ? 1 : -1)], x < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );
}
