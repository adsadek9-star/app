// v57.34: the daily notification job.
// Runs on GitHub every hour. Reads push/{uid} (written by the app: the chosen hour, the device's
// push token and a small digest of the student's own data), picks the people who are due right now,
// writes ONE short line from their own digest and sends it with FCM.
//
// Free on his setup: standard GitHub runners are free in public repositories, FCM is a no-cost
// Firebase product, and the reads are 160 small docs an hour (well inside the Spark Firestore quota).
// Nothing here needs Blaze.
//
// Rules it enforces, as Ahmed asked:
//   - one message per person per day, at most
//   - nothing between 00:00 and 07:00 Cairo
//   - anyone who has not opened the app for 3 days gets one every third day, not more
//   - no message when there is nothing worth saying
//   - a late run (GitHub can delay a scheduled run) still sends the same day, never before the chosen hour
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const TZ = 'Africa/Cairo';

function cairoParts(d = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = f.formatToParts(d);
  const g = (t) => (p.find((x) => x.type === t) || {}).value || '';
  const hour = g('hour') === '24' ? '00' : g('hour');
  return { day: `${g('year')}-${g('month')}-${g('day')}`, hour: Number(hour) };
}

function daysBetween(a, b) {
  if (!a || !b) return 999;
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
}

// The one line. Priority exactly as agreed: exam warning, then today's plan, then streak, then stars.
function compose(u, today) {
  const en = u.lang === 'en';
  const d = u.dig || {};
  // days left is recomputed from the exam date, never trusted from the digest:
  // a digest written five days ago would otherwise claim five days too many
  const ex = (d.ex || [])
    .map((e) => {
      const dl = e && /^\d{4}-\d\d-\d\d$/.test(String(e.d || '')) ? daysBetween(today, e.d) : (e ? e.dl : null);
      return { n: e && e.n, dl: dl, p: Math.round(Number(e && e.p) || 0) };
    })
    .filter((e) => typeof e.dl === 'number' && e.dl >= 0 && e.dl <= 21 && e.p < 70)
    .sort((a, b) => a.dl - b.dl)[0];
  if (ex) {
    return en
      ? `${ex.n}: ${ex.dl} days left and you are ${ex.p}% through.`
      : `«${ex.n}» فاضل عليه ${ex.dl} يوم وانت خلصت ${ex.p}٪`;
  }
  if (d.d === today && d.sch) {
    return en ? `Today: ${d.sch}` : `النهاردة: ${d.sch}`;
  }
  const openedToday = d.d === today;
  const openedYesterday = d.d && daysBetween(d.d, today) === 1;
  if ((d.cur || 0) >= 3 && openedYesterday) {
    return en
      ? `Your ${d.cur}-day streak can break today. 10 minutes in Senny keeps it.`
      : `الستريك ${d.cur} يوم وممكن يقطع النهاردة. ١٠ دقايق في سِنّي بيكفّوا.`;
  }
  if (openedToday && d.stars === 0) {
    return en ? 'No stars today yet. 10 minutes of studying earns some.' : 'لسه محصلتش نجوم النهاردة. ١٠ دقايق مذاكرة = نجوم.';
  }
  return '';
}

async function main() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) { console.error('FIREBASE_SERVICE_ACCOUNT is empty'); process.exit(1); }
  initializeApp({ credential: cert(JSON.parse(raw)) });
  const db = getFirestore();
  const messaging = getMessaging();

  const { day: today, hour } = cairoParts();
  if (hour < 7) { console.log('quiet hours, nothing sent'); return; }

  const snap = await db.collection('push').get();
  console.log(`${snap.size} push docs, hour ${hour} Cairo, day ${today}`);

  let sent = 0, skipped = 0, failed = 0;
  for (const doc of snap.docs) {
    const u = doc.data() || {};
    try {
      if (!u.on || !u.t) { skipped++; continue; }
      // due once the chosen hour has come round. A run that GitHub delays or skips
      // still sends later the same day instead of losing that person's message.
      const at = /^(\d\d):/.exec(String(u.at || '19:00'));
      if (!at || Number(at[1]) > hour) { skipped++; continue; }
      if (u.lastSent === today) { skipped++; continue; }
      const d = u.dig || {};
      const idle = daysBetween(d.d, today);
      if (idle >= 3 && u.lastSent && daysBetween(u.lastSent, today) < 3) { skipped++; continue; } // he stopped opening: less, not more
      const body = compose(u, today);
      if (!body) { skipped++; continue; }
      await messaging.send({
        token: u.t,
        data: { title: u.lang === 'en' ? 'Senny' : 'سِنّي', body: body, lang: u.lang === 'en' ? 'en' : 'ar' },
        webpush: { headers: { Urgency: 'normal' } },
      });
      await doc.ref.set({ lastSent: today, lastSentAt: FieldValue.serverTimestamp() }, { merge: true });
      sent++;
    } catch (e) {
      const code = (e && e.code) || '';
      if (code.indexOf('registration-token-not-registered') >= 0 || code.indexOf('invalid-argument') >= 0) {
        await doc.ref.set({ on: false, bad: today }, { merge: true }); // the token is dead: stop trying
      }
      failed++;
      console.log('send failed', doc.id, code || e.message);
    }
  }
  console.log(`sent ${sent}, skipped ${skipped}, failed ${failed}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
