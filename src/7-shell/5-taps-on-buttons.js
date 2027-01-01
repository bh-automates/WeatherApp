// ---- what each button does. A button says what it is for in its data- attributes (d), and the rows are tried in
// this order: the first row whose test fits is the one that runs. To add a button, add a row.
// d: the button's data- attributes, b: the button, e: the tap ----
const BUTTON_TAPS = [
  [
    d => d.tab != null,
    (d, b, e) => {
      goToTab(+d.tab);
    }
  ],
  [
    d => d.frame != null,
    (d, b, e) => {
      stopPlaying();
      showFrame(+d.frame);
    }
  ],
  [
    d => d.rv || d.wide != null || d.wday != null || d.wl,
    (d, b, e) => {
      stopPlaying();
      if (d.rv) {
        state.rv = d.rv;
        state.frame = state.wday = 0;
      } else if (d.wide != null) state.wide = d.wide == '1';
      else if (d.wday != null) state.wday = +d.wday;
      else state.wl = d.wl;
      draw();
      loadRadar();
    }
  ],
  [
    // the switch in the corner of the 7 days: 7 days by time of day, or 14 plain days
    d => d.span,
    (d, b, e) => {
      state.span = state.span == 14 ? 7 : 14;
      draw();
    }
  ],
  [
    d => d.play != null,
    (d, b, e) => {
      if (playTimer) stopPlaying();
      else {
        let n = 0;
        const T = RADAR.F.length;
        playTimer = setInterval(() => {
          showFrame((state.frame + 1) % T);
          if (++n >= T * 2) stopPlaying();
        }, 800);
      }
    }
  ],
  [
    d => d.face != null,
    (d, b, e) => {
      state.face = +d.face;
      saveState();
      draw();
    }
  ],
  [
    d => d.dark != null,
    (d, b, e) => {
      state.dark = +d.dark;
      draw();
    }
  ],
  [
    d => d.moon != null,
    (d, b, e) => {
      state.moon = +d.moon;
      draw();
    }
  ],
  [
    d => d.sw,
    (d, b, e) => {
      flipSetting(d.sw);
    }
  ],
  [
    d => d.own,
    (d, b, e) => {
      ownTap(d.own, b);
    }
  ],
  [
    d => d.set == 'look',
    (d, b, e) => {
      state.look = d.v;
      saveState();
      applyTheme();
      shownHtml = '';
      draw();
      paintSheet();
    }
  ],
  [
    d => d.edit != null,
    (d, b, e) => {
      if (b.classList.contains('ed') && e.detail > 0) {
        showToast('Hold it for 2 seconds to edit this page');
        return;
      }
      openEdit(d.edit);
    }
  ],
  [
    d => d.up,
    (d, b, e) => {
      const L = state.ord.slice(),
        i = L.indexOf(d.up);
      if (i > 0) {
        [L[i - 1], L[i]] = [L[i], L[i - 1]];
        reorder(L);
      }
    }
  ],
  [
    d => d.bs,
    (d, b, e) => {
      bandStep(+d.bs, +d.by);
    }
  ],
  [
    d => d.bx != null,
    (d, b, e) => {
      if (b.classList.contains('sure')) bandDrop(+d.bx);
      else {
        settingsDialog()
          .querySelectorAll('.bx.sure')
          .forEach(x => x.classList.remove('sure'));
        b.classList.add('sure');
        b.setAttribute('aria-label', 'Tap again to remove');
      }
    }
  ],
  [
    d => d.reset,
    (d, b, e) => {
      resetTap(b);
    }
  ],
  [
    d => d.st,
    (d, b, e) => {
      stepTo(d.st[0], +d.st[1], STEP_EDITORS[d.st[0]].cur()[+d.st[1]] + +d.by);
    }
  ],
  [
    d => d.do == 'wEd' || d.do == 'sEd',
    (d, b, e) => {
      stepEditorOpen = stepEditorOpen == d.do[0] ? '' : d.do[0];
      paintSheet();
    }
  ],
  [
    d => d.do == 'bandEd',
    (d, b, e) => {
      tempBandsOpen = !tempBandsOpen;
      paintSheet();
    }
  ],
  [
    d => d.lims,
    (d, b, e) => {
      activityEditorOpen = activityEditorOpen == d.lims ? '' : d.lims;
      paintSheet();
    }
  ],
  [
    d => d.say,
    (d, b, e) => {
      showToast(d.say);
    }
  ],
  [
    d => d.fold,
    (d, b, e) => {
      FOLDS_SHUT = state.shut = state.shut.includes(d.fold)
        ? state.shut.filter(k => k != d.fold)
        : state.shut.concat(d.fold);
      saveState();
      draw();
    }
  ],
  [
    d => d.job,
    (d, b, e) => {
      tickOff(d.job);
    }
  ],
  [
    d => d.info != null,
    (d, b, e) => {
      about(+d.info);
    }
  ],
  [
    d => d.limr,
    (d, b, e) => {
      const l = { ...state.act.lim };
      delete l[d.limr];
      state.act = { ...state.act, lim: l };
      saveState();
      draw();
      paintSheet();
    }
  ],
  [
    d => d.do == 'bandAdd',
    (d, b, e) => {
      bandAdd();
    }
  ],
  [
    d => d.do == 'partReset',
    (d, b, e) => {
      const p = +SHEET_NOW.slice(5);
      if (p == MY_PAGE_TAB) {
        state.ord = ALL_PART_KEYS.slice();
        state.myOff = [];
      } else {
        const L = partsOf(p).map(x => x[0]);
        state.off = state.off.filter(x => !L.includes(x));
      }
      saveState();
      draw();
      paintSheet();
      if (wantsRadar()) loadRadar();
    }
  ],
  [
    d => d.do == 'radar',
    (d, b, e) => {
      loadRadar(true);
    }
  ],
  [
    d => d.do == 'alerts',
    (d, b, e) => {
      const q = settingsDialog();
      q.setAttribute('aria-label', 'Weather warnings');
      q.innerHTML = alertSheet(alertsNow(), nowMs(), shownModel.src.tz);
      q.showModal();
    }
  ],
  [
    d => d.place != null,
    (d, b, e) => {
      state.at = +d.place;
      state.sel = null;
      saveState();
      settingsDialog().close();
      state.err = false;
      draw();
      refresh();
    }
  ],
  [
    d => d.found != null,
    (d, b, e) => {
      addPlace(placesFound[+d.found]);
    }
  ],
  [
    d => d.rm != null,
    (d, b, e) => {
      if (!b.classList.contains('sure')) {
        b.classList.add('sure');
        b.textContent = 'Tap to remove';
      } else {
        const i = +d.rm,
          cur = placeNow();
        state.places = state.places.filter((_, k) => k != i);
        state.at = Math.max(0, state.places.indexOf(cur));
        saveState();
        paintSheet();
        draw();
        refresh();
      }
    }
  ],
  [
    d => d.do == 'settings',
    (d, b, e) => {
      SHEET_NOW = 'set';
      SHEET_STACK = [];
      tempBandsOpen = false;
      stepEditorOpen = '';
      activityEditorOpen = '';
      settingsDialog().innerHTML = '';
      paintSheet();
      settingsDialog().showModal();
    }
  ],
  [
    d => d.do == 'close',
    (d, b, e) => {
      settingsDialog().close();
    }
  ],
  [
    d => d.do == 'srcs',
    (d, b, e) => {
      {
        const e = settingsDialog().querySelector('#srcs');
        if (e) {
          settingsDialog().querySelector('.sheet').scrollTop +=
            e.getBoundingClientRect().top -
            settingsDialog().querySelector('.sheet').getBoundingClientRect().top;
          e.focus({ preventScroll: true });
        }
      }
    }
  ],
  [
    d => d.do == 'full',
    (d, b, e) => {
      state.full = !isFull();
      saveState();
      settingsDialog().close();
      goFull(state.full, true);
    }
  ],
  [
    d => d.tour,
    (d, b, e) => {
      tourGo(b, +d.tour);
    }
  ],
  [
    d => d.do == 'tour',
    (d, b, e) => {
      const q = settingsDialog();
      SHEET_NOW = 'tour';
      q.setAttribute('aria-label', 'A look at each screen');
      q.innerHTML =
        `<div class="sheet"><h2>A look at each screen<button class="ib" data-do="close" ` +
        `aria-label="Close">${UI_ICONS.x}</button></h2>${drawTour()}<button class="wide dn" ` +
        `data-do="close">Done</button></div>`;
      tourFit();
    }
  ],
  [
    d => d.do == 'install',
    (d, b, e) => {
      install(b.parentElement.querySelector('.msg'));
    }
  ],
  [
    d => d.do == 'update',
    (d, b, e) => {
      checkForUpdate(b.parentElement.querySelector('.msg'));
    }
  ],
  [
    d => d.do == 'statusoff',
    (d, b, e) => {
      askStatusOff(b);
    }
  ],
  [
    d => d.do == 'statusoff2',
    (d, b, e) => {
      if (state.warn[d.k]) flipSetting('w:' + d.k);
    }
  ],
  [
    d => d.do == 'statuskeep',
    (d, b, e) => {
      b.closest('.sto').innerHTML = statusOff(d.k).replace(/^<p class="sto">|<\/p>$/g, '');
    }
  ],
  [
    d => d.do == 'sharelink',
    (d, b, e) => {
      shareAppLink(b.parentElement.querySelector('.msg'));
    }
  ],
  [
    d => d.do == 'locate',
    (d, b, e) => {
      useMyLocation(b.parentElement.querySelector('.msg'));
    }
  ],
  [
    d => d.do == 'share',
    (d, b, e) => {
      sharePicture();
    }
  ],
  [
    d => d.do == 'clouds',
    (d, b, e) => {
      state.cl = !state.cl;
      saveState();
      draw();
    }
  ],
  [
    d => d.do == 'refresh',
    (d, b, e) => {
      if (PREVIEW_SNAPSHOT) showToast('Live refresh works once the app has its own address');
      else refresh();
    }
  ]
];
