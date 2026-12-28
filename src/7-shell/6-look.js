// ---- light or dark: as the device says, unless you picked one ----
function applyTheme() {
  const t =
    document.documentElement.dataset.theme ||
    new URLSearchParams(location.search).get('theme') ||
    (state.look == 'auto' ? '' : state.look);
  IS_DARK = t ? t == 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  document.documentElement.classList.toggle('dark', IS_DARK);
  document.querySelectorAll('meta[name=theme-color]').forEach(m => {
    m.content = (t ? IS_DARK : /dark/.test(m.media || m.getAttribute('media'))) ? '#121417' : '#ffffff';
  });
}
// ---- full screen: browsers only allow it from a tap, so the first tap after opening does it. iPhones allow
// it only from the home screen ----
const canFull = () => !!document.fullscreenEnabled,
  isFull = () => !!document.fullscreenElement,
  isInstalled = () =>
    navigator.standalone === true || (matchMedia('(display-mode: fullscreen)').matches && !isFull());
let fullScreenArmed = !PREVIEW_SNAPSHOT && state.full && canFull() && !isInstalled();
function goFull(on, say) {
  fullScreenArmed = false;
  const no = () => {
    if (say) showToast('This browser didn’t allow full screen');
  };
  try {
    const p = on
      ? document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      : document.exitFullscreen();
    if (p && p.catch) p.catch(no);
  } catch {
    no();
  }
}
const settingsDialog = () => document.getElementById('set');
const TOAST_MS = 4500;
const showToast = t => {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const d = document.createElement('div');
  d.className = 'toast';
  d.setAttribute('role', 'status');
  d.textContent = t;
  (settingsDialog().open ? settingsDialog() : document.body).append(d);
  setTimeout(() => d.remove(), TOAST_MS);
};
