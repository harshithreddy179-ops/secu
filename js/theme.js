// Runs before first paint so the page never flashes the wrong theme.
(function () {
  var t = null;
  try { t = localStorage.getItem('shearline-theme'); } catch (e) { /* storage blocked */ }
  if (t !== 'light') t = 'dark';
  document.documentElement.dataset.theme = t;
})();
