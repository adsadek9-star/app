/* Senny avatar: tooth with a mint star that shows the chat state.
   const a = SennyAvatar.mount(element);
   a.set('think');
   a.set('exam', { days: 3, subject: 'Pathology' });
   a.destroy();
*/
(function () {
  'use strict';
  const TOOTH = 'M512 172C475 149 434 137.5 393 137.5C295 137.5 222 205 207 307C204 325 203 340 203 355C203 460 250 530 273 620C298 725 325 874 401 874C471 874 465 746 512 746C559 746 553 874 622 874C699 874 726 725 751 620C774 530 821 460 821 355C821 340 820 325 817 307C802 205 728 137.5 630 137.5C589 137.5 549 149 512 172Z';
  const STAR = 'M0-58L18-18L58 0L18 18L0 58L-18 18L-58 0L-18-18Z';
  const INK = '#0f766e', MINT = '#5eead4', DARK = '#0b1214';
  const SMILE = 'M440 524Q475 564 512 564Q549 564 584 524';
  const SMALL = 'M466 545Q512 565 558 545';
  const SAD = 'M450 555Q512 515 574 555';
  const HAPPY = 'M392 445q32-36 64 0M568 445q32-36 64 0';
  const SLEEP = 'M392 432q32 28 64 0M568 432q32 28 64 0';
  const STATES = {
    idle: 'Senny is here', listen: 'Senny is listening', think: 'Senny is thinking',
    done: 'Done', scan: 'Reading your photo', add: 'Added to your plan',
    lock: 'This item is locked', limit: 'Senny is resting until midnight',
    ask: 'Senny has a question', ok: 'Waiting for your OK',
    off: 'No internet', exam: 'Exam soon'
  };

  function text(x, y, size, fill, value) {
    const safe = String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<text x="${x}" y="${y}" font-size="${size}" font-weight="500" fill="${fill}" text-anchor="middle">${safe}</text>`;
  }

  function mount(host) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    host.innerHTML = `<svg viewBox="0 0 1024 1024" width="100%" height="100%" role="img">
      <g class="back"></g>
      <g class="tooth"><path fill="#fff" d="${TOOTH}"/>
        <g class="eyes" fill="${INK}"><circle cx="424" cy="432" r="34"/><circle cx="600" cy="432" r="34"/></g>
        <path class="arc" fill="none" stroke="${INK}" stroke-width="28" stroke-linecap="round"/>
        <path class="mouth" fill="none" stroke="${INK}" stroke-width="42" stroke-linecap="round"/>
      </g>
      <g class="prop"></g>
      <g class="star"><path fill="${MINT}" d="${STAR}"/></g>
      <g class="over"></g>
    </svg>`;
    const q = (s) => host.querySelector(s);
    const svg = q('svg'), tooth = q('.tooth'), eyes = q('.eyes'), arc = q('.arc'),
      mouth = q('.mouth'), prop = q('.prop'), over = q('.over'), star = q('.star'), back = q('.back');
    let state = 'idle', info = {}, start = performance.now(), frame = 0;

    function draw(now) {
      const k = still ? 1 : (now - start) / 1000;
      let x = 784, y = 242, size = 1, spin = 0, alpha = 1, shapes = '', top = '', ex = 0, ey = 0, behind = false;

      if (state === 'idle') size = 1 + 0.15 * Math.sin(k * 2.5);
      if (state === 'listen') { x = 850; y = 470 + 20 * Math.sin(k * 3); size = 1.1; ex = 10; ey = 6; }
      if (state === 'think') {
        const a = k * 2.6;
        x = 512 + 420 * Math.cos(a); y = 500 + 130 * Math.sin(a);
        size = 0.95 + 0.25 * Math.sin(a); spin = k * 90; behind = Math.sin(a) < 0;
      }
      if (state === 'done') { size = 1 + Math.max(0, 1 - k) * 1.2; spin = Math.min(k, 1) * 180; }
      if (state === 'scan') {
        x = 150 + 724 * (Math.sin(k * 2.5) + 1) / 2; y = 655;
        shapes = `<rect x="150" y="610" width="724" height="300" rx="28" fill="#1b2a2e" stroke="${MINT}" stroke-width="6"/><path d="M220 690h580M220 760h450M220 830h520" stroke="#6b8087" stroke-width="18"/><path d="M${x} 655V890" stroke="${MINT}" stroke-width="10"/>`;
      }
      if (state === 'add') {
        const m = still ? 1 : Math.min((k % 2) / 1.2, 1);
        x = 784 - 272 * m; y = 242 + 708 * m * m; size = 1 - 0.3 * m;
        shapes = '<rect x="312" y="900" width="400" height="100" rx="24" fill="#1b2a2e"/>';
        if (m === 1) top = `<path d="M360 950l24 24l46-48" fill="none" stroke="${MINT}" stroke-width="16"/>`;
      }
      if (state === 'lock') {
        alpha = 0;
        shapes = `<path d="M784 160l80 30v60q-8 70-80 105q-72-35-80-105v-60z" fill="${MINT}"/><path d="M750 255l25 25l45-48" fill="none" stroke="${DARK}" stroke-width="16"/>`;
      }
      if (state === 'limit') { y = 242 + 90 * Math.min(k, 1); alpha = 0.35; size = 0.8; }
      if (state === 'ask') {
        alpha = 0; ex = 10; ey = -10;
        shapes = text(830, 270 + 15 * Math.sin(k * 3), 220, MINT, '?');
      }
      if (state === 'ok') {
        x = 512; y = 830 + 30 * Math.abs(Math.sin(k * 4)); ey = 14;
        shapes = `<rect x="312" y="910" width="400" height="100" rx="26" fill="${MINT}"/>` + text(512, 978, 52, DARK, 'Add to my plan');
      }
      if (state === 'off') alpha = still || Math.sin(k * 7) > 0.3 ? 1 : 0.2;
      if (state === 'exam') {
        x = 850; y = 200; size = 2.1 + 0.15 * Math.sin(k * 3);
        const d = info.days ?? 3;
        top = text(850, 222, 70, DARK, d);
        shapes = text(512, 970, 60, '#fff', `${info.subject || 'Exam'} in ${d} ${d === 1 ? 'day' : 'days'}`);
      }

      const home = behind ? back : over;
      if (star.parentNode !== home) home.appendChild(star);
      if (!behind && over.previousElementSibling !== prop) svg.appendChild(over);
      star.setAttribute('transform', `translate(${x} ${y}) rotate(${spin}) scale(${size})`);
      star.style.opacity = alpha;
      prop.innerHTML = shapes;
      let badge = over.querySelector('.badge');
      if (!badge) {
        badge = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        badge.setAttribute('class', 'badge');
      }
      badge.innerHTML = top;
      over.appendChild(badge);

      const breath = still ? 1 : 1 + (state === 'limit' ? 0.015 * Math.sin(now / 900) : 0.01 * Math.sin(now / 500));
      tooth.setAttribute('transform', `translate(512 874) scale(${breath}) translate(-512 -874)`);
      const blink = !still && now % 3000 < 130;
      eyes.setAttribute('transform', blink ? 'translate(0 432) scale(1 .1) translate(0 -432)' : `translate(${ex} ${ey})`);
      if (!still) frame = requestAnimationFrame(draw);
    }

    function set(name, data) {
      if (!STATES[name]) return;
      state = name; info = data || {}; start = performance.now();
      const closed = name === 'done' || name === 'add' || name === 'limit';
      eyes.style.display = closed ? 'none' : '';
      arc.style.display = closed ? '' : 'none';
      arc.setAttribute('d', name === 'limit' ? SLEEP : HAPPY);
      mouth.setAttribute('d', name === 'off' ? SAD : ['lock', 'limit', 'ask'].includes(name) ? SMALL : SMILE);
      svg.setAttribute('aria-label', STATES[name]);
      if (still) draw(start);
    }

    set('idle');
    if (!still) frame = requestAnimationFrame(draw);
    return { set, destroy() { cancelAnimationFrame(frame); host.innerHTML = ''; } };
  }

  window.SennyAvatar = { mount, states: STATES };
})();
