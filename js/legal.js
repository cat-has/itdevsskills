/* Applies the saved theme to the Privacy and Terms pages (same choice as the app). */
(() => {
  try {
    const p = JSON.parse(localStorage.getItem('devskills200.prefs') || '{}');
    if (p && (p.theme === 'dark' || p.theme === 'light')) {
      document.documentElement.dataset.theme = p.theme;
      document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
          m.removeAttribute('media');
          m.setAttribute('content', p.theme === 'dark' ? '#0f1117' : '#f6f7fb');
        });
      });
    }
  } catch (e) { /* storage blocked: system theme applies */ }
})();
