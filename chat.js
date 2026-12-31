/* v59.15 — سِنّي الشات: الشاشة اللي الطالب بيكلم فيها سِنّي بكلامه.
   Everything here is built on the app's own things: the same state, the same save(), the same
   day plan (state.plans[date]), the same subjects and exams, the same CSS variables. It adds
   one screen and nothing else: no new storage path in Firestore, no new field on any document
   except a per-account usage counter (chat_usage/{uid}) that the rules file allows.

   The bridge into the app is the one ai.js already holds (window.SennyAI.app()), so app.js is
   not touched by this build.

   What it does:
   - the student writes (or says, or photographs) what they have today;
   - the model answers with JSON only (the prompt and the schema live in ai.js);
   - the answer is validated here before anything is shown;
   - the actions are shown as a list, editable in place, and NOTHING is written to the day
     until the student presses «تمام»;
   - a locked block (lock: 1 on the plan block) is never touched, and the chat says so.

   Limits: 10 units a day (a message is 1, a photo is 2), 3 photos a day, reset at Cairo
   midnight. The counter that decides is on the Worker; this file only shows it.

   v59.17: on a laptop the same screen becomes a panel beside the page (styles.css does the moving,
   this file only lets the floating face close it too). Nothing about the flow changed. */
(function () {
  'use strict';

  var KEY = 'sn.chat.v1';
  var DAILY = 10, COST_TEXT = 1, COST_PHOTO = 2, PHOTO_MAX = 3;
  var TASK_CAP = 140;   // v59.18: how many of his own tasks can travel to the model in one turn
  var AR = '٠١٢٣٤٥٦٧٨٩';

  function app() { return (window.SennyAI && window.SennyAI.app) ? window.SennyAI.app() : null; }
  function esc(s) { var h = app(); return h && h.esc ? h.esc(s) : String(s == null ? '' : s); }
  function toast(m) { var h = app(); if (h && h.toast) h.toast(m); }
  function todayStr() { var h = app(); return h ? h.todayStr() : ''; }
  function state() { var h = app(); return h ? h.state() : null; }
  function save() { var h = app(); if (h && h.save) h.save(); }
  function render() { var h = app(); if (h && h.render) h.render(); }
  function Sched() { var h = app(); return h ? h.Scheduler : null; }
  function isEn() { try { return state().lang === 'en'; } catch (e) { return false; } }

  /* ---------------------------------------------------------------- words */
  var T = {
    ar: {
      title: 'سِنّي', stateIdle: 'معاك', open: 'افتح سِنّي',
      ph: 'اكتب أو قول…', send: 'ابعت', close: 'اقفل',
      day: 'يومي', menu: 'كل الأدوات',
      left: function (n) { return 'فاضل ' + ar(n) + ' · بترجع ١٢ بالليل'; },
      used: function (a, b) { return ar(a) + '/' + ar(b); },
      done: 'خلص النهارده · بترجع ١٢ بالليل',
      photoNote: '٣ صور في اليوم على الأكتر',
      photoFull: 'صور النهارده خلصت (٣). لسه تقدر تكتب عادي.',
      outNote: 'خلصت النهارده — الليمت بيرجع لوحده ١٢ بالليل بتوقيت القاهرة.',
      hello: 'قولي عندك إيه النهارده',
      helloSub: 'اكتب أو قول بالكلام العادي، وأنا أرتّب يومك.<br>كل حاجة بتشوفها قبل ما تتحط.',
      apply: 'تمام', edit: 'عدّل حاجة', cancel: 'رجوع', dayAll: 'شوف يومك كله',
      applied: 'اتعمل', locked: 'مقفول', lockNote: 'مش هلمسها',
      nothing: 'مفيش حاجة اتغيرت.',
      thinking: 'بفكر…', reading: 'بقرا الصورة…', waitingOk: 'مستني «تمام»',
      net: 'مش عارف أوصل للسيرفر. اتأكد من النت وجرّب تاني.',
      signin: 'الشات للطلبة المسجلين. سجّل دخول من الإعدادات وأنا معاك.',
      big: 'الملف أو الصورة كبيرة أوي. جرّب حاجة أصغر — الصور والجداول لحد ٢ ميجا.',
      off: 'سِنّي مقفول دلوقتي. جرّب بعد شوية.',
      noLimit: 'خلص ليمت النهارده.', noLimitSub: 'مش هقدر أرد غير بعد نص الليل. الليمت بيرجع ١٠٠٪ الساعة ١٢ بالليل بتوقيت القاهرة.',
      badReply: 'الرد مجاش بالشكل المطلوب، فمفيش حاجة اتغيرت. جرّب تاني.',
      empty: 'مفيش حاجة واضحة في الكلام. زوّد شوية تفاصيل وجرب تاني.',
      noDay: 'مفيش يوم مفتوح أكتب فيه.',
      editHead: 'عدّلها قبل ما تتحط', what: 'الحاجة', when: 'الوقت', subj: 'المادة',
      addTag: 'جديدة', moveTag: 'تحريك', delTag: 'شيل', examTag: 'امتحان', subjTag: 'مادة',
      taskTag: 'من تاسكاتك', reviewTag: 'مراجعة',
      dropped: function (n) { return n === 1 ? ' وسطر واحد ملقيتهوش في وقت فاضي، فمش حطيته.' : (' و' + ar(n) + ' سطور ملقيتهومش في وقت فاضي، فمش حطيتهم.'); },
      days: function (n) { return ar(n) + ' أيام اتظبطوا في خطتك.'; },
      manyPlan: function (n, d) { return ar(n) + ' حاجات اتظبطت في ' + ar(d) + ' أيام في خطتك.'; },
      planDays: 'الأيام اللي اتظبطت', items: function (n) { return ar(n) + ' حاجات'; },
      lockedRow: 'الحاجة دي مقفولة — افتح القفل من «يومي» لو عايز سِنّي يتصرف فيها.',
      photoPicked: 'الصورة جاهزة — ابعت وسِنّي يقراها.',
      doc: 'جدول', docBtn: 'ارفع جدول (إكسل أو CSV)',
      docBig: 'الملف كبير — ٢ ميجا على الأكتر. لو إكسل، شيل الشيتات الزيادة أو ابعته CSV.',
      docBad: 'مقدرتش أقرا الملف ده. لو إكسل، حوّله xlsx أو CSV وجرّب تاني.',
      docXls: 'الملف ده إكسل قديم (xls). اعمله Save As واختار xlsx أو CSV.',
      docPicked: function (n) { return 'الجدول جاهز: ' + n; },
      docCost: 'الجدول بيتحسب رسالة واحدة، مش صورة.',
      docRemove: 'شيل الملف',
      dup: function (n) { return n === 1 ? ' وسطر واحد سيبته عشان عندك تاسك بنفس الاسم أصلاً.' : (' و' + ar(n) + ' سطور سيبتهم عشان عندك تاسك بنفس الاسم أصلاً.'); },
      photoCost: 'هتتحسب صورة من الـ ٣.',
      micNo: 'الجهاز ده مش بيدعم الكلام. اكتب عادي.',
      one: 'حاجة واحدة اتظبطت في يومك.', many: function (n) { return ar(n) + ' حاجات اتظبطت في يومك.'; },
      skipped: function (n) { return n === 1 ? ' وواحدة كانت موجودة أصلاً فمش حطيتها تاني.' : (' و' + ar(n) + ' كانوا موجودين أصلاً فمش حطيتهم تاني.'); },
      lockedSkip: function (n) { return n === 1 ? ' وحاجة مقفولة سيبتها زي ما هي.' : (' و' + ar(n) + ' مقفولين سيبتهم زي ما هم.'); },
      tools: 'أدوات سِنّي', toolsSub: 'نفس الحاجات اللي كانت في كارت سِنّي، بقت من هنا.',
      dayTitle: 'يومي', dayDesc: function (n) { return n ? ('الحاجات المقفولة (' + ar(n) + ') سِنّي مش بيلمسها. افتح القفل لو عايزه يتصرّف فيها.') : 'مفيش حاجة مقفولة دلوقتي — سِنّي يقدر يعدّل في كل حاجة.'; },
      lockOn: 'اتقفلت — سِنّي مش هيلمسها', lockOff: 'اتفتحت — سِنّي يقدر يعدّل فيها',
      examSoon: function (n) { return 'بعد ' + ar(n) + (n === 1 ? ' يوم' : ' أيام'); },
      free: 'فاضي', exam: 'امتحان', block: 'بلوك'
    },
    en: {
      title: 'Senny', stateIdle: 'here', open: 'Open Senny',
      ph: 'Type or say…', send: 'Send', close: 'Close',
      day: 'My day', menu: 'All tools',
      left: function (n) { return n + ' left · back at midnight'; },
      used: function (a, b) { return a + '/' + b; },
      done: 'Done for today · back at midnight',
      photoNote: '3 photos a day at most',
      photoFull: 'Today\'s photos are used up (3). You can still type.',
      outNote: 'Done for today — the limit resets at midnight, Cairo time.',
      hello: 'Tell me what you have today',
      helloSub: 'Type or say it in your own words, and I will lay out your day.<br>You see everything before it lands.',
      apply: 'Done', edit: 'Change something', cancel: 'Back', dayAll: 'See the whole day',
      applied: 'Applied', locked: 'Locked', lockNote: 'I will not touch it',
      nothing: 'Nothing changed.',
      thinking: 'Thinking…', reading: 'Reading the photo…', waitingOk: 'Waiting for your OK',
      net: 'I cannot reach the server. Check the connection and try again.',
      signin: 'The chat is for signed-in students. Sign in and I am here.',
      big: 'That file or image is too big. Try something smaller - 2 MB is the limit.',
      off: 'Senny is off right now. Try again later.',
      noLimit: 'Today\'s limit is used up.', noLimitSub: 'I cannot answer until midnight. The limit comes back at 00:00 Cairo time.',
      badReply: 'The reply was not in the shape I need, so nothing changed. Try again.',
      empty: 'I could not find anything to arrange in that. Add a detail and try again.',
      noDay: 'There is no day open to write into.',
      editHead: 'Change it before it lands', what: 'Item', when: 'Time', subj: 'Subject',
      addTag: 'New', moveTag: 'Move', delTag: 'Remove', examTag: 'Exam', subjTag: 'Subject',
      taskTag: 'Your task', reviewTag: 'Review',
      dropped: function (n) { return n === 1 ? ' One line had no free slot, so I left it out.' : (' ' + n + ' lines had no free slot, so I left them out.'); },
      days: function (n) { return n + ' days are planned.'; },
      manyPlan: function (n, d) { return n + ' items landed across ' + d + ' days in your plan.'; },
      planDays: 'The days that changed', items: function (n) { return n + ' items'; },
      lockedRow: 'That one is locked — unlock it in My day if you want Senny to work on it.',
      photoPicked: 'The photo is ready — send it and Senny reads it.',
      doc: 'Table', docBtn: 'Attach a table (Excel or CSV)',
      docBig: 'That file is too big - 2 MB at most. For Excel, drop extra sheets or send it as CSV.',
      docBad: 'I could not read that file. If it is Excel, save it as xlsx or CSV and try again.',
      docXls: 'That is the old Excel format (xls). Use Save As and pick xlsx or CSV.',
      docPicked: function (n) { return 'The table is ready: ' + n; },
      docCost: 'A table counts as one message, not a photo.',
      docRemove: 'Remove the file',
      dup: function (n) { return n === 1 ? ' One line was left out because you already have that task.' : (' ' + n + ' lines were left out because you already have those tasks.'); },
      photoCost: 'It counts as one of the 3 photos.',
      micNo: 'This device does not support dictation. Type instead.',
      one: 'One thing landed in your day.', many: function (n) { return n + ' things landed in your day.'; },
      skipped: function (n) { return n === 1 ? ' One was already there, so I did not add it twice.' : (' ' + n + ' were already there, so I did not add them twice.'); },
      lockedSkip: function (n) { return n === 1 ? ' One locked item was left as it is.' : (' ' + n + ' locked items were left as they are.'); },
      tools: 'Senny\'s tools', toolsSub: 'Everything the Senny card had, now from here.',
      dayTitle: 'My day', dayDesc: function (n) { return n ? (n + ' locked item(s) — Senny will not touch them. Unlock to let it work.') : 'Nothing is locked — Senny can change anything.'; },
      lockOn: 'Locked — Senny will not touch it', lockOff: 'Unlocked — Senny may change it',
      examSoon: function (n) { return 'in ' + n + (n === 1 ? ' day' : ' days'); },
      free: 'free', exam: 'Exam', block: 'block'
    }
  };
  function t() { return T[isEn() ? 'en' : 'ar']; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function hhmm(v) { var p = String(v || '').split(':'); return pad(+p[0] || 0) + ':' + pad(+p[1] || 0); }
  function mins(v) { var p = String(v || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function fromMin(m) { m = Math.max(0, Math.min(1439, Math.round(m))); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function niceTime(v) {
    var m = mins(v), h = Math.floor(m / 60), mm = m % 60;
    if (isEn()) { var ap = h < 12 ? 'am' : 'pm', h12 = h % 12 || 12; return h12 + (mm ? ':' + pad(mm) : '') + ' ' + ap; }
    var ap2 = h < 12 ? 'ص' : 'م', h2 = h % 12 || 12;
    return ar(h2) + (mm ? ':' + ar(pad(mm)) : '') + ' ' + ap2;
  }

  /* ---------------------------------------------------------------- clock (Cairo) */
  var TZ = 'Africa/Cairo';
  function dayKey(d) {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d || new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  function dayLabel(offset) {
    try { return new Intl.DateTimeFormat(isEn() ? 'en-GB' : 'ar-EG-u-nu-arab', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(Date.now() + (offset || 0) * 86400000)); }
    catch (e) { return ''; }
  }
  function nowMin() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function msToMidnight() {
    var now = Date.now(), key = dayKey(new Date(now)), t2 = now + 60000, step = 600000;
    while (dayKey(new Date(t2)) === key) t2 += step;
    var lo = t2 - step, hi = t2;
    while (hi - lo > 60000) { var mid = Math.floor((lo + hi) / 2); if (dayKey(new Date(mid)) === key) lo = mid; else hi = mid; }
    return Math.max(1000, hi - now);
  }

  /* ---------------------------------------------------------------- state */
  var S = { open: false, msgs: [], used: 0, photos: 0, busy: false, photo: null, photoName: '', doc: null, ready: false };

  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var today = dayKey();
    if (raw && raw.d === today) {
      S.used = Math.max(0, Number(raw.u) || 0);
      S.photos = Math.max(0, Number(raw.p) || 0);
      S.msgs = (raw.m || []).filter(function (m) { return m && !m.typing; });
    } else {
      S.used = 0; S.photos = 0; S.msgs = [];
    }
    S.msgs.forEach(function (m) { m.typing = false; if (m.block && m.block.editing) m.block.editing = false; });
  }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        d: dayKey(), u: S.used, p: S.photos,
        m: S.msgs.filter(function (m) { return !m.typing; }).map(function (m) {
          var c = { role: m.role, text: m.text || '', sub: m.sub || '', state: m.state || '', block: m.block || null, hadPhoto: !!m.hadPhoto, doc: m.doc || '' };
          if (c.block && c.block.editing) c.block.editing = false;
          return c;
        })
      }));
    } catch (e) { /* storage full or blocked: the chat still works this session */ }
  }

  /* ---------------------------------------------------------------- the day (real state) */
  /* v59.18: the chat can plan further than today, so the day it writes into is asked for by name. */
  function planFor(d) {
    var st = state();
    if (!st) return null;
    if (!st.plans || typeof st.plans !== 'object') st.plans = {};
    if (!Array.isArray(st.plans[d])) st.plans[d] = [];
    return st.plans[d];
  }
  function dayPlan() { return planFor(todayStr()); }
  function blockTitle(b) {
    if (!b) return '';
    if (b.type === 'break') return isEn() ? 'Break' : 'بريك';
    var st = state();
    var sj = null, task = null;
    (st.subjects || []).forEach(function (s) { if (s && s.id === b.subjectId) { sj = s; (s.tasks || []).forEach(function (k) { if (k && k.id === b.taskId) task = k; }); } });
    if (task && task.title) return task.title;
    return (sj && sj.name) || (b.title || t().block);
  }
  function blockSub(b) {
    var st = state(), name = '';
    if (b && b.subjectId) (st.subjects || []).forEach(function (s) { if (s && s.id === b.subjectId) name = s.name || ''; });
    return name;
  }
  function dayRows(ids, mini) {
    var list = (dayPlan() || []).slice().sort(function (a, b) { return mins(a.start) - mins(b.start); });
    if (!list.length) return '<div class="snc-empty">' + esc(isEn() ? 'Nothing in the day yet.' : 'اليوم لسه فاضي.') + '</div>';
    return list.map(function (b) {
      var cls = 'snc-drow' + (b.lock ? ' locked' : '') + ((ids || []).indexOf(b) >= 0 ? ' changed' : '');
      var sub = blockSub(b);
      return '<div class="' + cls + '"><span class="snc-tm">' + esc(niceTime(b.start)) + '</span>' +
        '<span class="snc-ttl">' + esc(blockTitle(b)) + (sub && sub !== blockTitle(b) ? '<span>' + esc(sub) + '</span>' : '') + '</span>' +
        (b.lock && mini ? '<svg class="snc-lockic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>' : '') +
        (mini ? '' : '<button class="snc-lkbtn' + (b.lock ? ' on' : '') + '" data-lock="' + esc(b.id) + '" title="' + esc(b.lock ? 'افتح القفل' : 'اقفلها') + '">' +
        (b.lock
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 7-2.6"/></svg>') +
        '</button>') + '</div>';
    }).join('');
  }
  function examSoon() {
    var st = state(), best = null;
    (st.subjects || []).forEach(function (s) {
      var ex = s && s.exam;
      if (!ex || !ex.date) return;
      var days = Math.round((new Date(ex.date + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
      if (days < 0 || days > 7) return;
      if (!best || days < best.days) best = { days: days, name: s.name || '' };
    });
    return best;
  }

  /* ---------------------------------------------------------------- the avatar */
  var av = null, avTimer = null;
  var HELD = { ok: 1, limit: 1, ask: 1, lock: 1 };
  function avatarSet(st) {
    if (!av) return;
    clearTimeout(avTimer);
    var ex = examSoon();
    try { av.set(st, st === 'exam' && ex ? { days: ex.days, subject: ex.name } : undefined); } catch (e) { /* the avatar is decoration */ }
    var el = q('#sncState');
    if (el) el.textContent = st === 'exam' && ex ? ((isEn() ? 'Exam ' : 'امتحان ') + t().examSoon(ex.days)) : (labelOf(st));
    if (!HELD[st]) avTimer = setTimeout(restAvatar, st === 'think' ? 5200 : 2600);
  }
  function labelOf(st) {
    var L = {
      idle: isEn() ? 'here' : 'معاك', listen: isEn() ? 'listening…' : 'بيسمعك…',
      think: isEn() ? 'thinking…' : 'بيفكر…', done: isEn() ? 'done' : 'خلصنا',
      scan: isEn() ? 'reading the photo…' : 'بيقرا الصورة…', add: isEn() ? 'added to your plan' : 'اتحط في خطتك',
      lock: isEn() ? 'that one is locked' : 'الحاجة دي مقفولة', limit: isEn() ? 'resting until midnight' : 'مستني لحد نص الليل',
      ask: isEn() ? 'has a question' : 'عنده سؤال', ok: t().waitingOk, off: isEn() ? 'no internet' : 'مفيش نت',
      exam: isEn() ? 'exam soon' : 'امتحان قريب'
    };
    return L[st] || '';
  }
  function restAvatar() { avatarSet(examSoon() ? 'exam' : 'idle'); }

  /* ---------------------------------------------------------------- shell */
  var root = null;
  function q(sel, r) { return (r || root || document).querySelector(sel); }
  function qa(sel, r) { return Array.prototype.slice.call((r || root || document).querySelectorAll(sel)); }

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.id = 'snChat';
    root.className = 'snc';
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML =
      '<div class="snc-wrap" role="dialog" aria-modal="true" aria-label="' + esc(t().title) + '">' +
        '<header class="snc-head">' +
          '<div class="snc-hrow">' +
            '<div class="snc-av" id="sncAv"></div>' +
            '<div class="snc-hname"><b>' + esc(t().title) + '</b><span class="snc-hstate" id="sncState">' + esc(t().stateIdle) + '</span></div>' +
            '<div class="snc-hbtns">' +
              '<button class="snc-ibtn" data-snc="day" aria-label="' + esc(t().day) + '">' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>' + esc(t().day) + '</button>' +
              '<button class="snc-ibtn" data-snc="tools" aria-label="' + esc(t().menu) + '">⋮</button>' +
              '<button class="snc-ibtn snc-x" data-snc="close" aria-label="' + esc(t().close) + '">✕</button>' +
            '</div>' +
          '</div>' +
          '<div class="snc-hline">' +
            '<div class="snc-pill" id="sncPill"><span class="snc-pnum" id="sncNum">٠/١٠</span><i class="snc-pbar"><b id="sncFill"></b></i></div>' +
            '<span class="snc-note" id="sncNote"></span>' +
          '</div>' +
        '</header>' +
        '<div class="snc-examstrip" id="sncExam"></div>' +
        '<main class="snc-thread" id="sncThread" aria-live="polite"></main>' +
        '<div class="snc-preview" id="sncPrev" style="display:none"></div>' +
        '<div class="snc-chips" id="sncChips"></div>' +
        '<div class="snc-composer">' +
          '<div class="snc-cwrap">' +
            '<button class="snc-icob" id="sncPhoto" title="' + esc(isEn() ? 'Photo' : 'صورة') + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.2"/></svg>' +
              '<span class="snc-pcount" id="sncPcount">٠/٣</span></button>' +
            '<button class="snc-icob" id="sncDocBtn" title="' + esc(t().docBtn) + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5 12.5 20a5 5 0 0 1-7-7l8-8a3.4 3.4 0 0 1 4.8 4.8l-8 8a1.8 1.8 0 0 1-2.5-2.5l7.2-7.2"/></svg></button>' +
            '<textarea id="sncTa" rows="1" placeholder="' + esc(t().ph) + '"></textarea>' +
            '<button class="snc-icob" id="sncMic" title="' + esc(isEn() ? 'Dictate' : 'اتكلم') + '">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' +
            '<button id="sncSend" title="' + esc(t().send) + '">' +
              '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12 2-12 2z"/></svg></button>' +
          '</div>' +
          '<div class="snc-cnote" id="sncCnote"></div>' +
        '</div>' +
      '</div>' +
      '<div class="snc-sheetwrap" id="sncSheet">' +
        '<div class="snc-scrim" data-snc="closeSheet"></div>' +
        '<div class="snc-sheet" role="dialog" aria-label="' + esc(t().dayTitle) + '">' +
          '<div class="snc-grab"></div>' +
          '<div class="snc-shead"><h3>' + esc(t().dayTitle) + ' — ' + esc(dayLabel(0)) + '</h3><button class="snc-sx" data-snc="closeSheet">✕</button></div>' +
          '<p class="snc-sdesc" id="sncDayDesc"></p>' +
          '<div id="sncDayList"></div>' +
        '</div>' +
      '</div>' +
      '<div class="snc-sheetwrap" id="sncTools">' +
        '<div class="snc-scrim" data-snc="closeSheet"></div>' +
        '<div class="snc-sheet" role="dialog" aria-label="' + esc(t().tools) + '">' +
          '<div class="snc-grab"></div>' +
          '<div class="snc-shead"><h3>' + esc(t().tools) + '</h3><button class="snc-sx" data-snc="closeSheet">✕</button></div>' +
          '<p class="snc-sdesc">' + esc(t().toolsSub) + '</p>' +
          '<div id="sncToolList"></div>' +
        '</div>' +
      '</div>' +
      '<input type="file" id="sncFile" accept="image/*" capture="environment" style="display:none">' +
      '<input type="file" id="sncDocFile" accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none">';
    document.body.appendChild(root);
    av = window.SennyAvatar ? window.SennyAvatar.mount(q('#sncAv')) : null;
    paintTools();
    bind();
  }

  function paintTools() {
    var box = q('#sncToolList');
    if (!box) return;
    var items = [
      { v: 'plan', t2: isEn() ? 'Plan my day' : 'بلان النهارده', s: isEn() ? 'From your own data' : 'من بياناتك انت' },
      { v: 'tt', t2: isEn() ? 'Timetable from a photo' : 'جدول الكلية من صورة', s: isEn() ? 'Read on your phone' : 'بتتقرا على جهازك' },
      { v: 'ex', t2: isEn() ? 'Exams from a photo' : 'جدول الامتحانات من صورة', s: isEn() ? 'Each exam on its date' : 'كل امتحان على تاريخه' },
      { v: 'sub', t2: isEn() ? 'Your subjects' : 'موادك ومحاضراتك', s: isEn() ? 'Type or dictate them' : 'اكتبهم أو قولهم' },
      { v: 'week', t2: isEn() ? 'Your week in words' : 'أسبوعك بالكلام', s: isEn() ? 'Tell me your week' : 'احكي أسبوعك' }
    ];
    box.innerHTML = items.map(function (it) {
      return '<div class="snc-srow" data-tool="' + it.v + '"><span class="snc-grow"><b>' + esc(it.t2) + '</b><span class="snc-hint">' + esc(it.s) + '</span></span><span class="snc-go">›</span></div>';
    }).join('');
  }

  /* ---------------------------------------------------------------- meter */
  function paintMeter() {
    if (!root) return;
    var used = Math.min(DAILY, S.used), left = DAILY - used, pct = Math.round(used / DAILY * 100);
    q('#sncNum').textContent = t().used(used, DAILY);
    q('#sncFill').style.width = pct + '%';
    q('#sncPill').classList.toggle('low', left <= 2);
    q('#sncNote').textContent = left ? t().left(left) : t().done;
    q('#sncPcount').textContent = ar(S.photos) + '/' + ar(PHOTO_MAX);
    q('#sncPcount').classList.toggle('full', S.photos >= PHOTO_MAX);
    q('#sncPhoto').disabled = S.photos >= PHOTO_MAX || S.busy;
    q('#sncSend').disabled = S.busy;
    q('#sncCnote').textContent = left <= 0 ? t().outNote : (S.photos >= PHOTO_MAX ? t().photoFull : t().photoNote);
    var ex = examSoon(), strip = q('#sncExam');
    if (!ex) { strip.classList.remove('on'); strip.innerHTML = ''; }
    else {
      strip.classList.add('on');
      strip.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/></svg>' +
        esc(t().exam) + ' <b>' + esc(ex.name) + '</b> ' + esc(t().examSoon(ex.days));
    }
  }

  /* ---------------------------------------------------------------- history */
  /* v59.22: the model only ever saw the message in front of it, so «طب وده» or «خليها بكرة»
     landed on nothing. The last ten turns now travel with every request, both sides, each one
     trimmed, so the answer is tied to what was just said and the payload stays small. */
  var HIST_N = 10, HIST_CHARS = 200;
  function historyFor() {
    var out = [];
    S.msgs.forEach(function (m) {
      if (!m || m.typing) return;
      var txt = String(m.text || '').replace(/\s+/g, ' ').trim();
      if (!txt) return;
      if (txt.length > HIST_CHARS) txt = txt.slice(0, HIST_CHARS) + '…';
      out.push({ r: m.role === 'u' ? 'u' : 'a', t: txt });
    });
    return out.slice(-HIST_N);
  }

  /* ---------------------------------------------------------------- messages */
  function pushMsg(m) {
    S.msgs.push(m);
    paintThread(true);
    return m;
  }
  function paras(txt) {
    return String(txt || '').split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  /* v59.18: an action that points at a task he already has reads with that task's own title and
     subject, taken from his state and never from the model's words. */
  function taskRow(id) {
    var st = state(), hit = null;
    (st.subjects || []).forEach(function (s) { (s.tasks || []).forEach(function (k) { if (!hit && k && String(k.id) === String(id)) hit = { t: k, s: s }; }); });
    return hit;
  }
  function shortDay(ds) {
    try {
      var dt = new Date(String(ds) + 'T12:00:00');
      return new Intl.DateTimeFormat(isEn() ? 'en-GB' : 'ar-EG-u-nu-arab', { weekday: 'long', day: 'numeric', month: 'numeric' }).format(dt);
    } catch (e) { return String(ds || ''); }
  }
  function actRow(a, i) {
    if (a.op === 'lockrefused') return '<div class="snc-act lockrow"><span class="snc-tagk lock">' + esc(t().locked) + '</span><div class="snc-atitle"><b>' + esc(a.title) + '</b><span>' + esc(t().lockNote) + '</span></div></div>';
    var tag, cls = '', title = a.title || a.name || '', sub = a.subTitle || '';
    if (a.op === 'task') {
      var hit = taskRow(a.taskId);
      title = hit ? String(hit.t.title || '') : title;
      sub = (hit ? String(hit.s.name || '') : (a.subjectName || '')) + (a.mode === 'review' ? ' · ' + t().reviewTag : '');
      tag = t().taskTag;
    } else {
      tag = { add: t().addTag, move: t().moveTag, del: t().delTag, exam: t().examTag, subject: t().subjTag, lock: t().locked }[a.op] || t().addTag;
      cls = { move: 'move', del: 'del', exam: 'exam', lock: 'lock', subject: 'subj' }[a.op] || '';
    }
    var day = a.date && a.date !== todayStr() ? esc(shortDay(a.date)) + ' · ' : '';
    return '<div class="snc-act"><span class="snc-tagk ' + cls + '">' + esc(tag) + '</span>' +
      '<div class="snc-atitle"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' +
      (a.start ? '<span class="snc-when">' + day + esc(niceTime(a.start)) + '</span>' : (a.date ? '<span class="snc-when">' + esc(shortDay(a.date)) + '</span>' : '')) +
      (a.why ? '<div class="snc-actwhy">' + esc(a.why) + '</div>' : '') +
      '</div>';
  }
  function timeOptions(sel) {
    var out = '', h, m, v;
    for (h = 5; h <= 23; h++) for (m = 0; m < 60; m += 15) { v = pad(h) + ':' + pad(m); out += '<option value="' + v + '"' + (v === hhmm(sel) ? ' selected' : '') + '>' + esc(niceTime(v)) + '</option>'; }
    if (sel && !/:(00|15|30|45)$/.test(hhmm(sel))) out = '<option value="' + hhmm(sel) + '" selected>' + esc(niceTime(sel)) + '</option>' + out;
    return out;
  }
  function subjectOptions(sel) {
    var st = state();
    return (st.subjects || []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(s.name || '') + '</option>'; }).join('');
  }
  function editRow(a, i) {
    if (a.op === 'lockrefused' || a.op === 'del') return actRow(a, i);
    if (a.op === 'task') {
      var hit = taskRow(a.taskId);
      return '<div class="snc-editrow"><div class="snc-ehead"><span class="snc-tagk">' + esc(t().taskTag) + '</span>' + esc(t().editHead) + '</div>' +
        '<div class="snc-efields">' +
          '<div class="snc-ef"><label>' + esc(t().when) + '</label><select data-f="start" data-i="' + i + '">' + timeOptions(a.start) + '</select></div>' +
          '<div class="snc-ef full"><label>' + esc(t().what) + '</label><input type="text" value="' + esc(hit ? hit.t.title : (a.title || '')) + '" readonly></div>' +
        '</div></div>';
    }
    if (a.op === 'exam') {
      return '<div class="snc-editrow"><div class="snc-ehead"><span class="snc-tagk exam">' + esc(t().examTag) + '</span>' + esc(t().editHead) + '</div>' +
        '<div class="snc-efields"><div class="snc-ef full"><label>' + esc(t().what) + '</label><input type="text" data-f="title" data-i="' + i + '" value="' + esc(a.title || '') + '"></div>' +
        '<div class="snc-ef full"><label>' + esc(isEn() ? 'Date' : 'التاريخ') + '</label><input type="date" data-f="date" data-i="' + i + '" value="' + esc(a.date || '') + '"></div></div></div>';
    }
    if (a.op === 'subject') {
      return '<div class="snc-editrow"><div class="snc-ehead"><span class="snc-tagk subj">' + esc(t().subjTag) + '</span>' + esc(t().editHead) + '</div>' +
        '<div class="snc-efields"><div class="snc-ef full"><label>' + esc(t().subj) + '</label><input type="text" data-f="name" data-i="' + i + '" value="' + esc(a.name || '') + '"></div></div></div>';
    }
    var head = a.op === 'move' ? t().moveTag : (a.op === 'lock' ? t().locked : t().addTag);
    var hcls = a.op === 'move' ? 'move' : (a.op === 'lock' ? 'lock' : '');
    return '<div class="snc-editrow"><div class="snc-ehead"><span class="snc-tagk ' + hcls + '">' + esc(head) + '</span>' + esc(t().editHead) + '</div>' +
      '<div class="snc-efields">' +
        '<div class="snc-ef"><label>' + esc(t().when) + '</label><select data-f="start" data-i="' + i + '">' + timeOptions(a.start) + '</select></div>' +
        '<div class="snc-ef"><label>' + esc(t().subj) + '</label><select data-f="subjectId" data-i="' + i + '">' + subjectOptions(a.subjectId) + '</select></div>' +
        '<div class="snc-ef full"><label>' + esc(t().what) + '</label><input type="text" data-f="title" data-i="' + i + '" value="' + esc(a.title || '') + '"></div>' +
      '</div></div>';
  }
  function blockHTML(m) {
    var bl = m.block;
    if (!bl) return '';
    if (bl.type === 'ask') {
      return '<div class="snc-choices">' + (bl.options || []).map(function (o, i) {
        return '<button class="snc-ch" data-choice="' + i + '">' + esc(o.label) + '</button>';
      }).join('') + '</div>';
    }
    if (bl.type === 'applied') {
      var dd = bl.days || [];
      var multi = dd.length > 1;
      var body = multi
        ? '<div class="snc-miniday"><div class="snc-mdhead"><span class="snc-grow">' + esc(t().planDays) + '</span></div>' +
          dd.map(function (x) {
            return '<div class="snc-drow"><span class="snc-tm">' + esc(shortDay(x.d)) + '</span><span class="snc-ttl">' + esc(t().items(x.n)) + '</span></div>';
          }).join('') + '</div>'
        : '<div class="snc-miniday"><div class="snc-mdhead"><span class="snc-grow">' + esc(t().dayTitle) + ' — ' + esc(dayLabel(0)) + '</span></div>' + dayRows(bl.ids || [], true) + '</div>';
      return '<div class="snc-donepill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5.5 5.5L20 7"/></svg> ' + esc(t().applied) + '</div>' +
        body +
        '<div class="snc-btnrow"><button class="snc-btn ghost sm" data-act="day">' + esc(t().dayAll) + '</button></div>';
    }
    var rows = (bl.actions || []).map(function (a, i) { return bl.editing ? editRow(a, i) : actRow(a, i); }).join('');
    var btns = bl.editing
      ? '<button class="snc-btn" data-act="apply">' + esc(t().apply) + '</button><button class="snc-btn ghost" data-act="cancel">' + esc(t().cancel) + '</button>'
      : '<button class="snc-btn" data-act="apply">' + esc(t().apply) + '</button><button class="snc-btn ghost" data-act="edit">' + esc(t().edit) + '</button>';
    return '<div class="snc-acts">' + rows + '</div><div class="snc-btnrow">' + btns + '</div>';
  }
  function msgHTML(m, idx) {
    var who = m.role === 'u' ? ' me' : '';
    var inner = '';
    if (m.typing) inner = '<div class="snc-dots"><i></i><i></i><i></i></div>';
    else if (m.role === 'u') {
      inner = (m.hadPhoto ? '<span class="snc-pflag">📷 ' + esc(isEn() ? 'Photo' : 'صورة') + '</span>' : '') +
        (m.doc ? '<span class="snc-pflag">📄 ' + esc(m.doc) + '</span>' : '') + paras(m.text);
    } else {
      inner = (m.working && m.state ? '<div class="snc-mav" data-st="' + esc(m.state) + '"></div>' : '') + paras(m.text) +
        (m.sub ? '<div class="snc-sub">' + esc(m.sub) + '</div>' : '') + blockHTML(m);
    }
    return '<div class="snc-msg' + who + '" data-mi="' + (idx || 0) + '"><div class="snc-bub">' + inner + '</div></div>';
  }
  function paintThread(scroll) {
    var th = q('#sncThread');
    if (!th) return;
    if (!S.msgs.length) { th.innerHTML = welcomeHTML(); wireWelcome(); }
    else {
      th.innerHTML = S.msgs.map(function (m, i) { return msgHTML(m, i); }).join('');
      wireThread();
    }
    if (scroll) th.scrollTop = th.scrollHeight + 400;
  }
  function welcomeHTML() {
    var tools = [
      { t2: isEn() ? 'I have a lecture and a section today' : 'عندي محاضرة وسكشن النهارده', s: isEn() ? 'I lay them into your day' : 'أرتّبهم في يومك بالساعات', send: isEn() ? 'I have a pathology lecture at 9:30 and a materials section at 12' : 'عندي محاضرة باثولوجي ٩ ونص وسكشن مواد ١٢' },
      { t2: isEn() ? 'Move something to tonight' : 'أجّل حاجة لبليل', s: isEn() ? 'I move it and keep the rest' : 'أحرّكها وأسيب الباقي', send: isEn() ? 'Move my anatomy study to 8 pm' : 'أجّل مذاكرة الأناتومي لبليل ٨' },
      { t2: isEn() ? 'What does my day look like?' : 'يومي شكله عامل إيه؟', s: isEn() ? 'I read it and tell you' : 'أقراه وأقولك', send: isEn() ? 'What does my day look like?' : 'يومي شكله عامل ايه؟' }
    ];
    return '<div class="snc-welcome"><div class="snc-wav" id="sncWav"></div>' +
      '<h2>' + esc(t().hello) + '</h2><p>' + t().helloSub + '</p>' +
      '<div class="snc-wcards">' + tools.map(function (w, i) {
        return '<div class="snc-wcard" data-send="' + i + '"><span class="snc-wic">' + ['🗓️', '⏰', '👀'][i] + '</span><span><b>' + esc(w.t2) + '</b><span>' + esc(w.s) + '</span></span></div>';
      }).join('') + '</div></div>';
  }
  function wireWelcome() {
    var w = q('#sncWav');
    if (w && window.SennyAvatar) { try { w.innerHTML = ''; var a2 = window.SennyAvatar.mount(w); a2.set('idle'); } catch (e) { /* decoration */ } }
    var sends = [isEn() ? 'I have a pathology lecture at 9:30 and a materials section at 12' : 'عندي محاضرة باثولوجي ٩ ونص وسكشن مواد ١٢',
      isEn() ? 'Move my anatomy study to 8 pm' : 'أجّل مذاكرة الأناتومي لبليل ٨',
      isEn() ? 'What does my day look like?' : 'يومي شكله عامل ايه؟'];
    qa('[data-send]').forEach(function (el) {
      el.addEventListener('click', function () { send(sends[+el.getAttribute('data-send')] || '', null); });
    });
  }
  function wireThread() {
    qa('[data-act]').forEach(function (el) {
      el.addEventListener('click', function () {
        var act = el.getAttribute('data-act');
        var m = msgOf(el);
        if (!m) return;
        if (act === 'edit') { m.block.editing = true; paintThread(); }
        else if (act === 'cancel') { m.block.editing = false; paintThread(); }
        else if (act === 'apply') applyActions(m);
        else if (act === 'day') openSheet('sncSheet');
      });
    });
    qa('[data-choice]').forEach(function (el) {
      el.addEventListener('click', function () {
        var m = msgOf(el), i = +el.getAttribute('data-choice');
        var o = m && m.block && m.block.options ? m.block.options[i] : null;
        if (!o) return;
        m.block = null; paintThread();
        send(o.text || o.label || '', null);
      });
    });
    qa('[data-f]').forEach(function (el) {
      var h = function () {
        var m = msgOf(el); if (!m || !m.block) return;
        var a = (m.block.actions || [])[+el.getAttribute('data-i')];
        if (!a) return;
        var f = el.getAttribute('data-f');
        if (f === 'start') { a.start = el.value; a.end = fromMin(mins(el.value) + (a.dur || 60)); }
        else if (f === 'title') a.title = el.value;
        else if (f === 'date') a.date = el.value;
        else if (f === 'name') a.name = el.value;
        else if (f === 'subjectId') {
          a.subjectId = el.value;
          var st = state();
          (st.subjects || []).forEach(function (s) { if (s.id === el.value) a.subTitle = s.name || ''; });
        }
      };
      el.addEventListener('input', h);
      el.addEventListener('change', h);
    });
    qa('[data-lock]').forEach(function (el) {
      el.addEventListener('click', function () { toggleLock(el.getAttribute('data-lock')); });
    });
  }
  function msgOf(el) {
    var node = el.closest ? el.closest('.snc-msg') : null;
    if (!node) return null;
    var i = parseInt(node.getAttribute('data-mi'), 10);
    return isNaN(i) ? null : (S.msgs[i] || null);
  }

  /* ---------------------------------------------------------------- snapshot for the model */
  /* v59.18: his own tasks go with the day. Until this build the snapshot carried six open titles
     per subject and chatSystem() never showed them, so the model had nothing to plan from and made
     up a task called «مراجعة» at a time it invented. Every task now travels with its id, what is
     left of it, its lecture week, whether it sits inside the exam weeks, and whether it is already
     in the plan. The prompt lists them, and an action can only point at one of these ids: a title
     the model writes is never turned into a second copy of a task he already has. */
  function snapshot() {
    var st = state(), d = todayStr(), h = app() || {};
    var out = { d: d, now: fromMin(nowMin()), day: [], subjects: [], tasks: [], exams: [], free: [] };
    var list = (dayPlan() || []).slice().sort(function (a, b) { return mins(a.start) - mins(b.start); });
    var fresh = false;
    out.day = list.map(function (b) {
      if (!b.id) fresh = true;
      return { id: blockId(b), start: hhmm(b.start), end: hhmm(b.end), kind: b.type || 'study', title: blockTitle(b), subject: blockSub(b), taskId: b.taskId ? String(b.taskId) : '', rev: b.rev ? 1 : 0, lock: b.lock ? 1 : 0 };
    });
    if (fresh) { try { save(); } catch (e) { /* the id is still there for this turn */ } }
    /* v59.16: the real exams, not an empty array. The subject's own exam plus any exam/quiz task
       that carries a date, soonest first, and how many days are left. */
    var exams = [];
    (st.subjects || []).forEach(function (s) {
      if (!s) return;
      var e = s.exam;
      if (e && e.date) exams.push({ subject: s.name || '', date: e.date, time: e.time || '', nature: e.nature || '', kind: e.kind || 'exam' });
      (s.tasks || []).forEach(function (k) {
        if (k && (k.kind === 'exam' || k.kind === 'quiz') && k.date) exams.push({ subject: s.name || '', date: k.date, time: k.time || '', nature: k.nature || '', kind: k.kind });
      });
    });
    var seen = {}, today0 = Date.parse(d + 'T00:00:00');
    out.exams = exams.filter(function (x) {
      var t = Date.parse(x.date + 'T00:00:00');
      if (isNaN(t) || t < today0) return false;
      var k = x.subject + '|' + x.date + '|' + x.kind;
      if (seen[k]) return false;
      seen[k] = 1; x.days = Math.round((t - today0) / 86400000);
      return true;
    }).sort(function (x, y) { return Date.parse(x.date) - Date.parse(y.date); }).slice(0, 8);
    /* v59.18: the real tasks, subject by subject, with what the model needs to choose well:
       what is left of each one, its week, whether it is inside the exam weeks, and whether it is
       already placed today (so it moves instead of landing twice). */
    var placed = {};
    list.forEach(function (b) { if (b && b.taskId) placed[String(b.taskId)] = 1; });
    out.subjects = (st.subjects || []).slice(0, 24).map(function (s) {
      if (!s) return null;
      var exs = [];
      try { exs = h.subjectExams ? h.subjectExams(s) : []; } catch (e) { exs = []; }
      var soon = null;
      exs.forEach(function (e) { if (!soon && e && e.date && String(e.date) >= d) soon = e; });
      var lo = soon ? Math.min(Number(soon.w1) || 0, Number(soon.w2) || 0) : 0;
      var hi = soon ? Math.max(Number(soon.w1) || 0, Number(soon.w2) || 0) : 0;
      var rows = [], openN = 0, doneN = 0;
      (s.tasks || []).forEach(function (k) {
        if (!k) return;
        if (k.done) doneN++; else openN++;
        if (!k.id || out.tasks.length >= TASK_CAP) return;
        var rem = 0;
        try { rem = Math.max(0, Math.round(h.Scheduler.taskRemainingMin(k))); } catch (e) { rem = 45; }
        var row = { id: String(k.id), subjectId: s.id, subject: s.name || '', title: String(k.title || '').slice(0, 90), done: k.done ? 1 : 0, kind: String(k.kind || 'study'), rem: rem };
        if (Number(k.week)) row.week = Number(k.week);
        if (lo && Number(k.week) && Number(k.week) >= lo && Number(k.week) <= hi) row.inExam = 1;
        if (Number(k.revN)) row.rev = Number(k.revN);
        if (k.revLast) row.revLast = String(k.revLast);
        if (k.due) row.due = String(k.due);
        if (placed[String(k.id)]) row.on = 1;
        rows.push(row);
        out.tasks.push(row);
      });
      return { id: s.id, name: s.name || '', fav: Number(s.fav) || 0, exam: soon ? String(soon.date) : '', w1: lo, w2: hi, covered: soon ? (Number(soon.covered) || 0) : 0, open: openN, done: doneN, tasks: rows };
    }).filter(function (x) { return !!x; });
    // the hours that are really free today, from now to 23:00, at least 45 minutes
    var busy = [];
    try {
      (h.blocksForDate ? h.blocksForDate(d) : []).forEach(function (b) { busy.push([Math.max(0, b.s), Math.min(1440, b.e)]); });
    } catch (e) { /* no blocks: the day's own plan is still used below */ }
    list.forEach(function (b) { var s = mins(b.start), e = mins(b.end); if (e > s) busy.push([s, e]); });
    busy.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [];
    busy.forEach(function (g) { var last = merged[merged.length - 1]; if (last && g[0] <= last[1]) last[1] = Math.max(last[1], g[1]); else merged.push([g[0], g[1]]); });
    var from = Math.max(nowMin(), 5 * 60), to = 23 * 60, cur = from;
    merged.forEach(function (g) { if (g[0] - cur >= 45) out.free.push({ from: fromMin(cur), to: fromMin(g[0]) }); cur = Math.max(cur, g[1]); });
    if (to - cur >= 45) out.free.push({ from: fromMin(cur), to: fromMin(to) });
    out.free = out.free.slice(0, 6);
    /* v59.21: the rest of what shapes a day. Sleep, the three meals, the workout days and the
       study cap were only ever used to build the day inside the app, so the chat planned as if
       every hour were free. They travel now, plus the timetable section and the next two weeks
       of what is already placed, so a plan is built on his real week and never on a guess. */
    var r = st.routine || {};
    var sleep = st.sleep || {}, cap = st.studyCap || {}, wk = st.workout || {};
    var meals = [];
    [['bft', 'فطار'], ['lunch', 'غدا'], ['din', 'عشا']].forEach(function (m) {
      var v = st[m[0]];
      if (v) meals.push({ meal: m[1], at: String(v).slice(0, 5) });
    });
    out.routine = {
      sleep: sleep[String(new Date(d + 'T00:00:00').getDay())] ? String(sleep[String(new Date(d + 'T00:00:00').getDay())]).slice(0, 5) : (sleep['0'] ? String(sleep['0']).slice(0, 5) : ''),
      sleepAll: (function () { var o = {}; Object.keys(sleep).forEach(function (k) { o[k] = String(sleep[k]).slice(0, 5); }); return o; })(),
      meals: meals,
      workout: { at: wk.at ? String(wk.at).slice(0, 5) : '', days: (wk.days || []).map(Number) },
      studyCap: (function () { var o = {}; Object.keys(cap).forEach(function (k) { if (Number(cap[k])) o[k] = Number(cap[k]); }); return o; })(),
      section: String(st.ttSection || '')
    };
    /* what is already on his calendar for the next two weeks, so the model plans around it
       instead of on top of it. Routine blocks (sleep, meals, the workout) are left out here
       because they are in routine above and repeating them 14 times would bury the real ones. */
    var plan = [];
    for (var i = 1; i <= 14; i++) {
      var dt = new Date(Date.parse(d + 'T00:00:00') + i * 86400000);
      var ds = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
      var bs = [];
      try { bs = h.blocksForDate ? (h.blocksForDate(ds) || []) : []; } catch (e) { bs = []; }
      bs.forEach(function (b) {
        if (!b || b.s == null || b.e == null) return;
        if (b.kind === 'sleep' || b.kind === 'meal' || b.kind === 'gym') return;
        if (!b.label && !b.title) return;
        plan.push({ date: ds, start: fromMin(b.s), end: fromMin(b.e), kind: b.kind || 'busy', title: String(b.label || b.title || '').slice(0, 60) });
      });
      if (plan.length > 60) break;
    }
    out.plan = plan.slice(0, 60);
    return out;
  }

  /* ---------------------------------------------------------------- photo */
  function shrink(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = 1000, w = img.width, h = img.height;
        if (w > max || h > max) { var k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var url = '';
        try { url = c.toDataURL('image/jpeg', 0.72); } catch (e) { url = String(fr.result || ''); }
        cb(url);
      };
      img.onerror = function () { cb(String(fr.result || '')); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { cb(''); };
    fr.readAsDataURL(file);
  }
  /* ---------------------------------------------------------------- a table file (v59.18)
     His timetable or lecture sheet often comes as an Excel or CSV file. The chat reads it on the
     phone and sends the rows as text with the turn - the same trip the words make, nothing else is
     uploaded and no new file is added to the app. CSV is read as it is; XLSX is unzipped in the
     browser with the built-in DecompressionStream, so there is no library to load and nothing to
     keep in sync. A file over 2 MB is refused before it is read, and a big sheet is trimmed to the
     first rows and says so, so the model is never handed half a table without knowing. */
  var DOC_MAX = 2 * 1024 * 1024, DOC_CHARS = 7000, DOC_ROWS = 300, DOC_COLS = 25;

  function trimTable(rows) {
    var out = [], note = '';
    var n = Math.min(rows.length, DOC_ROWS);
    for (var i = 0; i < n; i++) {
      var r = (rows[i] || []).slice(0, DOC_COLS).map(function (c) { return String(c == null ? '' : c).replace(/\s+/g, ' ').trim(); });
      while (r.length && !r[r.length - 1]) r.pop();
      if (r.length) out.push(r);
    }
    if (rows.length > n) note = isEn() ? ' (' + rows.length + ' rows in the file, the first ' + n + ' are used)' : (' (الملف فيه ' + ar(rows.length) + ' سطر، واتاخد أول ' + ar(n) + ')');
    var text = out.map(function (r) { return r.join(' | '); }).join('\n');
    if (text.length > DOC_CHARS) { text = text.slice(0, DOC_CHARS); note += isEn() ? ' (trimmed to fit)' : ' (اتقصّر عشان يوصل)'; }
    return { text: text, note: note, rows: out.length };
  }

  function parseCSV(src) {
    var text = String(src || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    var head = text.slice(0, 4000), best = ',', bestN = -1;
    [',', ';', '\t', '|'].forEach(function (c) { var n = head.split(c).length; if (n > bestN) { bestN = n; best = c; } });
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === best) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function unxml(s) {
    return String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); }).replace(/&amp;/g, '&');
  }
  function colIdx(ref) {
    var m = /^([A-Z]+)/.exec(String(ref || '').toUpperCase());
    if (!m) return -1;
    var n = 0;
    for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64);
    return n - 1;
  }
  function zipEntries(buf) {
    var b = new Uint8Array(buf), eocd = -1, floor = Math.max(0, b.length - 66000);
    for (var i = b.length - 22; i >= floor; i--) { if (u32(b, i) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) return null;
    var count = u16(b, eocd + 10), off = u32(b, eocd + 16), out = {};
    for (var k = 0; k < count && off + 46 <= b.length; k++) {
      if (u32(b, off) !== 0x02014b50) break;
      var nlen = u16(b, off + 28), elen = u16(b, off + 30), clen = u16(b, off + 32), name = '';
      for (var j = 0; j < nlen; j++) name += String.fromCharCode(b[off + 46 + j]);
      out[name] = { method: u16(b, off + 10), csize: u32(b, off + 20), lho: u32(b, off + 42) };
      off += 46 + nlen + elen + clen;
    }
    return { b: b, entries: out };
  }
  function zipText(zip, name) {
    var e = zip.entries[name];
    if (!e) return Promise.resolve('');
    var b = zip.b, o = e.lho;
    if (u32(b, o) !== 0x04034b50) return Promise.resolve('');
    var start = o + 30 + u16(b, o + 26) + u16(b, o + 28);
    var data = b.subarray(start, Math.min(b.length, start + (e.csize || (b.length - start))));
    var dec = function (bytes) { try { return new TextDecoder('utf-8').decode(bytes); } catch (x) { return ''; } };
    if (e.method === 0) return Promise.resolve(dec(data));
    if (typeof DecompressionStream !== 'function') return Promise.resolve('');
    try {
      var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).arrayBuffer().then(function (ab) { return dec(new Uint8Array(ab)); }).catch(function () { return ''; });
    } catch (x) { return Promise.resolve(''); }
  }
  function sheetRows(xml, shared) {
    var rows = [], rowRe = /<row[^>]*>([\s\S]*?)<\/row>/g, m;
    while ((m = rowRe.exec(xml))) {
      var cells = [], cRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, c;
      while ((c = cRe.exec(m[1]))) {
        var attrs = c[1] || '', body = c[2] || '';
        var refM = /r="([A-Z]+\d+)"/.exec(attrs);
        var idx = refM ? colIdx(refM[1]) : cells.length;
        var typ = (/t="([^"]+)"/.exec(attrs) || [])[1] || '';
        var vM = /<v>([\s\S]*?)<\/v>/.exec(body), tM = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body);
        var val = '';
        if (typ === 's' && vM) val = shared[+vM[1]] || '';
        else if (typ === 'inlineStr' && tM) val = unxml(tM[1]);
        else if (vM) val = unxml(vM[1]);
        else if (tM) val = unxml(tM[1]);
        if (idx >= 0) cells[idx] = val;
      }
      var row = [];
      for (var i = 0; i < cells.length; i++) row.push(cells[i] == null ? '' : cells[i]);
      if (row.length) rows.push(row);
    }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }
  function readXlsx(buf) {
    var zip = zipEntries(buf);
    if (!zip) return Promise.resolve(null);
    var names = Object.keys(zip.entries);
    var sheet = zip.entries['xl/worksheets/sheet1.xml'] ? 'xl/worksheets/sheet1.xml'
      : (names.filter(function (n) { return /^xl\/worksheets\/[^/]+\.xml$/.test(n); }).sort()[0] || '');
    if (!sheet) return Promise.resolve(null);
    return zipText(zip, 'xl/sharedStrings.xml').then(function (ss) {
      var shared = [], siRe = /<si[^>]*>([\s\S]*?)<\/si>/g, m;
      while ((m = siRe.exec(ss))) {
        var parts = '', tRe = /<t[^>]*>([\s\S]*?)<\/t>/g, t2;
        while ((t2 = tRe.exec(m[1]))) parts += unxml(t2[1]);
        shared.push(parts);
      }
      return zipText(zip, sheet).then(function (xml) { return xml ? sheetRows(xml, shared) : null; });
    });
  }
  function takeDoc(file) {
    if (!file) return;
    if (file.size > DOC_MAX) { toast(t().docBig); return; }
    var name = String(file.name || ''), low = name.toLowerCase();
    var done = function (rows) {
      if (!rows || !rows.length) { toast(t().docBad); return; }
      var cut = trimTable(rows);
      if (!cut.text) { toast(t().docBad); return; }
      S.doc = { name: name.slice(0, 60), text: cut.text, note: cut.note, rows: cut.rows };
      paintPreview();
      toast(t().docPicked(name.slice(0, 40)));
    };
    if (/\.(csv|txt)$/.test(low) || (file.type && /csv|text\/plain/.test(file.type))) {
      var fr = new FileReader();
      fr.onload = function () { try { done(parseCSV(String(fr.result || ''))); } catch (e) { toast(t().docBad); } };
      fr.onerror = function () { toast(t().docBad); };
      fr.readAsText(file, 'utf-8');
      return;
    }
    if (/\.xlsx$/.test(low) || (file.type && /spreadsheetml/.test(file.type))) {
      var fb = new FileReader();
      fb.onload = function () {
        try { readXlsx(fb.result).then(function (rows) { done(rows); }).catch(function () { toast(t().docBad); }); }
        catch (e) { toast(t().docBad); }
      };
      fb.onerror = function () { toast(t().docBad); };
      fb.readAsArrayBuffer(file);
      return;
    }
    toast(t().docXls);
  }

  function paintPreview() {
    var p = q('#sncPrev');
    if (!p) return;
    if (!S.photo && !S.doc) { p.style.display = 'none'; p.innerHTML = ''; return; }
    p.style.display = 'flex';
    var html = '';
    if (S.photo) html += '<div class="snc-pthumb"><img src="' + esc(S.photo) + '" alt=""><button id="sncPRemove" title="✕">✕</button></div>';
    if (S.doc) html += '<div class="snc-docchip">📄 <b>' + esc(S.doc.name) + '</b><span>' + esc(isEn() ? (S.doc.rows + ' rows') : (ar(S.doc.rows) + ' سطر')) + '</span><button id="sncDocRemove" title="' + esc(t().docRemove) + '">✕</button></div>';
    html += '<div class="snc-pinfo">' + esc(S.photo ? t().photoPicked : t().docCost) + (S.photo ? '<br>' + esc(t().photoCost) : '') + (S.doc && S.doc.note ? '<br>' + esc(S.doc.note) : '') + '</div>';
    p.innerHTML = html;
    var b = q('#sncPRemove');
    if (b) b.addEventListener('click', function () { S.photo = null; paintPreview(); });
    var bd = q('#sncDocRemove');
    if (bd) bd.addEventListener('click', function () { S.doc = null; paintPreview(); });
  }

  /* ---------------------------------------------------------------- send */
  function send(text, photo) {
    if (S.busy) return;
    text = String(text || '').trim();
    if (!text && !photo && !S.doc) return;
    if (!window.SennyAI || !window.SennyAI.chatSend) { toast(t().net); return; }
    if (S.used >= DAILY) {
      pushMsg({ role: 'a', state: 'limit', text: t().noLimit, sub: t().noLimitSub });
      avatarSet('limit'); return;
    }
    var isPhoto = !!photo;
    var doc = S.doc;
    pushMsg({ role: 'u', text: text || (isPhoto ? (isEn() ? 'Photo' : '📷 صورة') : ''), hadPhoto: isPhoto, doc: doc ? doc.name : '' });
    var ta = q('#sncTa'); if (ta) { ta.value = ''; grow(ta); }
    S.photo = null; S.doc = null; paintPreview();
    S.used = Math.min(DAILY, S.used + (isPhoto ? COST_PHOTO : COST_TEXT));
    if (isPhoto) S.photos = Math.min(PHOTO_MAX, S.photos + 1);
    paintMeter(); persist();
    S.busy = true; paintMeter(); avatarSet(isPhoto ? 'scan' : 'think');
    var tm = { role: 'a', typing: true, state: isPhoto ? 'scan' : 'think' };
    S.msgs.push(tm); paintThread(true);

    var snap = snapshot();
    window.SennyAI.chatSend({ text: text, photo: isPhoto ? photo : '', table: doc ? { name: doc.name, text: doc.text } : null, snapshot: snap, history: historyFor() })
      .then(function (r) {
        S.busy = false;
        var i = S.msgs.indexOf(tm);
        if (i >= 0) S.msgs.splice(i, 1);
        if (r && typeof r.used === 'number') S.used = Math.max(S.used, Math.min(DAILY, r.used));
        if (r && typeof r.photos === 'number') S.photos = Math.max(S.photos, Math.min(PHOTO_MAX, r.photos));
        if (!r || !r.ok) {
          var code = (r && r.code) || 'net';
          var msg = (r && r.message) || (code === 'off' ? t().off : code === 'limit' ? t().noLimit : code === 'json' ? t().badReply : code === 'auth' ? t().signin : code === 'big' ? t().big : t().net);
          pushMsg({ role: 'a', state: code === 'limit' ? 'limit' : 'off', text: msg, sub: code === 'limit' ? t().noLimitSub : '' });
          avatarSet(code === 'limit' ? 'limit' : 'off');
          paintMeter(); persist();
          return;
        }
        var d = r.data || {};
        var acts = d.actions || [];
        var m = { role: 'a', text: d.say || '', sub: (d.sub || '') + (Number(d.dup) ? t().dup(Number(d.dup)) : '') + (Number(d.dropped) ? t().dropped(Number(d.dropped)) : ''), state: acts.length ? 'ok' : 'ask' };
        if (acts.length) m.block = { type: 'actions', actions: acts, editing: false };
        else if (d.ask && d.ask.length) m.block = { type: 'ask', options: d.ask };
        if (!m.text) m.text = acts.length ? (isEn() ? 'Here is what I would do:' : 'هعمل كده في يومك:') : t().empty;
        /* v59.22: the same sentence twice in a row, with nothing to act on, is the model stalling.
           The thread already says it, so the second copy is dropped instead of shown again. */
        var prevA = null;
        for (var pi = S.msgs.length - 1; pi >= 0; pi--) {
          if (S.msgs[pi] && S.msgs[pi].role === 'a' && !S.msgs[pi].typing) { prevA = S.msgs[pi]; break; }
        }
        if (prevA && !acts.length && prevA.text && prevA.text.replace(/\s+/g, ' ').trim() === m.text.replace(/\s+/g, ' ').trim()) {
          avatarSet('idle'); paintMeter(); persist();
          return;
        }
        pushMsg(m);
        avatarSet(acts.length ? 'ok' : (d.ask && d.ask.length ? 'ask' : 'idle'));
        paintMeter(); persist(); pushUsage();
      })
      .catch(function () {
        S.busy = false;
        var i = S.msgs.indexOf(tm);
        if (i >= 0) S.msgs.splice(i, 1);
        pushMsg({ role: 'a', state: 'off', text: t().net });
        avatarSet('off'); paintMeter(); persist();
      });
  }

  /* ---------------------------------------------------------------- apply (only on تمام) */
  /* v59.16: every block carries a real id. The model is handed that id and echoes it back, so a
     «تمام» that lands after the day moved can never hit a different block than the one on screen.
     An id that is not on a real block is dropped, never resolved by position. */
  function blockId(b) {
    if (!b) return '';
    if (!b.id) b.id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return String(b.id);
  }
  function findBlock(a) {
    var want = String((a && a.id) || '');
    if (!want) return null;
    var hit = null;
    (dayPlan() || []).forEach(function (b) { if (!hit && b && String(b.id || '') === want) hit = b; });
    return hit;
  }
  function subjectFor(a) {
    var st = state(), found = null;
    if (a.subjectId) (st.subjects || []).forEach(function (s) { if (s && s.id === a.subjectId) found = s; });
    if (found) return found;
    var name = String(a.subjectName || a.subject || '').trim();
    if (!name) return null;
    var h = app();
    try { found = h.matchSubject ? h.matchSubject(st.subjects, name) : null; } catch (e) { found = null; }
    if (found) return found;
    (st.subjects || []).forEach(function (s) { if (!found && s && String(s.name || '').trim().toLowerCase() === name.toLowerCase()) found = s; });
    return found;
  }
  function ensureSubject(a) {
    var sj = subjectFor(a);
    if (sj) return sj;
    var st = state(), name = String(a.subjectName || a.subject || a.title || '').trim();
    if (!name) return null;
    var h = app();
    sj = { id: (h.uid ? h.uid() : 's' + Date.now().toString(36)), name: name, exam: null, tasks: [] };
    st.subjects.push(sj);
    return sj;
  }
  /* v59.18: an action now carries the day it belongs to, and an action of op 'task' points at one
     of the student's real tasks instead of describing a new one. «تمام» writes each block into its
     own day; nothing is ever created from a title when a real task was named. */
  function applyActions(m) {
    var st = state();
    if (!st) { toast(t().noDay); return; }
    var h = app() || {}, today = todayStr();
    var added = [], moved = 0, skipped = 0, lockedOut = 0, done = 0, byDay = {};
    var mark = function (d) { if (byDay[d] == null) byDay[d] = 0; };
    var taskHit = function (id) {
      var hit = null;
      (st.subjects || []).forEach(function (s) {
        if (!s || !Array.isArray(s.tasks)) return;
        s.tasks.forEach(function (k) { if (!hit && k && String(k.id) === String(id)) hit = { t: k, s: s }; });
      });
      return hit;
    };
    (m.block.actions || []).forEach(function (a) {
      if (!a || a.op === 'lockrefused') return;
      var d = (a.op === 'add' || a.op === 'task') && /^\d{4}-\d{2}-\d{2}$/.test(String(a.date || '')) ? String(a.date) : today;
      var plan = planFor(d);
      if (!plan) { skipped++; return; }
      if (a.op === 'add') {
        var start = hhmm(a.start || '20:00');
        var kind = a.kind || 'task';
        var dur = Number(a.dur) || (kind === 'lecture' ? 90 : kind === 'section' ? 120 : kind === 'break' ? 20 : 60);
        var end = hhmm(a.end || fromMin(mins(start) + dur));
        var dup = plan.some(function (b) { return hhmm(b.start) === start && blockTitle(b) === (a.title || ''); });
        if (dup) { skipped++; return; }
        if (kind === 'break' || kind === 'life') { var blk0 = { type: 'break', start: start, end: end }; blockId(blk0); plan.push(blk0); }
        else {
          var sj = ensureSubject(a);
          if (!sj) { skipped++; return; }
          var task = null;
          if (h.mkTask) { task = h.mkTask(String(a.title || sj.name || '').trim(), kind === 'section' ? 'section' : kind === 'lecture' ? 'lecture' : 'study', 2, 'chat'); }
          if (task) { sj.tasks = sj.tasks || []; sj.tasks.push(task); }
          var blk1 = { taskId: task ? task.id : null, subjectId: sj.id, type: 'study', start: start, end: end };
          blockId(blk1);
          plan.push(blk1);
        }
        added.push(plan[plan.length - 1]);
        mark(d); byDay[d]++; done++;
      } else if (a.op === 'task') {
        /* the student's own task, at a time, on a day. No new task is ever made here. */
        var hit = taskHit(a.taskId);
        if (!hit) { skipped++; return; }
        var st2 = hhmm(a.start || '');
        if (!st2) { skipped++; return; }
        var rev = a.mode === 'review';
        var remMin = 60;
        try { remMin = Number(h.Scheduler.taskRemainingMin(hit.t)) || 60; } catch (e) { remMin = 60; }
        var dur2 = Number(a.dur) || (rev ? 30 : Math.max(30, Math.min(120, remMin)));
        var end2 = hhmm(a.end || fromMin(mins(st2) + dur2));
        if (mins(end2) <= mins(st2)) end2 = fromMin(mins(st2) + dur2);
        var same = null;
        plan.forEach(function (b) { if (!same && b && String(b.taskId || '') === String(a.taskId)) same = b; });
        if (same) {
          if (same.lock) { lockedOut++; return; }
          same.start = st2; same.end = end2;
          if (rev) { same.type = 'review'; same.rev = 1; } else { same.type = 'study'; delete same.rev; }
          moved++; mark(d); byDay[d]++; done++;
          return;
        }
        var blk2 = { taskId: String(a.taskId), subjectId: hit.s.id, type: rev ? 'review' : 'study', start: st2, end: end2 };
        if (rev) blk2.rev = 1;
        blockId(blk2);
        plan.push(blk2);
        added.push(blk2);
        mark(d); byDay[d]++; done++;
      } else if (a.op === 'move') {
        var b = findBlock(a);
        if (!b) { skipped++; return; }
        if (b.lock) { lockedOut++; return; }
        var st3 = hhmm(a.start || b.start);
        var dur3 = Number(a.dur) || Math.max(15, mins(b.end) - mins(b.start));
        b.start = st3; b.end = hhmm(a.end || fromMin(mins(st3) + dur3));
        moved++; done++;
      } else if (a.op === 'del') {
        var b2 = findBlock(a);
        if (!b2) { skipped++; return; }
        if (b2.lock) { lockedOut++; return; }
        var idx = plan.indexOf(b2);
        if (idx >= 0) { plan.splice(idx, 1); done++; }
      } else if (a.op === 'lock') {
        var b3 = findBlock(a);
        if (!b3) { skipped++; return; }
        b3.lock = 1; done++;
      } else if (a.op === 'exam') {
        var sj2 = ensureSubject(a);
        if (!sj2 || !a.date) { skipped++; return; }
        try { if (h.addSubjectExam) { h.addSubjectExam(sj2, { kind: 'exam', date: a.date, time: '', nature: 'theory', covered: 0, src: 'chat' }); done++; } }
        catch (e) { skipped++; }
      } else if (a.op === 'subject') {
        if (ensureSubject(a)) done++; else skipped++;
      }
    });
    var days = Object.keys(byDay).sort();
    days.forEach(function (d) { planFor(d).sort(function (x, y) { return mins(x.start) - mins(y.start); }); });
    m.block = { type: 'applied', ids: added, days: days.map(function (d) { return { d: d, n: byDay[d] }; }) };
    m.text = '';
    var msg = done ? (done === 1 ? t().one : (days.length > 1 ? t().manyPlan(done, days.length) : t().many(done))) : t().nothing;
    if (skipped) msg += t().skipped(skipped);
    if (lockedOut) msg += t().lockedSkip(lockedOut);
    m.sub = msg;
    paintThread(true);
    if (done) { save(); render(); }
    avatarSet(done ? 'add' : 'lock');
    persist();
  }

  /* ---------------------------------------------------------------- locks + sheets */
  function toggleLock(id) {
    var b = null;
    (dayPlan() || []).forEach(function (x) { if (!b && x && String(x.id || '') === String(id || '')) b = x; });
    if (!b) return;
    b.lock = b.lock ? 0 : 1;
    if (!b.lock) delete b.lock;
    save(); render(); paintDaySheet(); paintThread();
    toast(b.lock ? t().lockOn : t().lockOff);
  }
  function paintDaySheet() {
    var desc = q('#sncDayDesc'), list = q('#sncDayList');
    if (!desc || !list) return;
    var locked = (dayPlan() || []).filter(function (b) { return b && b.lock; }).length;
    desc.textContent = t().dayDesc(locked);
    list.innerHTML = dayRows(null);
    wireThread();
  }
  function openSheet(id) {
    var el = q('#' + id);
    if (!el) return;
    if (id === 'sncSheet') paintDaySheet();
    if (id === 'sncTools') paintTools();
    el.classList.add('open');
  }
  function closeSheets() { qa('.snc-sheetwrap').forEach(function (el) { el.classList.remove('open'); }); }

  /* ---------------------------------------------------------------- composer helpers */
  function grow(ta) { if (!ta) return; ta.style.height = 'auto'; ta.style.height = Math.min(104, ta.scrollHeight) + 'px'; }
  var rec = null, listening = false;
  function mic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast(t().micNo); return; }
    if (listening && rec) { try { rec.stop(); } catch (e) { /* ignore */ } return; }
    try {
      rec = new SR();
      rec.lang = isEn() ? 'en-US' : 'ar-EG';
      rec.interimResults = true; rec.continuous = false;
      rec.onstart = function () { listening = true; q('#sncMic').classList.add('rec'); avatarSet('listen'); };
      rec.onresult = function (ev) {
        var s = '';
        for (var i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript;
        var ta = q('#sncTa'); if (ta) { ta.value = s; grow(ta); }
      };
      rec.onerror = function () { listening = false; q('#sncMic').classList.remove('rec'); };
      rec.onend = function () { listening = false; q('#sncMic').classList.remove('rec'); restAvatar(); };
      rec.start();
    } catch (e) { toast(t().micNo); }
  }

  /* ---------------------------------------------------------------- usage counter (Firestore) */
  function fbUser() {
    try { var f = window.firebase; return f && f.auth ? f.auth().currentUser : null; } catch (e) { return null; }
  }
  function pushUsage() {
    var u = fbUser();
    if (!u) return;
    try {
      window.firebase.firestore().collection('chat_usage').doc(u.uid).set({ day: dayKey(), units: Math.min(DAILY, S.used), photos: Math.min(PHOTO_MAX, S.photos), at: Date.now() })
        .catch(function () { /* the counter is a record, not the gate: the Worker decides */ });
    } catch (e) { /* offline or not signed in */ }
  }
  function pullUsage(cb) {
    var u = fbUser();
    if (!u) { cb(); return; }
    try {
      window.firebase.firestore().collection('chat_usage').doc(u.uid).get().then(function (d) {
        if (d && d.exists) {
          var v = d.data() || {};
          if (v.day === dayKey()) {
            S.used = Math.max(S.used, Math.min(DAILY, Number(v.units) || 0));
            S.photos = Math.max(S.photos, Math.min(PHOTO_MAX, Number(v.photos) || 0));
          }
        }
        cb();
      }).catch(function () { cb(); });
    } catch (e) { cb(); }
  }

  /* ---------------------------------------------------------------- open / close */
  function bind() {
    qa('[data-snc]').forEach(function (el) {
      el.addEventListener('click', function () {
        var a = el.getAttribute('data-snc');
        if (a === 'close') close();
        else if (a === 'day') openSheet('sncSheet');
        else if (a === 'tools') openSheet('sncTools');
        else if (a === 'closeSheet') closeSheets();
      });
    });
    q('#sncSend').addEventListener('click', function () { var ta = q('#sncTa'); send(ta ? ta.value : '', S.photo); });
    q('#sncTa').addEventListener('input', function () { grow(this); });
    q('#sncTa').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(this.value, S.photo); }
    });
    q('#sncPhoto').addEventListener('click', function () {
      if (S.photos >= PHOTO_MAX) { toast(t().photoFull); return; }
      q('#sncFile').click();
    });
    q('#sncFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (!f) return;
      shrink(f, function (url) { if (url) { S.photo = url; paintPreview(); } });
    });
    q('#sncDocBtn').addEventListener('click', function () { q('#sncDocFile').click(); });
    q('#sncDocFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      takeDoc(f);
    });
    q('#sncMic').addEventListener('click', mic);
    q('#sncToolList').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-tool]') : null;
      if (!row) return;
      var v = row.getAttribute('data-tool');
      closeSheets();
      if (window.SennyAI && window.SennyAI.openTool) { close(); window.SennyAI.openTool(v); }
      else if (window.SennyAI && window.SennyAI.open) { close(); window.SennyAI.open(v); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && S.open) { if (qa('.snc-sheetwrap.open').length) closeSheets(); else close(); }
    });
    window.addEventListener('offline', function () { if (S.open) avatarSet('off'); });
    window.addEventListener('online', function () { if (S.open) restAvatar(); });
  }

  function refresh() {
    if (!root) return;
    paintMeter(); paintDaySheet(); paintThread(false);
  }

  /* ---------------------------------------------------------------- the floating face (v59.16)
     One instance, mounted once, sitting above the content on every screen. It cycles a few of his
     own expressions slowly so it draws the eye, and it stops cycling while the tab is hidden or the
     chat is open. Tapping it opens the chat. */
  var fab = null, fabAv = null, fabTimer = null, fabStep = 0;
  function mountFab() {
    if (fab || !document.body) return;
    fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'sncFab';
    fab.className = 'snc-fab';
    fab.setAttribute('aria-label', isEn() ? 'Open Senny' : 'افتح سِنّي');
    fab.innerHTML = '<span class="snc-fab-av" aria-hidden="true"></span>';
    document.body.appendChild(fab);
    try { fabAv = window.SennyAvatar ? window.SennyAvatar.mount(fab.querySelector('.snc-fab-av')) : null; } catch (e) { fabAv = null; }
    /* v59.17: on a laptop the panel sits beside the page, so the face stays while it is open and
       the same tap closes it. On a phone nothing changes: the face is hidden while the chat is
       full-screen, and this branch can only be reached when it is visible. */
    fab.addEventListener('click', function () { if (S.open) close(); else open(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimeout(fabTimer); fabTimer = null; }
      else if (!S.open) cycleFab();
    });
    /* the first turn waits a moment: the app's own state is not loaded at this point in the boot */
    fabTimer = setTimeout(cycleFab, 1400);
  }
  function cycleFab() {
    clearTimeout(fabTimer);
    if (!fabAv || document.hidden || S.open) return;
    try {
      var ex = examSoon();
      var plan = ex ? ['idle', 'listen', 'think', 'exam'] : ['idle', 'listen', 'think'];
      var st = plan[fabStep % plan.length];
      fabStep++;
      fabAv.set(st, st === 'exam' && ex ? { days: ex.days, subject: ex.name } : undefined);
    } catch (e) { /* the app is not ready yet: the next turn tries again */ }
    fabTimer = setTimeout(cycleFab, 6500);
  }

  /* v59.17: the same query the stylesheet uses for the side panel */
  function isDock() {
    try {
      return window.matchMedia('(min-width: 1024px) and (pointer: fine) and (hover: hover)').matches;
    } catch (e) { return false; }
  }

  function open(opts) {
    load();
    build();
    mountFab();
    S.open = true;
    clearTimeout(fabTimer);
    document.documentElement.classList.add('snc-open');
    root.classList.add('on');
    root.setAttribute('aria-hidden', 'false');
    /* v59.17: beside the page the chat is not modal, so a screen reader must not be told that the
       rest of the app is inert. On a phone it still is. */
    try {
      var wrap = root.querySelector('.snc-wrap');
      if (wrap) wrap.setAttribute('aria-modal', isDock() ? 'false' : 'true');
    } catch (e) { /* older browsers: keep the markup as it is */ }
    document.documentElement.classList.add('snc-lock');
    /* v59.20: the app can hand the chat one message to speak first, once, when the thread is empty.
       It is a normal local message with its own two choices; nothing else about the chat changes. */
    try { if (opts && opts.intro && !S.msgs.length) S.msgs.push(opts.intro); } catch (e) { /* no intro */ }
    paintMeter(); paintThread(true);
    restAvatar();
    pullUsage(function () { paintMeter(); persist(); });
    if (opts && opts.text) setTimeout(function () { var ta = q('#sncTa'); if (ta) { ta.value = opts.text; grow(ta); ta.focus(); } }, 60);
    else setTimeout(function () { var ta = q('#sncTa'); if (ta) ta.focus(); }, 60);
    setTimeout(resetTick, msToMidnight());
  }
  function close() {
    if (!root) return;
    S.open = false;
    root.classList.remove('on');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('snc-lock');
    document.documentElement.classList.remove('snc-open');
    closeSheets();
    cycleFab();
  }
  function resetTick() {
    var d = dayKey();
    setTimeout(function () {
      S.used = 0; S.photos = 0; persist();
      if (S.open) { paintMeter(); }
      resetTick();
    }, msToMidnight());
  }

  function boot() {
    load();
    // the counter rolls over at Cairo midnight even if the tab stays open
    setTimeout(function () {
      S.used = 0; S.photos = 0; persist();
      if (root) paintMeter();
      resetTick();
    }, msToMidnight());
  }

  try { if (document.body) mountFab(); else document.addEventListener('DOMContentLoaded', mountFab); } catch (e) { /* no fab: the app still works */ }

  window.SennyChat = { open: open, close: close, refresh: refresh, isOpen: function () { return S.open; }, __state: function () { return S; }, __test: { snapshot: snapshot, historyFor: historyFor, apply: applyActions, planFor: planFor, parseCSV: parseCSV, trimTable: trimTable, readXlsx: readXlsx, takeDoc: takeDoc } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
