/*
 * Light / dark theme switcher.
 * The initial theme is set by the inline script in <head> (saved choice,
 * else the system preference) so the page never flashes the wrong theme.
 * Fires a `themechange` event on document so the canvas can recolour.
 */
(() => {
  'use strict';

  const root = document.documentElement;
  const btn = document.querySelector('[data-theme-toggle]');
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  const saved = () => {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  };

  function apply(theme) {
    root.dataset.theme = theme;
    root.dataset.bsTheme = theme; // Bootstrap components follow the theme
    if (btn) {
      const label = 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' theme';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }

  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');

  if (btn) {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
      apply(next);
    });
  }

  // Follow the system setting until the visitor picks a theme themselves.
  media.addEventListener('change', (e) => {
    const s = saved();
    if (s !== 'light' && s !== 'dark') apply(e.matches ? 'dark' : 'light');
  });
})();
