# سِنّي · Senny

**A free study planner for dental students, built by a dental student.**
**مخطط مذاكرة مجاني لطلبة طب الأسنان، معمول بإيد طالب طب أسنان.**

- Live app: https://adsadek9-star.github.io/app/
- Question bank: https://adsadek9-star.github.io/senny.qbank/
- Instagram: [@senny.app](https://instagram.com/senny.app)
- Contact: sennyapp.eg@gmail.com
- Current release: **v57.79** (`VERSION = 'dsp-v57-79'` in `sw.js`)

> سِنّي is an independent student project. It is not an official site of any university or faculty, and it is not connected to Cairo University or any other institution.

---

## What it is

سِنّي puts a dental student's week in one place: the lectures, the exams, the daily plan, the focus sessions, and the notes and drawings that go with them. It runs in the browser, installs on a phone like an app, works offline, and is free.

It started in November 2026 as a planner for the second-year batch at Kasr Al Ainy (Cairo University) and is now open to any dental faculty and any year.

## Who it is for

Dental students, mainly in Egypt. It ships with Cairo University subject lists for years 1 to 5; students from other faculties pick "أخرى" and add their own subjects. A year-2 student gets the most out of it today, because that is the year the lecture sheets and the question bank are filled in for.

## What it does today

Six tabs plus a profile: يومي · الجدول · الامتحانات · المواد · الألعاب · الأصدقاء

**Plan**
- **My Day**: a day timeline you fill from your own tasks, or let the app build for you. The plan stays editable, and a task you already added does not come back in the list.
- **Schedule**: a week of seven days (Saturday to Friday), a fixed weekly day off plus dated days off, and a "suggest my week" button that plans the whole week. Subjects carry a 1 to 5 favourite rating that weighs the plan, with exams always first.
- **Exams**: exam dates per subject, more than one per subject (theory, practical, oral), with date and time.
- **Import from a photo**: for a college timetable or an exam schedule, the app writes a ready-made prompt. You paste it with your photo into any AI you already use and paste the answer back. Nothing is uploaded by سِنّي.

**Study**
- **Focus sessions**: a Pomodoro-style timer, an in-app focus lock (two taps to leave), and a "% of the lecture done" log after each session that carries into the next one.
- **Subjects**: a page per subject with lectures, notes, progress, and a place to attach files.
- **Boards (البورد)**: a drawing board per lecture and a free board per subject. Pen, highlighter, eraser, five sizes, undo and redo, mind maps, typed text, images, PDF pages laid out in a grid, lined or dotted or gridded backgrounds, zoom and pan. Boards live on the device only.
- **Translator**: a dental and medical term dictionary inside the board, English to Arabic and back, built from published sources rather than machine translation. Terms with no Arabic source say so.
- **Recap**: a set of slides built from your own numbers (minutes, top subjects, streak, night or morning person) that you can share as an image.

**Together**
- **Friends**: add people by username (up to 30), send cheers, and see the numbers each person chose to share.
- **Leaderboard**: one board per university and year, reset every Saturday at midnight Cairo time, with a name or "anonymous" per student and a top-three podium.
- **Challenges**: one against one or against everyone, first to a target you set.

**Games and progress**
- **Games tab (الألعاب)**: Sudoku with five levels, notes and hints, as a break between sessions.
- A study streak, a consistency heat map, and a "تتبع الأداء" dashboard with focus time, subjects to catch up, a readiness forecast and your best focus hour.
- **Stars**: earned by studying and playing, spent on tooth characters and themes. Cosmetic only, never bought with money.
- **Weekly prizes**: the top ten of each batch get stars credited automatically every Saturday.

**Notifications**
- An optional daily reminder at an hour you pick, sent as a real push notification through Firebase Cloud Messaging. It can mention today's plan, your streak, or an exam that is close and not covered yet. One a day at most, none between midnight and 7am, and it backs off if you stop opening the app.

**Account**
- Email and password, or Google sign-in. Email verification is required for sync.
- Works as a guest, with everything stored on the device and no friends or sync.
- Arabic and English, dark and light, a guided tour, and "delete my account" inside the app.
- A public "أونلاين دلوقتي" counter: a number only, with no names.
- An owner-only numbers page with daily open counts (aggregate, no identifiers).

## Deleting an account

Since v57.70 the button in Profile does the whole job. It asks for the password and re-authenticates, stops every cloud listener on the device so nothing re-creates what it removes, deletes the account's documents (`planner_states`, `friend_stats`, `friendships`, `cheers`, `friend_codes`, `usernames`, `challenge_invites`, `presence`, 14 weeks of `leaderboard_weeks`, then `stars`, `play`, `push`, `bank_states`, `bonus` and 14 weeks of `prize_claims`), deletes the sign-in account itself, checks that it is really gone before saying so, and wipes local storage, IndexedDB and caches on the phone.

If a step that must succeed fails, the account is kept and the app names exactly what stayed behind instead of showing a clean success. What the button removes is what `privacy.html` and `delete-account.html` promise; the two must move together.

## Legal pages

- `privacy.html` and `terms.html`: the full policy and terms, Arabic then English.
- `delete-account.html`: the public page that explains how to delete an account from inside the app or by email. Google Play requires this page to exist, to be reachable without signing in, and to name the app and the developer.
- The in-app privacy sheet shows a short version of the policy and links to all three pages, in both languages. The footer at the bottom of the app links to them too.
- Those links are relative, so they open the copy of each page next to `index.html`, and they need the three pages to be uploaded with the app.

## How it is built

- **One file.** `index.html` is the whole app: markup, styles, and plain JavaScript. No framework, no bundler, no build step. A change is a change to that file.
- **Firebase** (compat SDK 10.14.1, loaded from gstatic): Authentication for email/password, Google sign-in and anonymous guests; Firestore for sync, friends, leaderboards, challenges, stars and presence; Cloud Messaging for the daily notification. Project id `dental-student-planner`.
- **A service worker** (`sw.js`) for offline and install, with two caches: the app shell, whose name changes with every release, and a library cache (pdf.js, tesseract.js and its language data) that never re-downloads.
- **Google Sheets** for lecture and exam data: one sheet per academic year, shared as "anyone with the link can view", read as CSV.
- **GitHub Pages** for hosting, from a public repo. Public on purpose: on the free plan a private repo takes the Pages site down.
- **Two GitHub Actions**: `weekly-prizes` (Saturdays 00:20 Cairo) and `daily-push` (hourly), both using a Firebase service-account secret. This is the only server-side code; the app itself has no backend of its own.
- **Local libraries**: pdf.js to open PDF pages, tesseract.js for OCR on pages that carry no text. Both run on the device.
- **Fonts** from Google Fonts: Cairo, Inter, Manrope.

## Repository layout

```
app/
├── index.html                  the whole app
├── sw.js                       service worker (offline + push)
├── manifest.webmanifest        install metadata
├── sheets.json                 links to the five year sheets
├── senny-glossary.json         translator dictionary
├── senny-glossary.LICENCE.txt  dictionary licence and credits
├── LICENSES.txt                licence evidence for every source used
├── lib/                        pdf.js, tesseract.js, worker, wasm, English data
├── icon-192.png, icon-512.png, icon-512-maskable.png, apple-touch-icon.png
├── privacy.html                privacy policy (AR + EN)
├── terms.html                  terms of use (AR + EN)
├── delete-account.html         public account deletion page (AR + EN)
├── sitemap.xml
├── .github/workflows/          daily-push.yml, weekly-prizes.yml
└── scripts/                    daily-push.mjs, weekly-prizes.cjs
```

## Firestore rules

The rules are **not in this repo**. They are published in the Firebase console (Firestore Database → Rules) and versioned there. What follows is the block the account-deletion button needs, kept here so it is not lost.

Rules are additive: any `allow` that grants a request wins, so this block can be pasted after the existing rules without merging. It only ever grants `delete`, and only on a document whose id is the caller's own uid.

```
// سِنّي: account deletion
function sennySelf(uid) {
  return request.auth != null && request.auth.uid == uid;
}

match /stars/{uid}       { allow delete: if sennySelf(uid); }
match /play/{uid}        { allow delete: if sennySelf(uid); }
match /push/{uid}        { allow delete: if sennySelf(uid); }
match /bank_states/{uid} { allow delete: if sennySelf(uid); }
match /bonus/{uid}       { allow delete: if sennySelf(uid); }

// prize_claims documents are named <uid>_<week>, e.g. 1a2b3c_2026-12-05
match /prize_claims/{claimId} {
  allow delete: if request.auth != null && claimId.split('_')[0] == request.auth.uid;
}
```

Two things this block does on purpose: it does not require a verified email (a guest must still be able to delete its own data, and the app re-authenticates first), and it lets a student delete their own stars wallet at any time, because rules cannot see intent. Stars are cosmetic, so the trade-off is small. Publish the rules in the same release as the app: without them the button still runs, but it will name the documents it could not remove.

## Running it locally

There is nothing to install. Serve the folder over HTTP and open it:

```bash
git clone https://github.com/adsadek9-star/app.git
cd app
python3 -m http.server 8000
# then open http://localhost:8000
```

Two things worth knowing before you do:

1. **A local copy talks to the live project.** The Firebase config in `index.html` points at the real `dental-student-planner` project, and `sheets.json` points at the real sheets. Anything you create locally is real data, and a delete you press locally deletes a real account. To experiment safely, use a throwaway account, or copy the file, swap `FIREBASE_CONFIG` for your own Firebase project, and point `sheets.json` at your own sheet.
2. **The service worker only runs on http or https**, never from `file://`. While working, keep devtools open and use "Update on reload" or unregister the worker, otherwise you will keep seeing an old build.

## Releasing

1. Change `index.html`.
2. Bump `VERSION` in `sw.js`. Nothing else in that file needs touching. Without the bump, phones keep the old build; even with it, an installed app updates after it is fully closed and reopened.
3. If the release changes what Firestore allows, publish the new rules in the console as part of the same release.
4. Upload the files to the repo. WhatsApp will not carry an `.html` file, so the app travels as a `.txt` and gets renamed on the way in.

There is no version number visible inside the app on purpose; the version lives in `sw.js`.

## Data and third parties

Account and sync data sit in Google Firebase. Lecture and exam data come from public Google Sheets. The dictionary is a local file with its own licence and credits (see `LICENSES.txt` and `senny-glossary.LICENCE.txt`). Nothing is sold, there are no ads, and there is no analytics or tracking SDK. `privacy.html` describes exactly what is stored, where, and who can see it.

## Feedback

Use the suggestions and problems button in the app footer, the Instagram account, or the email above. Bug reports with the phone model and what you were doing are the most useful ones.

## Copyright

© 2026 Ahmed Sadek (أحمد صادق). All rights reserved.

The سِنّي name, logo, characters and code belong to the project. Please do not copy, republish or resell them, or present them as your own or as an official product of any institution. Sharing the link with classmates is always welcome.
