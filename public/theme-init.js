// Applies the saved/OS theme before first paint to avoid a flash.
// Plain script (no inline code) so it runs under CSP script-src 'self'.
(function () {
  try {
    var t = JSON.parse(localStorage.getItem('pv-theme'));
    if (t !== 'light' && t !== 'dark') {
      t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = t;
  } catch { /* CSS defaults to dark */ }
})();
