# سِنّي · Senny

**A free study planner for dental students, built by a dental student.**
**مخطط مذاكرة مجاني لطلبة طب الأسنان، معمول بإيد طالب طب أسنان.**

- Live app: https://adsadek9-star.github.io/app/
- Website (about the app): https://adsadek9-star.github.io/senny/
- Question bank: https://adsadek9-star.github.io/senny.qbank/
- Instagram: [@senny.app](https://instagram.com/senny.app)
- Contact: sennyapp.eg@gmail.com
- Current release: **v58.3** (`VERSION = 'dsp-v58.3'` in `sw.js`)

> سِنّي is an independent student project. It is not an official site of any university or faculty, and it is not connected to Cairo University or any other institution.

The app and the website are two separate addresses: **/app** is the planner students use, **/senny** is the public page that introduces it.

---

## What it is

سِنّي puts a dental student's week in one place: the lectures, the exams, the daily plan, the focus sessions, and the notes and drawings that go with them. It runs in the browser, installs on a phone like an app, works offline, and is free.

It started in November 2026 as a planner for the second-year batch at Kasr Al Ainy (Cairo University) and is now open to any dental faculty and any year.

## Who it is for

Dental students, mainly in Egypt. It ships with Cairo University subject lists for years 1 to 5; students from other faculties pick "أخرى" and add their own subjects. A year-2 student gets the most out of it today, because that is the year the lecture sheets and the question bank are filled in for.

## The first screen

A visitor who is not signed in lands on one page that shows the app itself instead of describing it: five panels that rotate on their own (سِنّي AI, the board, the schedule, focus, achievements) and hold on whichever one is tapped. "اعمل حسابك", "كمّل من غير حساب" and "سجّل دخول" sit at the top and in the middle of the page, and on a laptop the page is two real columns. A student who already has an account never sees this screen.

## The first three minutes

A new student goes through six steps, and every one of them has "بعدين" (later):

0. Before the steps: name, university, year and **section**. The section is the number next to your year in the college sheet; it is typed once here and remembered, so no later screen asks for it again.
1. **Your name in سِنّي**: the username your friends find you by. Claiming it turns friends on.
2. **Your college timetable**: a photo.
3. **Four quick questions**: when you sleep (six fixed hours from then), what else takes time in your day (جيم · كارديو · كورس · شغل · خروج مع أصحابي) with its time, length and days, lunch time, and your workout time and days. **Gym and cardio are the workout**: picking either one hides the separate workout question, and the workout takes that activity's time and days.
4. **Your exam schedule**: a photo.
5. **Your lectures**: if your year has a lecture sheet, its lectures come ready and you just confirm them; if it does not, you type them or dictate them, subject by subject.
6. **Review and finish**: one screen with everything that was gathered, a pencil on each line to change it, and one button that saves the lot.

Nothing is written until a button says so, and nothing a student already has is deleted: the whole run only adds. Someone who set the app up before this release never sees any of it.

## What it does today

Six tabs plus a profile: يومي · الجدول · الامتحانات · المواد · الألعاب · الأصدقاء

**Plan**
- **My Day**: a day timeline you fill from your own tasks, or let the app build for you. The plan stays editable, and a task you already added does not come back in the list. A lecture you will not attend is marked "مش هحضرها" and its hour becomes free time the plan can use. If you are still up after your bedtime, the day's plan is built up to the next bedtime instead of saying there is no time left.
- **Schedule**: a week of seven days (Saturday to Friday), a fixed weekly day off plus dated days off, and a "suggest my week" button that plans the whole week. Subjects carry a 1 to 5 favourite rating that weighs the plan, with exams always first.
- **Exams**: exam dates per subject, more than one per subject (theory, practical, oral), with date and time, and an optional week range ("من أسبوع / لأسبوع") that marks which lectures the exam covers. During exam weeks the plan and the weekly suggestion give those lectures priority, and "in danger" is counted on them alone.
- **Import from a photo**: the college timetable and the exam schedule are read by the app's own AI (below) from a picture, and shown row by row before anything is saved.

**How the timetable photo is read**

The model reads the picture, then the app checks every row itself before it shows you anything:

- **Lectures go in for everyone. Only section rows are filtered to your section.** Section 6 keeps the "(5,6)" rows and drops the rest. When a section row carries a hall code instead of numbers, the group letter is the fallback: group B for sections up to 6, group A for 7 and up.
- **A row the app cannot read is listed, not guessed.** It appears under «الجزء ده مش واضح في الصورة فمش هينزل» with its day and subject, so a squeezed or cut-off cell is visible instead of silently missing. A row with no readable time, no real subject name, or a length under 15 minutes or over 6 hours is treated the same way.
- **Rows with no section written on them are counted** and shown for review before they land.
- **A subject in the timetable you do not have yet is created**, so the exam sheet that comes next has something to match against.
- **Duplicate rows are dropped**, a reversed time is swapped and flagged, and two rows that overlap on the same day are flagged as a clash.
- Nothing is written until you confirm the preview, and a reply that is not the expected shape writes nothing at all.

**Exam names are matched to your subjects**, not to a new subject: the faculty uses two names for one second-year course, so **Oral Biology and Oral Histology are one subject** (an alias in the matcher), and the same goes for a code, an exact name, or a curriculum alias. An exam whose subject cannot be matched asks you to pick it or skip it.

**AI (سِنّي AI)**
- Five features, each with its own daily limit per account, all resetting at midnight: **جدول الكلية من صورة** (1/day), **جدول الامتحانات من صورة** (1/day), **موادك ومحاضراتك** (1/day), **أسبوعك بالكلام** (1/day), **بلان اليوم** (2/day). When a limit is used up the app says so and sends nothing.
- The two photo features send the photo itself to the model, which reads it; the two words features send what you typed or dictated; **بلان اليوم** sends the app's own data for today (fixed blocks, unfinished tasks with their remaining minutes, exam dates and their weeks, bedtime, break settings) and none of your own words.
- Nothing is applied until you confirm the preview, and a reply that is not the expected JSON writes nothing at all - no partial import.
- The model sits behind a Cloudflare Worker of its own (`sennyai.sennyapp-eg.workers.dev`), which holds the Google key as a secret and counts six requests a day per person. No API key is ever in this repo or on the device. A second engine (SovereignEG, text only) exists as a fallback.
- The app never keeps the photos or the words: the only thing stored is the daily usage counter on the device.

**Study**
- **Focus sessions**: a Pomodoro-style timer that keeps counting on the real clock while the app or the phone is closed (capped at the session's own length), an in-app focus lock (two taps to leave), and a "% of the lecture done" log after each session that carries into the next one.
- **Subjects**: a page per subject with lectures, notes, progress, and a place to attach files. A lecture can carry its week number, which is how the app knows whether an exam covers it.
- **Boards (البورد)**: a drawing board per lecture and a free board per subject. Pen, highlighter, eraser, five sizes, undo and redo, mind maps, typed text, images, PDF pages laid out in a grid, lined or dotted or gridded backgrounds, zoom and pan. Boards live on the device only.
- **Translator**: a dental and medical term dictionary inside the board, English to Arabic and back, built from published sources rather than machine translation. Terms with no Arabic source say so.
- **Recap**: a set of slides built from your own numbers (minutes, top subjects, streak, night or morning person) that you can share as an image.
- **شنطة العملي**: an editable checklist of the tools each section needs, with a "جهّز شنطتك" card in My Day before it.
- **تدريب البيت**: every section shows the practice that comes before it ("حل اللوجبوك", and for years 3 to 5 "حل اللوجبوك واتدرب على العملي"), with a done tick and a "next time fix…" line.
- **دور العيادة**: in years 4 and 5 a clinic carries «أنا اللي هشتغل / أنا أسيستنت», and the day shows that role's prep.

**Together**
- **Friends**: add people by username (3 to 16 characters, up to 30 friends), send cheers, and see only the numbers each person chose to share.
- **Leaderboard**: one board per university and year, reset every Saturday at midnight Cairo time, with a name or "anonymous" per student and a top-three podium. A student's equipped ring and tag ride on their row.
- **Invites (دعواتي)**: your invite code is your username. A new account enters it once at sign-up and it counts after that account verifies its email; the page shows your code, the friends you brought and your tickets.
- **Team (فريق سِنّي)**: a public team page, a members-only room (announcements, tasks, the content calendar, an ideas box), and an optional TEAM badge and golden ring.

**Games and progress**
- **Games tab (الألعاب)**: Sudoku with five levels, notes and hints, as a break between sessions.
- **Achievements (الانجازات)**: 36 achievements in 6 categories, each paying its own stars, with a tag and a ring you can equip; finishing a category pays its crown, its ring and 500 stars. Everything done before the update was counted and paid once.
- **Challenges**: weekly (finish 5 of 7) and a daily objective, counted automatically from in-app focus and tasks, with a card in My Day.
- A study streak, a consistency heat map, and a "تتبع الأداء" dashboard with focus time, subjects to catch up, a readiness forecast and your best focus hour, over a period you pick (day, week, month, all). Every weekly figure starts on Saturday at midnight. The numbers behind it are stored on your account.
- **Stars**: earned by studying and playing, spent on tooth characters and themes. Cosmetic only, never bought with money.
- **Store (المتجر)**: tooth characters, themes (including the Arabic calligraphy theme, Arabic-only by design), and bundles, plus a 🎟️ tickets tab for sponsor vouchers. The earned theme «الملتزم» is not for sale: it unlocks after four consecutive weeks of finishing 5 of 7 weekly challenges.
- **Weekly prizes**: the top ten of each batch get stars credited automatically every Saturday.

**Notifications**
- An optional daily reminder at an hour you pick, sent as a real push notification through Firebase Cloud Messaging. It can mention today's plan, your streak, or an exam that is close and not covered yet. One a day at most, none between midnight and 7am, and it backs off if you stop opening the app.

**Account and app**
- Email and password, or Google sign-in. Email verification is required for sync.
- Works as a guest, with everything stored on the device and no friends or sync. Signing in brings the account's data down and leaves the guest copy on the phone; creating an account is the one path that turns guest data into account data.
- Arabic and English, dark and light, a guided tour, and "delete my account" inside the app.
- The laptop layout from 720px wide, a ⛶ fullscreen button in the header on a desktop, and the app remembers the screen you were on when you refresh.
- A public "أونلاين دلوقتي" counter: a number only, with no names.
- An owner-only numbers page with daily open counts (aggregate, no identifiers).

## Deleting an account

Since v57.70 the button in Profile does the whole job. It asks for the password and re-authenticates, stops every cloud listener on the device so nothing re-creates what it removes, deletes the account's documents (`planner_states`, `friend_stats`, `friendships`, `cheers`, `friend_codes`, `usernames`, `challenge_invites`, `presence`, 14 weeks of `leaderboard_weeks`, then `stars`, `play`, `push`, `bank_states`, `bonus` and 14 weeks of `prize_claims`), deletes the sign-in account itself, checks that it is really gone before saying so, and wipes local storage, IndexedDB and caches on the phone.

If a step that must succeed fails, the account is kept and the app names exactly what stayed behind instead of showing a clean success. What the button removes is what `privacy.html` and `delete-account.html` promise; the two must move together.

## Legal pages

- `privacy.html` and `terms.html`: the full policy and terms, Arabic then English, linked from the footer at the bottom of the app.
- `delete-account.html`: the public page that explains how to delete an account from inside the app or by email. Google Play requires this page to exist, to be reachable without signing in, and to name the app and the developer.
- The in-app privacy sheet shows a short version of the policy; the full pages are linked from the footer.

## How it is built

- **Five files, no build step.** `index.html` is the markup and the external tags, `styles.css` is all the CSS, `app.js` is all the app JavaScript, `ai.js` is the AI features, and `sw.js` is the service worker. No framework, no bundler. A change is a change to one of those files.
- **Firebase** (compat SDK 10.14.1, loaded from gstatic): Authentication for email/password, Google sign-in and anonymous guests; Firestore for sync, friends, leaderboards, challenges, stars and presence; Cloud Messaging for the daily notification. Project id `dental-student-planner`.
- **A service worker** (`sw.js`) for offline and install, with two caches: the app shell, whose name changes with every release, and a library cache (pdf.js, tesseract.js and its language data) that never re-downloads.
- **Google Sheets** for lecture and exam data: one sheet per academic year, shared as "anyone with the link can view", read as CSV.
- **GitHub Pages** for hosting, from a public repo. Public on purpose: on the free plan a private repo takes the Pages site down.
- **Two GitHub Actions**: `weekly-prizes` (Saturdays 00:20 Cairo) and `daily-push` (hourly), both using a Firebase service-account secret. This is the only server-side code; the app itself has no backend of its own.
- **A Cloudflare Worker** (`sennyai.sennyapp-eg.workers.dev`) in front of the model, holding the API key as a secret.
- **Local libraries**: pdf.js to open PDF pages, tesseract.js for OCR on pages that carry no text. Both run on the device.
- **Fonts** from Google Fonts: Cairo, Inter, Manrope.

## Repository layout

```
app/
├── index.html                  markup and the external tags only
├── styles.css                  all the app CSS
├── app.js                      all the app JavaScript
├── ai.js                       the five AI features (سِنّي AI)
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

1. **A local copy talks to the live project.** The Firebase config in `app.js` points at the real `dental-student-planner` project, and `sheets.json` points at the real sheets. Anything you create locally is real data, and a delete you press locally deletes a real account. To experiment safely, use a throwaway account, or copy the file, swap `FIREBASE_CONFIG` for your own Firebase project, and point `sheets.json` at your own sheet.
2. **The service worker only runs on http or https**, never from `file://`. While working, keep devtools open and use "Update on reload" or unregister the worker, otherwise you will keep seeing an old build.

## Data and third parties

Account and sync data sit in Google Firebase. Lecture and exam data come from public Google Sheets. The AI features send their request to a Cloudflare Worker (`sennyai.sennyapp-eg.workers.dev`) that passes it to the Google Gemini API; the two photo features send the photo itself, the two words features send the text, and today's plan sends the app's own data for that day. The dictionary is a local file with its own licence and credits (see `LICENSES.txt` and `senny-glossary.LICENCE.txt`). Nothing is sold and there are no ads. Google Analytics counts visits (pages opened, device and browser type, approximate country - no name, no email, no study content). `privacy.html` describes exactly what is stored, what is sent, where, and who can see it.

## Feedback

Use the suggestions and problems button in the app footer, the Instagram account, or the email above. Bug reports with the phone model and what you were doing are the most useful ones.

## Copyright

© 2026 Ahmed Sadek (أحمد صادق). All rights reserved.

The سِنّي name, logo, characters and code belong to the project. Please do not copy, republish or resell them, or present them as your own or as an official product of any institution. Sharing the link with classmates is always welcome.
