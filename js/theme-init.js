/* Apply the saved theme before first paint. Dark is the default.
   Kept as an external file so the page needs no CSP 'unsafe-inline'. */
(function () {
  try {
    var saved = localStorage.getItem('qua_theme');
    document.documentElement.setAttribute('data-theme', saved === 'light' ? 'light' : 'dark');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
