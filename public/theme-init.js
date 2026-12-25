// Sets the colour theme before the page draws, so dark mode never flashes white.
// A saved choice wins; otherwise the device setting is followed.
(function () {
  var saved = null;
  try {
    saved = window.localStorage.getItem('ositd.theme');
  } catch (e) {}
  var dark = saved ? saved === 'dark' : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  // Other choices from the accessibility menu.
  try {
    var read = window.localStorage.getItem('ositd.read');
    if (read) document.documentElement.setAttribute('data-read', read);
  } catch (e) {}
  // Someone who has already started goes straight to their workspace, so hide the pre-built start page.
  try {
    if (window.localStorage.getItem('ositd.started') === '1' && !/[?&]framework=/.test(location.search)) {
      document.documentElement.setAttribute('data-started', '');
    }
  } catch (e) {}
})();
