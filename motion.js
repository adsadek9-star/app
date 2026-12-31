/* ============================================================================
   v59.23 — motion. A thin layer over the app's own CSS: nothing here reads or
   writes the student's data, and every hook is presentation only.
   The eleven principles from the second reel live here or in the motion block at
   the end of styles.css:
     1 squash & stretch   -> .mt-press / .mt-rel on every control
     2 anticipation       -> .mt-hold while a finger rests on a control
     3 staging the focus  -> .mt-focus inside the focus sheet
     4 pose to pose       -> the app's own tab bar keeps its single active marker
     5 follow through     -> .mt-rel overshoots, then settles
     6 slow in / slow out -> every curve is a bezier, never linear
     7 moving in arcs     -> #fab turns and lifts on a curve, the pill travels an arc
     8 secondary action   -> the sheet's backdrop and the tab line answer the main move
     9 snappy timing      -> no duration here is longer than 300ms
    10 exaggerated        -> the done tick overshoots past its resting size
    11 solid drawing      -> press compresses the shadow, release lets it back out
   The ten from the first reel that are motion are here too: the save pulse, the
   row that expands in place, the icon crossfade, the mask reveal, the staged
   focus, the frequency shortening, and the sub-400ms response on a tab press.
   ============================================================================ */
(function () {
  var doc = document, root = doc.documentElement;
  if (root.classList.contains('mt')) return;
  root.classList.add('mt');

  var reduceQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function calm() { return !!(reduceQ && reduceQ.matches); }
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }

  /* ---- 7 frequency of use: a control you keep using moves less each time ---- */
  var uses = Object.create(null);
  function speed(key) {
    var n = uses[key] | 0;
    return n <= 2 ? 1 : (n <= 5 ? 0.72 : 0.5);
  }
  function bump(key) { uses[key] = (uses[key] | 0) + 1; }
  function keyOf(el) {
    return (el.id ? '#' + el.id : '') + '.' + (el.className && el.className.split ? el.className.split(' ')[0] : '') +
      '|' + (el.getAttribute('data-act') || el.getAttribute('data-tab') || '');
  }

  /* ---- 1,2,5,6,11 press: squash, hold, then stretch and settle ---- */
  var PRESS = '.btn, #tabs button, #fab, [data-act], .sicon, .sn6row, .linklike, .tag';
  var downAt = 0, heldTimer = 0, lastEl = null;

  function onDown(e) {
    if (calm() || e.button > 0) return;
    var el = e.target.closest ? e.target.closest(PRESS) : null;
    if (!el || el.hasAttribute('disabled')) return;
    lastEl = el;
    el.style.setProperty('--mt-d', speed(keyOf(el)));
    el.classList.remove('mt-rel');
    el.classList.add('mt-press');
    downAt = Date.now();
    clearTimeout(heldTimer);
    // 2 anticipation: a finger that stays down pulls the control in a little more,
    // so the move that follows is announced before it happens
    heldTimer = setTimeout(function () {
      if (el.classList.contains('mt-press')) el.classList.add('mt-hold');
    }, 140);
  }
  function onUp() {
    clearTimeout(heldTimer);
    var el = lastEl; lastEl = null;
    if (!el) return;
    el.classList.remove('mt-press', 'mt-hold');
    if (calm()) return;
    bump(keyOf(el));
    el.style.setProperty('--mt-d', speed(keyOf(el)));
    el.classList.remove('mt-rel');
    void el.offsetWidth;                       // restart the animation on a fast double tap
    el.classList.add('mt-rel');
    setTimeout(function () { el.classList.remove('mt-rel'); }, 340);
    if (Date.now() - downAt < 300 && el.matches('[data-act="done"], [data-act="toggle"]')) ok(el);
  }
  doc.addEventListener('pointerdown', onDown, { passive: true, capture: true });
  doc.addEventListener('pointerup', onUp, { passive: true, capture: true });
  doc.addEventListener('pointercancel', onUp, { passive: true, capture: true });

  /* ---- 10 exaggerated feedback: the tick jumps past its resting size ---- */
  function ok(el) {
    el.classList.remove('mt-ok');
    void el.offsetWidth;
    el.classList.add('mt-ok');
    setTimeout(function () { el.classList.remove('mt-ok'); }, 620);
  }

  /* 4/7 pose to pose and arcs: the app's own tab bar already marks the active tab with its own
     teal pill, so the motion layer adds no second marker. An earlier build drew one and it sat a
     few pixels off on the floating bar, which is exactly the kind of artefact this release must
     not have; it was removed rather than tuned. */

  /* ---- 9 snappy timing: a tab answers in under 400ms, before the screen paints ---- */
  if (tabs) {
    tabs.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('button'); if (!b || calm()) return;
      tabs.classList.remove('mt-busy');
      void tabs.offsetWidth;
      tabs.classList.add('mt-busy');
      setTimeout(function () { tabs.classList.remove('mt-busy'); }, 420);
    }, { passive: true });
  }

  /* ---- mask reveal: a new screen's blocks come in one after another ---- */
  var view = $('#view'), lastReveal = 0;
  function reveal(host, force) {
    if (!host || calm()) return;
    var now = Date.now();
    if (!force && now - lastReveal < 400) return;
    lastReveal = now;
    var kids = host.children, n = Math.min(kids.length, 9);
    for (var i = 0; i < n; i++) {
      var k = kids[i];
      if (!k || k.nodeType !== 1 || k.classList.contains('mt-in')) continue;
      k.style.setProperty('--mt-i', i);
      k.classList.add('mt-in');
      (function (el) {
        el.addEventListener('animationend', function () { el.classList.remove('mt-in'); }, { once: true });
      })(k);
    }
  }
  if (view) {
    reveal(view, true);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) if (muts[i].addedNodes.length) { reveal(view, false); return; }
    }).observe(view, { childList: true });
  }
  doc.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#tabs')) setTimeout(function () { reveal(view, true); }, 40);
  }, true);

  /* ---- 8 secondary action + slow in / slow out on every sheet the app opens ---- */
  var ov = $('#overlays');
  function sheetIn(el) {
    if (!el || calm() || el.classList.contains('mt-sheet')) return;
    if (el.dataset.mtSheet) return;
    el.dataset.mtSheet = '1';
    var cs = getComputedStyle(el);
    if (cs.animationName && cs.animationName !== 'none') return;   // the app already animates it
    el.classList.add('mt-sheet');
    setTimeout(function () { el.classList.remove('mt-sheet'); }, 340);
  }
  if (ov) {
    new MutationObserver(function () {
      $$('.sheet, .overlay, .wlpage', ov).forEach(sheetIn);
    }).observe(ov, { childList: true, subtree: true });
    $$('.sheet, .overlay, .wlpage', ov).forEach(sheetIn);
  }

  /* ---- 3 staging the focus: inside the focus sheet, the row you are on is the only bright one ---- */
  if (ov) {
    ov.addEventListener('pointerdown', function (e) {
      var sheet = e.target.closest && e.target.closest('.sheet.focus');
      if (!sheet || calm()) return;
      var row = e.target.closest('.tsrow, .row, .card');
      if (!row) return;
      sheet.classList.add('mt-focus');
      row.classList.add('mt-picked');
      var clear = function () {
        sheet.classList.remove('mt-focus');
        row.classList.remove('mt-picked');
        doc.removeEventListener('pointerup', clear, true);
        doc.removeEventListener('pointercancel', clear, true);
      };
      doc.addEventListener('pointerup', clear, true);
      doc.addEventListener('pointercancel', clear, true);
    }, { passive: true });
  }

  /* ---- 12 keep the app's own patterns: nothing here changes a gesture or a label ---- */
})();
