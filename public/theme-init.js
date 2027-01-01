// Applies saved settings before the page draws, so dark mode never flashes white.
// The accessibility menu saves them as "ositd" and "ositd.theme".
(function () {
  var html = document.documentElement;
  var saved = function (name) {
    try {
      return window.localStorage.getItem(name);
    } catch (e) {
      return null;
    }
  };
  // Settings used to be saved as "ositd.read".
  try {
    var old = saved('ositd.read');
    if (old !== null) {
      if (!saved('ositd')) window.localStorage.setItem('ositd', old);
      window.localStorage.removeItem('ositd.read');
    }
  } catch (e) {}
  var read = saved('ositd');
  if (read) html.setAttribute('data-read', read);
  // A saved choice wins; otherwise the device setting is followed.
  var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  html.setAttribute('data-theme', saved('ositd.theme') || (dark ? 'dark' : 'light'));
  // Someone who has already started goes straight to their workspace, so hide the pre-built start page.
  if (saved('ositd.started') === '1' && !/[?&]framework=/.test(location.search)) html.setAttribute('data-started', '');
})();
