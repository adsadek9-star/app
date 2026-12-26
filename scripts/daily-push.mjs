// Senny daily notification - push-2 (Dec 26, 2026)
//
// What changed from the Dec 6 version, and why:
//
// 1. It now says something every day: the exam countdown. The next exam, how many days
//    are left, and the lectures of that subject the student has not ticked off yet. The
//    old version only spoke when the digest happened to look interesting, so most days it
//    decided there was nothing worth saying and sent nothing.
//
// 2. It reads each account's own planner data from Firestore (planner_states/{uid}), not
//    just the digest the phone wrote the last time the app was opened. That is what lets
//    it reach an account that has not opened the app since Dec 11: the server still knows
//    that account's exams and which lectures are still unticked.
//
// 3. It reports what it did. Every run writes a small JSON file (counts of push docs, how
//    many carry a token, how many were due, how many were sent, and the exact FCM error
//    code for every failure) that the workflow commits to a branch called push-status.
//    The old version printed four silent exit points and nothing else, which is why 299
//    green runs taught nobody anything.
//
// 4. It never switches a student's notifications off by accident. The old version treated
//    any FCM "invalid-argument" - including a mistake in the message itself - as a dead
//    token and turned that account off for good. Now only a genuinely dead token does that.
//
// 5. It sends both a notification payload and a data payload, so the phone shows it whether
//    the service worker reads p.notification or p.data.
//
// Rules kept from v57.34, all of them Ahmed's:
// - one message per person per day, at most
// - nothing between 00:00 and 07:00 Cairo
// - an account that has not opened the app for 3+ days hears from us at most every 3rd day
// - a run GitHub delays still sends later the same day, never before the chosen hour
//
// Test mode (workflow_dispatch with mode=test) sends one message immediately to one account
// and records the FCM message id, so "did it actually land" is answerable in a minute.

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { writeFileSync } from 'node:fs';

const TZ = 'Africa/Cairo';
const APP_URL = 'https://adsadek9-star.github.io/app/';
const WINDOW_DAYS = 21;   // an exam further away than this is not worth a daily line yet
const MAX_SENDS = 400;    // a hard stop, in case a loop ever goes wrong

const MODE = (process.env.PUSH_MODE || 'auto').trim() === 'test' ? 'test' : 'auto';
const TEST_UID = (process.env.PUSH_TEST_UID || '').trim();
const DRY = process.env.PUSH_DRY === '1' || process.env.PUSH_DRY === 'true';
const REPORT_PATH = process.env.PUSH_REPORT || '/tmp/push-status.json';

/* ---------------------------------------------------------------- time ---- */

function cairoParts(d = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const p = f.formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value || '';
  const hour = g('hour') === '24' ? '00' : g('hour');
  return { day: `${g('year')}-${g('month')}-${g('day')}`, hour: Number(hour) };
}

const DAY_MS = 864e5;
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

function daysBetween(from, to) {
  if (!isDay(from) || !isDay(to)) return null;
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / DAY_MS);
}

function daysSince(ts, today) {
  // ts: a Firestore Timestamp, a Date, or a number of ms
  try {
    const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return null;
    return Math.round((Date.now() - d.getTime()) / DAY_MS);
  } catch (e) { return null; }
}

/* -------------------------------------------------------------- wording ---- */

function arLect(n) {
  if (n === 1) return 'محاضرة واحدة';
  if (n === 2) return 'محاضرتين';
  if (n >= 3 && n <= 10) return n + ' محاضرات';
  return n + ' محاضرة';
}

const short = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

function whenWord(dl, en) {
  if (dl === 0) return en ? 'today' : 'النهاردة';
  if (dl === 1) return en ? 'tomorrow' : 'بكرة';
  if (dl === 2) return en ? 'in 2 days' : 'بعد يومين';
  return en ? 'in ' + dl + ' days' : 'بعد ' + dl + ' يوم';
}

// The one line. Exam countdown first, always.
function examLine(ex, lang) {
  const en = lang === 'en';
  const nm = short(ex.name, 34) || (en ? 'your subject' : 'المادة');
  const left = Array.isArray(ex.left) ? ex.left : [];
  const when = whenWord(ex.dl, en);
  if (en) {
    const head = nm + ': exam ' + when;
    if (!left.length) return head + '. Every lecture is ticked off - revise and sleep.';
    const list = left.slice(0, 2).map((t) => short(t, 26)).join(', ') + (left.length > 2 ? ' +' + (left.length - 2) : '');
    return head + ' - ' + left.length + (left.length === 1 ? ' lecture' : ' lectures') + ' left: ' + list;
  }
  const head = '«' + nm + '» امتحانها ' + when;
  if (!left.length) return head + ' — خلصت كل المحاضرات، راجع بس.';
  const list = left.slice(0, 2).map((t) => short(t, 26)).join(' · ') + (left.length > 2 ? ' +' + (left.length - 2) : '');
  return head + ' — فاضل ' + arLect(left.length) + ': ' + list;
}

/* --------------------------------------------------------- exam lookup ---- */

// The next exam for one account, with the lectures of that subject still not done.
// Reads the account's own state: subjects[] with tasks[] and exams[].
function nextExam(state, today) {
  const subs = state && Array.isArray(state.subjects) ? state.subjects : [];
  const found = [];
  for (const s of subs) {
    if (!s) continue;
    const list = Array.isArray(s.exams) ? s.exams : (s.exam ? [s.exam] : []);
    const dates = [];
    for (const e of list) if (e && isDay(e.date)) dates.push(e.date);
    if (isDay(s.examDate)) dates.push(s.examDate);
    if (!dates.length) continue;
    const tasks = Array.isArray(s.tasks) ? s.tasks : (Array.isArray(s.lectures) ? s.lectures : []);
    const left = tasks.filter((t) => t && !t.done).map((t) => String(t.title || '').trim()).filter(Boolean);
    for (const d of dates) {
      const dl = daysBetween(today, d);
      if (dl === null || dl < 0 || dl > WINDOW_DAYS) continue;
      found.push({ name: String(s.name || '').trim(), date: d, dl, total: tasks.length, left });
    }
  }
  found.sort((a, b) => a.dl - b.dl || String(a.name).localeCompare(String(b.name)));
  return found[0] || null;
}

// Fallback for an account whose state we cannot read: the exam list the phone last wrote.
function digestExam(dig, today) {
  const ex = Array.isArray(dig && dig.ex) ? dig.ex : [];
  const out = [];
  for (const e of ex) {
    if (!e) continue;
    const dl = isDay(e.d) ? daysBetween(today, e.d) : (typeof e.dl === 'number' ? e.dl : null);
    if (dl === null || dl < 0 || dl > WINDOW_DAYS) continue;
    out.push({ name: String(e.n || '').trim(), date: e.d, dl, left: null, pct: Math.round(Number(e.p) || 0) });
  }
  out.sort((a, b) => a.dl - b.dl);
  return out[0] || null;
}

function digestLine(dig, today, lang) {
  const en = lang === 'en';
  const ex = digestExam(dig, today);
  if (ex) {
    const nm = short(ex.name, 34) || (en ? 'your subject' : 'المادة');
    return en
      ? nm + ': exam ' + whenWord(ex.dl, en) + ' and you are ' + ex.pct + '% through.'
      : '«' + nm + '» فاضل عليه ' + (ex.dl === 1 ? 'يوم' : ex.dl === 2 ? 'يومين' : ex.dl + ' يوم') + ' وانت خلصت ' + ex.pct + '٪';
  }
  return '';
}

/* -------------------------------------------------------------- report ---- */

const report = {
  at: new Date().toISOString(),
  script: 'push-2',
  mode: MODE,
  dry: DRY,
  project: '',
  cairo: {},
  push: { docs: 0, on: 0, withToken: 0, withDigest: 0, lapsed7: 0, lapsedWithPush: 0 },
  due: 0,
  sent: 0,
  skipped: { off: 0, noToken: 0, hour: 0, sentToday: 0, throttle3: 0, noExam: 0 },
  failed: [],
  failedTotal: 0,
  sentTo: [],
  census: null,
  notes: [],
  error: '',
};

function flush(code) {
  try {
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n');
  } catch (e) {
    console.error('could not write the report', e && e.message);
  }
  if (typeof code === 'number') process.exit(code);
}

/* ----------------------------------------------------------------- main ---- */

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) {
    report.error = 'the FIREBASE_SERVICE_ACCOUNT secret is empty';
    console.error(report.error);
    return flush(1);
  }
  let cred;
  try {
    cred = JSON.parse(raw);
  } catch (e) {
    report.error = 'the FIREBASE_SERVICE_ACCOUNT secret is not valid JSON';
    console.error(report.error);
    return flush(1);
  }
  report.project = cred.project_id || '';
  try {
    initializeApp({ credential: cert(cred) });
  } catch (e) {
    report.error = 'the service account was rejected: ' + (e && e.message);
    console.error(report.error);
    return flush(1);
  }

  const db = getFirestore();
  const messaging = getMessaging();

  const { day: today, hour } = cairoParts();
  report.cairo = { day: today, hour };

  if (MODE === 'auto' && hour < 7) {
    report.notes.push('quiet hours: nothing is sent between 00:00 and 07:00 Cairo');
    console.log('quiet hours, nothing sent');
    return flush(0);
  }

  const snap = await db.collection('push').get();
  report.push.docs = snap.size;

  // Count every document first, whatever this run ends up sending.
  for (const d of snap.docs) {
    const u = d.data() || {};
    if (u.on) report.push.on++;
    if (u.t) report.push.withToken++;
    if (u.dig && isDay(u.dig.d)) {
      report.push.withDigest++;
      const age = daysBetween(u.dig.d, today);
      if (age !== null && age >= 7) {
        report.push.lapsed7++;
        if (u.on && u.t) report.push.lapsedWithPush++;
      }
    }
  }

  // A test run sends to exactly one account, never to the whole list.
  let docs = snap.docs.slice();
  if (MODE === 'test') {
    if (TEST_UID) {
      const one = docs.filter((d) => d.id === TEST_UID);
      if (!one.length) {
        report.error = 'test mode: there is no push document for that account, so it never stored a push token';
        console.error(report.error);
        return flush(0);
      }
      docs = one;
    } else {
      const one = docs.filter((d) => { const u = d.data() || {}; return u.on && u.t; });
      if (!one.length) {
        report.error = 'test mode: no account has notifications on with a token, so there is nothing to send to';
        console.error(report.error);
        return flush(0);
      }
      docs = one.slice(0, 1);
    }
  }

  let sends = 0;
  for (const doc of docs) {
    const u = doc.data() || {};
    const uid = doc.id;
    const tag = uid.slice(0, 6) + '…';

    try {
      if (!u.on) { report.skipped.off++; continue; }
      if (!u.t) { report.skipped.noToken++; continue; }

      if (MODE === 'auto') {
        const atHour = Number(String(u.at || '19:00').slice(0, 2));
        if (!Number.isFinite(atHour) || atHour > hour) { report.skipped.hour++; continue; }
        if (u.lastSent === today) { report.skipped.sentToday++; continue; }
        const idle = u.dig ? daysBetween(u.dig.d, today) : null;
        if (idle !== null && idle >= 3 && u.lastSent && (daysBetween(u.lastSent, today) || 0) < 3) {
          report.skipped.throttle3++;
          continue;
        }
      }

      report.due++;

      // The account's own planner data: exams and which lectures are still unticked.
      let ex = null;
      let stateErr = '';
      try {
        const ps = await db.collection('planner_states').doc(uid).get();
        const st = ps && ps.exists ? (ps.data() || {}).state : null;
        if (st) ex = nextExam(st, today);
      } catch (e) {
        stateErr = String((e && e.code) || (e && e.message) || 'read');
        if (report.notes.filter((n) => n.indexOf('state read') === 0).length < 3) {
          report.notes.push('state read failed for ' + tag + ': ' + stateErr.slice(0, 120));
        }
      }

      const lang = u.lang === 'en' ? 'en' : 'ar';
      let body = '';
      let kind = '';
      if (ex) {
        body = examLine(ex, lang);
        kind = 'exam';
      } else {
        body = digestLine(u.dig, today, lang);
        kind = body ? 'digest' : '';
      }
      if (!body) { report.skipped.noExam++; continue; }

      const title = lang === 'en' ? 'Senny' : 'سِنّي';
      const message = {
        token: u.t,
        notification: { title, body },
        data: { title, body, lang, kind, url: APP_URL },
        webpush: {
          headers: { Urgency: 'high', TTL: '3600' },
          fcmOptions: { link: APP_URL },
        },
      };

      if (DRY) {
        if (report.sentTo.length < 10) report.sentTo.push({ uid: tag, kind, dl: ex ? ex.dl : null, left: ex ? ex.left.length : null, body, dry: true });
        continue;
      }

      const msgId = await messaging.send(message);
      sends++;
      report.sent++;
      if (report.sentTo.length < 10) {
        report.sentTo.push({
          uid: tag, kind, exam: ex ? ex.name : '', dl: ex ? ex.dl : null,
          left: ex ? ex.left.length : null, body, msgId: String(msgId || ''),
        });
      }
      // A manual test must not use up the student's one message for the day.
      if (MODE !== 'test') {
        await doc.ref.set({ lastSent: today, lastSentAt: FieldValue.serverTimestamp(), lastKind: kind }, { merge: true });
      }
      if (sends >= MAX_SENDS) { report.notes.push('stopped at the send cap of ' + MAX_SENDS); break; }
    } catch (e) {
      const code = String((e && e.code) || '');
      const text = String((e && e.message) || e || '');
      if (report.failed.length < 20) report.failed.push({ uid: tag, code: code || 'no-code', text: text.slice(0, 160) });
      report.failedTotal = (report.failedTotal || 0) + 1;
      // Only a token the push service says does not exist is turned off. A mistake in the
      // message itself must never cost a student their notifications.
      const dead = code === 'messaging/registration-token-not-registered'
        || code === 'messaging/invalid-registration-token'
        || code === 'messaging/installation-id-not-registered';
      if (dead && !DRY) {
        try { await doc.ref.set({ on: false, bad: today, badCode: code }, { merge: true }); } catch (_) { /* ignore */ }
      }
    }
  }

  // Once a day (or on a manual test run): how many accounts exist, how many have gone quiet.
  if (MODE === 'test' || hour === 7) {
    try {
      const all = await db.collection('planner_states').limit(1000).get();
      let lapsed = 0;
      all.forEach((d) => {
        const age = daysSince((d.data() || {}).updatedAt, today);
        if (age !== null && age >= 7) lapsed++;
      });
      report.census = { accounts: all.size, quiet7days: lapsed };
    } catch (e) {
      report.census = { error: String((e && e.code) || (e && e.message) || 'read') };
    }
  }

  const summary = [
    `${MODE}${DRY ? ' (dry)' : ''} · ${today} ${hour}:00 Cairo · project ${report.project}`,
    `push docs ${report.push.docs} · on ${report.push.on} · with a token ${report.push.withToken} · digest seen ${report.push.withDigest}`,
    `due ${report.due} · sent ${report.sent} · failed ${report.failedTotal}`,
    `skipped: off ${report.skipped.off} · no token ${report.skipped.noToken} · hour not yet ${report.skipped.hour} · already today ${report.skipped.sentToday} · quiet account ${report.skipped.throttle3} · nothing to say ${report.skipped.noExam}`,
  ].join('\n');
  console.log(summary);
  if (report.push.docs === 0) {
    report.notes.push('THE PUSH COLLECTION IS EMPTY: no account has ever stored a push token, so nothing can be sent to anyone. The fault is in the app, not in this job.');
  } else if (report.push.withToken === 0) {
    report.notes.push('NO ACCOUNT HAS A PUSH TOKEN: documents exist but none carries a token.');
  }
  flush(0);
}

main().catch((e) => {
  report.error = String((e && e.stack) || (e && e.message) || e);
  console.error(report.error);
  flush(1);
});
