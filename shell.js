/* v59.16: كان inline في index.html، وبقى ملف عشان الـ CSP من غير inline script. */
/* v59.2: the shell scrolls in its own box, and that box ends exactly on the tab bar.
   The header and the page move into #appScroll, the bar keeps its floating look, and the
   box height comes from the bar's measured top edge. window.scrollTo/scrollY are pointed at
   the box so the app's own "back to the top" calls keep working untouched. */
(function () {
  function go() {
    var b = document.body, hd = document.querySelector('header'), v = document.getElementById('view'), n = document.getElementById('tabs');
    if (!b || !hd || !v || !n) return;
    var w = document.getElementById('appScroll');
    if (!w) { w = document.createElement('div'); w.id = 'appScroll'; b.insertBefore(w, hd); w.appendChild(hd); w.appendChild(v); }
    function size() {
      try {
        var r = n.getBoundingClientRect();
        /* v59.7.1: the space the page leaves at the bottom is what the bar actually covers down
           there. This used to be "window height minus the bar's top edge", which was right while
           the bar lay along the bottom. Since v59.7 the bar is a rail standing in the middle of the
           side on a laptop, so its top edge is the middle of the window and that sum reserved more
           than half the screen, squeezing the scroll box into a slit. A rail is taller than it is
           wide and covers nothing at the bottom, so it reserves nothing; a bottom bar still ends
           the page on its own top edge. Measured, not a breakpoint, so it follows the language
           switch and any future change to the bar's shape. */
        var rail = r.height > r.width;
        var space = rail ? 0 : Math.max(0, Math.round(window.innerHeight - r.top) + 2);
        document.documentElement.style.setProperty('--barSpace', space + 'px');
      } catch (e) { /* keep the fallback */ }
    }
    size(); window.addEventListener('resize', size); window.addEventListener('orientationchange', size);
    setTimeout(size, 250); setTimeout(size, 1200);
    try {
      var orig = window.scrollTo.bind(window);
      window.scrollTo = function (a, c) {
        try {
          if (a && typeof a === 'object') w.scrollTop = (typeof a.top === 'number') ? a.top : w.scrollTop;
          else if (typeof a === 'number') w.scrollTop = (typeof c === 'number') ? c : a;
        } catch (e) { /* ignore */ }
        return orig.apply(window, arguments);
      };
      try { Object.defineProperty(window, 'scrollY', { configurable: true, get: function () { return w.scrollTop; } }); } catch (e) { /* ignore */ }
      try { Object.defineProperty(window, 'pageYOffset', { configurable: true, get: function () { return w.scrollTop; } }); } catch (e) { /* ignore */ }
    } catch (e) { /* ignore */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
