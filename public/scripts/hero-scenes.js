/* Independent visual showcase: no booking, pricing or page data changes. */
(() => {
  'use strict';
  const stage = document.querySelector('.cinematic-stage');
  if (!stage) return;
  const scenes = [...stage.querySelectorAll('[data-shot]')];
  const buttons = [...stage.querySelectorAll('[data-angle]')];
  const toggle = stage.querySelector('.hero-motion');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 'front', paused = prefersReduced.matches, timer = null;
  const show = (angle) => {
    if (!scenes.some(s => s.dataset.shot === angle)) return;
    current = angle;
    scenes.forEach(s => s.classList.toggle('is-active', s.dataset.shot === angle));
    buttons.forEach(b => {
      const active = b.dataset.angle === angle;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  };
  const t = (s) => (window.__TT_I18N__ && window.__TT_I18N__[s]) || s;
  const schedule = () => {
    clearInterval(timer);
    timer = null;
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? t('Play showcase') : t('Pause showcase'));
    toggle.setAttribute('aria-pressed', String(paused));
    if (!paused && !document.hidden) {
      timer = setInterval(() => show(current === 'front' ? 'rear' : 'front'), 6500);
    }
  };
  buttons.forEach(b => b.addEventListener('click', () => {
    paused = true;
    show(b.dataset.angle);
    schedule();
  }));
  toggle.addEventListener('click', () => { paused = !paused; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  prefersReduced.addEventListener?.('change', (e) => { if (e.matches) { paused = true; schedule(); } });
  show('front');
  schedule();
})();
