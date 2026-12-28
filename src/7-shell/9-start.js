function boot() {
  if (SNAP) {
    const DEMO = SNAP.place;
    S.places = [DEMO];
    S.at = 0;
    S.data = { [id(DEMO)]: Object.assign({ at: SNAP.now, lat: DEMO.lat, lon: DEMO.lon }, SNAP.src) };
  }
  theme();
  const th = () => {
    theme();
    draw();
  };
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', th);
  new MutationObserver(th).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  S.tab = S.home && tabs().includes(MY_PAGE_TAB) ? MY_PAGE_TAB : tabs()[0];
  const link = () => {
    const i = ['24', '5', '7', 'radar', 'sky', 'my'].indexOf(location.hash.slice(1).toLowerCase());
    if (i >= 0) go(i);
  };
  link();
  addEventListener('hashchange', link);
  draw();
  refresh();
  ownLink();
  addEventListener('hashchange', ownLink);
  addEventListener('resize', draw);
  swipes(document.getElementById('app'));
  drags(dlg());
  holds();
  const tick = () => {
    if (!here()) return;
    const k = id(here()),
      d = S.data[k];
    if ((!d || nowMs() - d.at > 20 * 6e4) && !(fail.k == k && held(fail.n, fail.at, [1, 2, 5, 10])))
      return refresh();
    const a = S.al[k];
    if (!a || (a.err ? !held(a.ef || 1, a.et || 0, [1, 2, 4.5]) : nowMs() - a.at > 4.5 * 6e4)) checkAlerts();
    checkSides();
    if (wantsRadar()) loadRadar();
    draw();
  };
  setInterval(() => {
    if (!document.hidden && !dlg().open) tick();
  }, 6e4);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick();
  });
  addEventListener('online', () => refresh());
  document.addEventListener('keydown', e => {
    if (!e.target.closest || !e.target.closest('.wheel')) return;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d) {
      e.preventDefault();
      S.sel = S.sel == null ? (d > 0 ? 0 : 23) : (S.sel + d + M.n24.length) % M.n24.length;
    } else if (e.key == 'Escape') S.sel = null;
    else return;
    rim();
    document.querySelector('.wheel').focus();
  });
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
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const q = e.target.elements.q.value.trim(),
      m = e.target.parentElement.querySelector('.msg');
    if (!q) return;
    if (SNAP) {
      m.textContent = 'Adding a place works once the app has its own address.';
      return;
    }
    m.textContent = 'Looking…';
    try {
      found = await find(q);
      if (!found.length) m.textContent = 'No match. Try a 5-digit zip code.';
      else if (found.length == 1) add(found[0]);
      else
        m.innerHTML =
          'Which one?' +
          found
            .map(
              (p, i) =>
                `<div class="pl2"><button data-found="${i}"><b>${esc(p.name)}</b><span>${esc(p.county)}</span></button></div>`
            )
            .join('');
    } catch (x) {
      m.textContent = x.stop
        ? 'No match for that zip code.'
        : 'The lookup didn’t answer. Try again in a moment.';
    }
  });
  document.addEventListener(
    'click',
    e => {
      if (armed && here() && !dlg().open && !e.target.closest('input,[data-do=share],[data-do=settings]'))
        goFull(true);
    },
    true
  );
  dlg().addEventListener('close', () => {
    const b = document.querySelector(
      SH == 'info' ? '.inf' : /^edit/.test(SH) ? 'button.ed' : '.ib[data-do=settings]'
    );
    if (b) b.focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    if (document.querySelector('.rs.sure') && !(e.target.closest && e.target.closest('.rs'))) {
      disarm();
      document.querySelectorAll('.toast').forEach(x => x.remove());
    } // a tap anywhere else calls a reset off
    if (e.target === dlg()) {
      dlg().close();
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
      S.sel = S.sel === +g.dataset.i ? null : +g.dataset.i;
      rim();
      return;
    }
    if (!b) return;
    const d = b.dataset;
    if (d.tab != null) go(+d.tab);
    else if (d.frame != null) {
      halt();
      frame(+d.frame);
    } else if (d.rv || d.wide != null || d.wday != null || d.wl) {
      halt();
      if (d.rv) {
        S.rv = d.rv;
        S.frame = S.wday = 0;
      } else if (d.wide != null) S.wide = d.wide == '1';
      else if (d.wday != null) S.wday = +d.wday;
      else S.wl = d.wl;
      draw();
      loadRadar();
    } else if (d.play != null) {
      if (play) halt();
      else {
        let n = 0;
        const T = RD.F.length;
        play = setInterval(() => {
          frame((S.frame + 1) % T);
          if (++n >= T * 2) halt();
        }, 800);
      }
    } else if (d.face != null) {
      S.face = +d.face;
      save();
      draw();
    } else if (d.dark != null) {
      S.dark = +d.dark;
      draw();
    } else if (d.moon != null) {
      S.moon = +d.moon;
      draw();
    } else if (d.sw) flip(d.sw);
    else if (d.own) ownTap(d.own, b);
    else if (d.set == 'look') {
      S.look = d.v;
      save();
      theme();
      shown = '';
      draw();
      paint();
    } else if (d.edit != null) {
      if (b.classList.contains('ed') && e.detail > 0) {
        toast('Hold it for 2 seconds to edit this page');
        return;
      }
      openEdit(d.edit);
    } else if (d.up) {
      const L = S.ord.slice(),
        i = L.indexOf(d.up);
      if (i > 0) {
        [L[i - 1], L[i]] = [L[i], L[i - 1]];
        reorder(L);
      }
    } else if (d.bs) bandStep(+d.bs, +d.by);
    else if (d.bx != null) {
      if (b.classList.contains('sure')) bandDrop(+d.bx);
      else {
        dlg()
          .querySelectorAll('.bx.sure')
          .forEach(x => x.classList.remove('sure'));
        b.classList.add('sure');
        b.setAttribute('aria-label', 'Tap again to remove');
      }
    } else if (d.reset) resetTap(b);
    else if (d.st) stepTo(d.st[0], +d.st[1], STEP[d.st[0]].cur()[+d.st[1]] + +d.by);
    else if (d.do == 'wEd' || d.do == 'sEd') {
      stepEd = stepEd == d.do[0] ? '' : d.do[0];
      paint();
    } else if (d.do == 'bandEd') {
      bandEd = !bandEd;
      paint();
    } else if (d.lims) {
      actEd = actEd == d.lims ? '' : d.lims;
      paint();
    } else if (d.say) toast(d.say);
    else if (d.fold) {
      SHUT = S.shut = S.shut.includes(d.fold) ? S.shut.filter(k => k != d.fold) : S.shut.concat(d.fold);
      save();
      draw();
    } else if (d.job) tickOff(d.job);
    else if (d.info != null) about(+d.info);
    else if (d.limr) {
      const l = { ...S.act.lim };
      delete l[d.limr];
      S.act = { ...S.act, lim: l };
      save();
      draw();
      paint();
    } else if (d.do == 'bandAdd') bandAdd();
    else if (d.do == 'partReset') {
      const p = +SH.slice(5);
      if (p == MY_PAGE_TAB) {
        S.ord = ALL_PART_KEYS.slice();
        S.myOff = [];
      } else {
        const L = partsOf(p).map(x => x[0]);
        S.off = S.off.filter(x => !L.includes(x));
      }
      save();
      draw();
      paint();
      if (wantsRadar()) loadRadar();
    } else if (d.do == 'radar') loadRadar(true);
    else if (d.do == 'alerts') {
      const q = dlg();
      q.setAttribute('aria-label', 'Weather warnings');
      q.innerHTML = alertSheet(alerts(), nowMs(), M.src.tz);
      q.showModal();
    } else if (d.place != null) {
      S.at = +d.place;
      S.sel = null;
      save();
      dlg().close();
      S.err = false;
      draw();
      refresh();
    } else if (d.found != null) add(found[+d.found]);
    else if (d.rm != null) {
      if (!b.classList.contains('sure')) {
        b.classList.add('sure');
        b.textContent = 'Tap to remove';
      } else {
        const i = +d.rm,
          cur = here();
        S.places = S.places.filter((_, k) => k != i);
        S.at = Math.max(0, S.places.indexOf(cur));
        save();
        paint();
        draw();
        refresh();
      }
    } else if (d.do == 'settings') {
      SH = 'set';
      STK = [];
      bandEd = false;
      stepEd = '';
      actEd = '';
      dlg().innerHTML = '';
      paint();
      dlg().showModal();
    } else if (d.do == 'close') dlg().close();
    else if (d.do == 'srcs') {
      const e = dlg().querySelector('#srcs');
      if (e) {
        dlg().querySelector('.sheet').scrollTop +=
          e.getBoundingClientRect().top - dlg().querySelector('.sheet').getBoundingClientRect().top;
        e.focus({ preventScroll: true });
      }
    } else if (d.do == 'full') {
      S.full = !isFull();
      save();
      dlg().close();
      goFull(S.full, true);
    } else if (d.tour) tourGo(b, +d.tour);
    else if (d.do == 'tour') {
      const q = dlg();
      SH = 'tour';
      q.setAttribute('aria-label', 'A look at each screen');
      q.innerHTML = `<div class="sheet"><h2>A look at each screen<button class="ib" data-do="close" aria-label="Close">${I.x}</button></h2>${tour()}<button class="wide dn" data-do="close">Done</button></div>`;
      tourFit();
    } else if (d.do == 'install') install(b.parentElement.querySelector('.msg'));
    else if (d.do == 'locate') locate(b.parentElement.querySelector('.msg'));
    else if (d.do == 'share') share();
    else if (d.do == 'clouds') {
      S.cl = !S.cl;
      save();
      draw();
    } else if (d.do == 'refresh') {
      if (SNAP) toast('Live refresh works once the app has its own address');
      else refresh();
    }
  });
  if ('serviceWorker' in navigator && !SNAP && location.protocol == 'https:')
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (typeof document != 'undefined' && document.getElementById('app')) boot();
