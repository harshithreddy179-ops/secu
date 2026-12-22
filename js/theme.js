// Runs before first paint so the page never flashes the wrong theme.
// The choice is light, dark or system. The page is dark until the reader picks.
(function () {
  var root = document.documentElement, light = matchMedia('(prefers-color-scheme: light)'), key = 'shearline-theme', pick = null;
  function paint() {
    root.dataset.theme = pick === 'system' ? (light.matches ? 'light' : 'dark') : pick;
    var bar = document.querySelector('meta[name="theme-color"]'); if (bar) bar.content = root.dataset.theme === 'light' ? '#f6f5ee' : '#0a0e1f';
  }
  function set(t, save) {
    pick = t === 'light' || t === 'system' ? t : 'dark'; paint();
    if (save) try { localStorage.setItem(key, pick); } catch (e) { /* storage blocked */ }
  }
  var saved = null; try { saved = localStorage.getItem(key); } catch (e) { /* storage blocked */ }
  set(saved);
  light.addEventListener('change', paint);
  window.shearlineTheme = { get: function () { return pick; }, set: function (t) { set(t, true); } };
})();
