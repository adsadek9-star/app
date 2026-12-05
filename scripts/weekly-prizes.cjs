'use strict';
/*
 * سِنّي, weekly leaderboard prizes (runs as a GitHub Action, once a week)
 *
 * What it does, for the week that just closed:
 *   1. reads every document in leaderboard_weeks/<weekKey>/entries
 *   2. groups them by (uni, year), one leaderboard per batch, same as the app
 *   3. sorts each batch by score, takes the top 10
 *   4. writes prizes/<weekKey>_<uid> = { amount, rank }
 *         rank 1 -> 500, rank 2 -> 250, rank 3 -> 125, ranks 4..10 -> 50
 *   5. credits the prize straight into stars/<uid> with admin rights:
 *         bonus += amount, claims['w' + weekKey] = true, and a prize_claims/<uid>_<weekKey>
 *         record. Admin writes bypass the security rules, so the student gets the points
 *         without the app having to write anything.
 *
 * It never overwrites a prize that already exists, it never credits a wallet that already
 * carries that week's claim key, and it never pays a score of 0, so running it twice
 * (or three times) is always safe.
 *
 * The week key is the date of the Saturday that STARTS the week, exactly what the
 * app writes in `weekKey()` / `boardWeekKey()`. A week that starts on Saturday
 * 2026-11-28 runs until Friday 2026-12-04 and closes at midnight, so from
 * Saturday 2026-12-05 00:00 onwards the closed week is 2026-11-28, not 2026-12-05.
 *
 * Usage:
 *   node scripts/weekly-prizes.cjs                 # the week that just closed
 *   node scripts/weekly-prizes.cjs --week 2026-11-28
 *   node scripts/weekly-prizes.cjs --week 2026-11-28 --dry-run
 *
 * The service account JSON comes from the environment variable
 * FIREBASE_SERVICE_ACCOUNT (a GitHub repository secret). It is never printed.
 */

const TOP_N = 10;
const WEEKS_COLLECTION = 'leaderboard_weeks';
const PRIZE_COLLECTION = 'prizes';
const CLAIMS_COLLECTION = 'prize_claims';
const STARS_COLLECTION = 'stars';
const CAIRO_TZ = 'Africa/Cairo';
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/* ---------------- prizes ---------------- */

// 1st 500, 2nd 250, 3rd 125, 4th..10th 50 (same numbers as the app and the old console flow)
function amountForRank(rank) {
  if (rank === 1) return 500;
  if (rank === 2) return 250;
  if (rank === 3) return 125;
  if (rank >= 4 && rank <= TOP_N) return 50;
  return 0;
}

/* ---------------- dates (all plain YYYY-MM-DD, no timezone maths after this) ---------------- */

function pad(n) { return String(n).padStart(2, '0'); }

function dateParts(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function isDateString(s) { return dateParts(s) !== null; }

function utcMs(s) { const p = dateParts(s); return Date.UTC(p[0], p[1] - 1, p[2]); }

function dateFromMs(ms) {
  const d = new Date(ms);
  return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
}

function addDays(s, n) { return dateFromMs(utcMs(s) + n * 86400000); }

// 0 = Sunday ... 6 = Saturday
function weekdayOf(s) { return new Date(utcMs(s)).getUTCDay(); }

function isSaturday(s) { return weekdayOf(s) === 6; }

// The Saturday that starts the week holding this date (same rule as the app).
function weekKeyOf(s) { return addDays(s, -((weekdayOf(s) + 1) % 7)); }

// Today's date in Cairo, whatever timezone the runner is in.
function cairoToday(now) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const parts = fmt.formatToParts(now || new Date());
  const get = (t) => { const p = parts.find((x) => x.type === t); return p ? p.value : ''; };
  const s = get('year') + '-' + get('month') + '-' + get('day');
  return isDateString(s) ? s : null;
}

// The most recent week that has finished. A week starting on K ends at K+7,
// so the closed week is the one holding "today minus 7 days".
function lastClosedWeekKey(now) {
  const today = cairoToday(now);
  if (!today) throw new Error('could not work out the date in Cairo');
  return weekKeyOf(addDays(today, -7));
}

/* ---------------- ranking ---------------- */

function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }

/**
 * entries: [{ uid, uni, year, score }]
 * returns { winners: [{uid, uni, year, score, rank, amount}], batches: [...], zeroSkipped }
 */
function pickWinners(entries) {
  const groups = new Map();
  let zeroSkipped = 0;

  for (const e of entries) {
    const score = num(e.score);
    if (score <= 0) { zeroSkipped++; continue; }           // a 0 never wins a prize
    const key = JSON.stringify([String(e.uni), String(e.year)]);
    let g = groups.get(key);
    if (!g) { g = { uni: String(e.uni), year: String(e.year), list: [] }; groups.set(key, g); }
    g.list.push({ uid: String(e.uid), score });
  }

  const winners = [];
  const batches = [];

  for (const g of groups.values()) {
    // score first; on a tie the smaller uid goes first, so two runs always agree
    g.list.sort((a, b) => (b.score - a.score) || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0));
    const top = g.list.slice(0, TOP_N);
    batches.push({ uni: g.uni, year: g.year, eligible: g.list.length, winners: top.length });
    top.forEach((e, i) => {
      const rank = i + 1;
      winners.push({ uid: e.uid, uni: g.uni, year: g.year, score: e.score, rank, amount: amountForRank(rank) });
    });
  }

  batches.sort((a, b) => (a.uni + '|' + a.year).localeCompare(b.uni + '|' + b.year));
  return { winners, batches, zeroSkipped };
}

/* ---------------- crediting the wallet ---------------- */

/**
 * Add the prize to the student's wallet with admin rights. Idempotent: a wallet that
 * already carries claims['w' + weekKey] is left alone, so a re-run never pays twice.
 */
async function creditPrize(db, weekKey, w, out, dryRun, log) {
  const uid = w.uid;
  const claimKey = 'w' + weekKey;
  const starsRef = db.collection(STARS_COLLECTION).doc(uid);
  const claimRef = db.collection(CLAIMS_COLLECTION).doc(uid + '_' + weekKey);

  // a fake db in the tests has no transactions: never credit there
  const canRun = typeof db.runTransaction === 'function';

  if (dryRun) {
    const s = await starsRef.get();
    if (!s.exists) { log('dry-run: no stars/' + uid + ', would skip the credit'); return; }
    const c = (s.data && s.data()) || {};
    if ((c.claims || {})[claimKey]) { out.starsAlready += w.amount; return; }
    out.starsWouldWrite += w.amount;
    log('dry-run: would add ' + w.amount + ' to stars/' + uid);
    return;
  }

  if (!canRun) { out.starsAlready += w.amount; return; }

  const admin = require('firebase-admin');
  const fieldValue = admin.firestore.FieldValue;

  try {
    const result = await db.runTransaction(async (tx) => {
      const s = await tx.get(starsRef);
      if (!s.exists) return 'no-wallet';
      const c = (s.data && s.data()) || {};
      if ((c.claims || {})[claimKey]) return 'already';

      const next = Object.assign({}, c);
      next.bonus = (Number(c.bonus) || 0) + w.amount;
      next.claims = Object.assign({}, c.claims || {});
      next.claims[claimKey] = true;
      next.updatedAt = fieldValue.serverTimestamp();

      tx.set(starsRef, next);
      tx.set(claimRef, {
        uid: uid,
        week: weekKey,
        rank: w.rank,
        amount: w.amount,
        uni: w.uni,
        year: Number(w.year) || 0,
        createdAt: fieldValue.serverTimestamp(),
      });
      return 'credited';
    });

    if (result === 'credited') {
      out.starsWritten += w.amount;
      log('credited stars/' + uid + ' +' + w.amount + ' (' + w.uni + '/' + w.year + ', rank ' + w.rank + ')');
    } else if (result === 'already') {
      out.starsAlready += w.amount;
      log('stars/' + uid + ' already has ' + claimKey + ', not credited again');
    } else {
      // a winner with no wallet yet: nothing to credit, and nothing broken. Not a failure.
      out.noWallet++;
      log('skipped stars/' + uid + ': no wallet yet, so there is nothing to credit');
    }
  } catch (err) {
    out.failed.push(uid + ' credit: ' + ((err && err.message) || String(err)));
  }
}

/* ---------------- the job ---------------- */

// a week must be a Saturday that has already finished
function validateWeek(weekKey, now) {
  if (!isDateString(weekKey)) {
    throw new Error('the week must look like 2026-11-28, got "' + weekKey + '"');
  }
  if (!isSaturday(weekKey)) {
    throw new Error('the week must be a Saturday (the day the week starts), ' + weekKey + ' is a ' + DAY_NAMES[weekdayOf(weekKey)]);
  }
  const last = lastClosedWeekKey(now);
  if (weekKey > last) {
    throw new Error('the week starting ' + weekKey + ' has not finished yet; the last finished week is ' + last);
  }
}

/**
 * run({ db, weekKey, dryRun, now, log })
 * db is a Firestore instance (or a fake one in the tests).
 */
async function run({ db, weekKey, dryRun = false, now, log = () => {} }) {
  validateWeek(weekKey, now);

  const snap = await db.collection(WEEKS_COLLECTION).doc(weekKey).collection('entries').get();
  const entries = [];
  let missingBatch = 0;
  snap.forEach((doc) => {
    const d = (doc.data && doc.data()) || {};
    if (d.uni == null || d.year == null) missingBatch++;
    entries.push({
      uid: doc.id,
      uni: d.uni == null ? 'cu' : d.uni,     // 'cu' is the app's own default (uniId())
      year: d.year == null ? 0 : d.year,
      score: d.score,
    });
  });

  const picked = pickWinners(entries);

  const out = {
    week: weekKey,
    dryRun,
    entriesRead: entries.length,
    missingBatch,
    zeroSkipped: picked.zeroSkipped,
    noWallet: 0,
    batches: picked.batches,
    winners: picked.winners.length,
    written: 0,
    wouldWrite: 0,
    alreadyHad: 0,
    starsWritten: 0,
    starsWouldWrite: 0,
    starsAlready: 0,
    failed: [],
  };

  for (const w of picked.winners) {
    const id = weekKey + '_' + w.uid;
    const ref = db.collection(PRIZE_COLLECTION).doc(id);
    const current = await ref.get();
    let prizeIsThere = current.exists;

    if (prizeIsThere) {
      out.alreadyHad++;
    } else if (dryRun) {
      out.wouldWrite++;
      log('dry-run: would create prizes/' + id + ' {amount:' + w.amount + ', rank:' + w.rank + '} (' + w.uni + '/' + w.year + ', score ' + w.score + ')');
    } else {
      try {
        // create() fails instead of overwriting, so two runs at once still cannot clash
        await ref.create({ amount: w.amount, rank: w.rank });
        out.written++;
        prizeIsThere = true;
        log('created prizes/' + id + ' {amount:' + w.amount + ', rank:' + w.rank + '} (' + w.uni + '/' + w.year + ', score ' + w.score + ')');
      } catch (err) {
        const code = err && err.code;
        if (code === 6 || code === 'already-exists' || code === 'ALREADY_EXISTS') { out.alreadyHad++; prizeIsThere = true; }
        else out.failed.push(id + ': ' + ((err && err.message) || String(err)));
      }
    }

    // the prize doc is the record; the wallet is where the points actually land
    if (prizeIsThere) await creditPrize(db, weekKey, w, out, dryRun, log);
  }

  return out;
}

/* ---------------- output ---------------- */

function printSummary(o) {
  const lines = [];
  lines.push('');
  lines.push('=== Weekly prizes ' + o.week + (o.dryRun ? ' (dry run, nothing was written)' : '') + ' ===');
  lines.push('entries read: ' + o.entriesRead + (o.missingBatch ? ' (' + o.missingBatch + ' with no uni/year, counted as cu/0)' : ''));
  lines.push('entries with score 0, not eligible: ' + o.zeroSkipped);
  lines.push('batches (uni/year): ' + o.batches.length);
  for (const b of o.batches) lines.push('  ' + b.uni + '/' + b.year + ': ' + b.eligible + ' eligible, ' + b.winners + (b.winners === 1 ? ' winner' : ' winners'));
  lines.push('winners: ' + o.winners);
  lines.push(o.dryRun ? 'would write: ' + o.wouldWrite + ' prize docs, ' + o.starsWouldWrite + ' stars' : 'prizes written: ' + o.written + ' prize docs, ' + o.starsWritten + ' stars');
  lines.push('skipped, prize already existed: ' + o.alreadyHad + (o.alreadyHad ? ' (' + o.starsAlready + ' stars)' : ''));
  if (o.noWallet) lines.push('skipped, winner has no wallet yet: ' + o.noWallet);
  if (o.failed.length) {
    lines.push('FAILED: ' + o.failed.length);
    for (const f of o.failed) lines.push('  ' + f);
  }
  console.log(lines.join('\n'));
}

/* ---------------- command line ---------------- */

const USAGE = [
  'node scripts/weekly-prizes.cjs [--week YYYY-MM-DD] [--dry-run]',
  '',
  '  --week      the Saturday that starts the week (default: the week that just closed)',
  '  --dry-run   print what would be written and write nothing',
  '',
  'Reads the service account JSON from FIREBASE_SERVICE_ACCOUNT.',
].join('\n');

function parseArgs(argv) {
  const out = { week: '', dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--week') out.week = String(argv[++i] || '');
    else if (a.indexOf('--week=') === 0) out.week = a.slice('--week='.length);
    else if (a === '--dry-run' || a === '--dry') out.dryRun = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else throw new Error('unknown argument: ' + a);
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(USAGE); return 0; }

  const weekKey = String(args.week || '').trim() || lastClosedWeekKey();

  // fail on a bad week before touching Firebase or the secret
  try {
    validateWeek(weekKey);
  } catch (e) {
    console.error((e && e.message) || String(e));
    return 2;
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) {
    console.error('FIREBASE_SERVICE_ACCOUNT is empty. Add the service account JSON as a repository secret named FIREBASE_SERVICE_ACCOUNT.');
    return 2;
  }

  let creds;
  try {
    creds = JSON.parse(raw);
  } catch (e) {
    console.error('FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the whole service account .json file, including the outer braces.');
    return 2;
  }
  if (!creds.project_id || !creds.client_email || !creds.private_key) {
    console.error('The service account JSON is missing project_id, client_email or private_key.');
    return 2;
  }

  const admin = require('firebase-admin');
  if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(creds) });

  console.log('project: ' + creds.project_id);
  console.log('week: ' + weekKey + (args.dryRun ? ' (dry run)' : ''));

  const out = await run({ db: admin.firestore(), weekKey, dryRun: args.dryRun, log: (m) => console.log(m) });
  printSummary(out);

  return out.failed.length ? 1 : 0;
}

if (require.main === module) {
  main()
    .then((code) => { process.exitCode = code; })
    .catch((err) => { console.error((err && err.message) || String(err)); process.exitCode = 1; });
}

module.exports = {
  TOP_N,
  amountForRank,
  pickWinners,
  run,
  validateWeek,
  printSummary,
  weekKeyOf,
  lastClosedWeekKey,
  cairoToday,
  isSaturday,
  weekdayOf,
  addDays,
};
