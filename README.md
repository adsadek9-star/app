# سِنّي · Senny

**A free study planner for dental students, built by a dental student.**
**مخطط مذاكرة مجاني لطلبة طب الأسنان، معمول بإيد طالب طب أسنان.**

- Live app: https://adsadek9-star.github.io/app/
- Website (about the app): https://adsadek9-star.github.io/senny/
- Question bank: https://adsadek9-star.github.io/senny.qbank/
- Instagram: [@senny.app](https://instagram.com/senny.app)
- Contact: sennyapp.eg@gmail.com
- Current release: **v59.16** (`VERSION = 'dsp-v59-16'` in `sw.js`)
- The chat with سِنّي landed in **v59.15**; the floating face and the security pass landed in **v59.16**.

> سِنّي is an independent student project. It is not an official site of any university or faculty, and it is not connected to Cairo University or any other institution.

The app and the website are two separate addresses: **/app** is the planner students use, **/senny** is the public page that introduces it.

---

## What it is

سِنّي puts a dental student's week in one place: the lectures, the exams, the daily plan, the focus sessions, and the notes and drawings that go with them. It runs in the browser, installs on a phone like an app, works offline, and is free. Since v59.15 you can also just tell it your day in your own words, and it builds the plan for you to approve.

It started in November 2026 as a planner for the second-year batch at Kasr Al Ainy (Cairo University) and is now open to any dental faculty and any year.

## Who builds it

سِنّي is built by one person: Ahmed Sadek (أحمد صادق), a dental student at Kasr Al Ainy, Cairo University. Not a company, not a team. He builds it by vibe coding: he describes what he wants in plain Arabic, the AI writes the code, and he steers it, tests it, and decides what stays.

That is not the small half of the work. Every feature in this README started as his idea, or was picked by him out of a list he asked for and then cut down. The first screen, the six onboarding steps, the rules the plan follows, the exam weeks, the boards, the games, the store, the chat's «تمام» gate, and the names themselves (سِنّي, سِنّو, شنطة العملي) are his decisions.

He also does the part nobody sees: he installs every build on his own phone and uses it like a student, then comes back with the exact list of what broke (a blank page after reopening a board, a button sitting on top of another, a card with the wrong sentence in it). A version is not finished until he has tried it. He uploads every release to GitHub by hand, and he writes the update posts his batch reads.

So the honest description is this: a real app, used daily, by the one person who built it and who can tell you why every line of it is there.

**بالعربي:** سِنّي معمول بإيد واحد، أحمد صادق، طالب طب أسنان في القصر العيني، جامعة القاهرة. مش شركة ولا فريق. هو بيبني التطبيق بالـ vibe coding: بيوصف اللي عايزه بعربي عادي، والذكاء الاصطناعي بيكتب الكود، وهو بيوجّه وبيجرّب وبيقرر إيه اللي يفضل. وكل ميزة في الـ README ده بدأت فكرة منه، أو هو اللي اختارها من ليستة طلبها ورفض معظمها: الشاشة الأولى، وخطوات التسجيل، وقواعد البلاين، وأسابيع الامتحانات، والبوردات، والألعاب، والمتجر، وبوابة «تمام» في الشات، والأسماء نفسها. وبيعمل النص التاني كمان: بينزّل كل نسخة على موبايله ويستخدمها كطالب، ويرجع بقايمة بالمشاكل بالظبط، والنسخة مش بتخلص غير لما يجرّبها. وبيرفع كل إصدار على GitHub بإيده، وبيكتب بوستات التحديث اللي دفعتة بتقراها.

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

## The chat: سِنّي بيكلمك

Since v59.15 the app has one place to talk to سِنّي: a chat that takes what the student has today in their own words, and turns it into a day.

- **One door.** The card at the top of My Day is a small card now (60px: the face, one line, a chevron). «اقترح جدول تلقائي», «اقترح جدول الأسبوع», and the سِنّي buttons in the Schedule tab all open the chat with the question already typed in the box. The old sheets did not disappear: the chat's tools menu (⋮) opens them.
- **The floating face.** A round 58px button with سِنّي's face sits over every screen (يومي · الجدول · الامتحانات · المواد · الألعاب · الأصدقاء) and opens the chat when it is tapped. It moves through its expressions slowly, one every 6.5 seconds (here, listening, thinking, and exam soon when an exam is close), stops while the tab is hidden, hides while the chat is open, and takes its colours from the theme. On a phone it sits above the tab bar on one side, opposite the app's own + button, and the page leaves 66px at the bottom so nothing ends up under it.
- **Nothing is applied until «تمام».** The model answers with a list of actions (add, move, delete, lock, an exam, a new subject). They are shown in place and can be edited before they land, and the day is not touched until the student presses «تمام». A block they locked is never moved or deleted: the chat says it is locked and offers something else.
- **What goes with the message.** A small snapshot of the student's own day: the date and time, today's blocks (id, start, end, kind, title, subject, and whether it is locked), their subjects with the tasks still open and each exam date, their next 8 exams with the days left, and the hours that are really free. Nothing about anyone else.
- **The allowance.** 10 units a day: a message is 1, a photo is 2, and 3 photos a day at most. It resets at midnight Cairo time. The meter in the chat header is a display; the Worker counts too, and the Worker is what actually refuses a request.
- **Signed-in only.** The chat is for accounts. A visitor is told to sign in and the request is refused before it reaches a model. There is also a cap of 20 a day per network address, so a signed-out script cannot burn the shared allowance and take the chat offline for everybody.
- **Where it goes.** A photo, and any long or hard Arabic text, go to Google Gemini. Short ordinary text goes to SovereignEG first, and to Gemini if that fails. Both are outside Egypt.
- **What is kept.** The chat history stays on the phone (localStorage, `sn.chat.v1`), not on the server. The one thing on the account is the usage counter, `chat_usage/{uid}`, holding the units used, the photos used and the day.

### The security pass in v59.16

Six holes, closed in one release. The first one was the serious one.

1. **`/chat` requires a valid Firebase token.** The guest path was removed from that route alone, with the 20-a-day cap per IP on top. Without it, anyone could post to the Worker with no account and burn the shared daily allowance for every student.
2. **The body is checked before it is read.** A `Content-Length` over 1.5 MB is refused with a 413 without loading the body at all. The Worker also forces `maxOutputTokens` to 1400 whatever the caller asks for, and puts a 45 second AbortController timeout on the Gemini call.
3. **One image, whatever shape the request has.** Every part of every content entry is scanned for an image, at most one image is accepted per message, and it is charged as a photo.
4. **Plan blocks carry real ids**, so a late «تمام» cannot land on a different block from the one the student saw.
5. **A Content-Security-Policy** in `index.html`, naming self, gstatic, googletagmanager and the fonts, with no inline script. The two scripts that used to sit inline became `gtag-init.js` and `shell.js`. What it still allows: `style-src 'unsafe-inline'` (the app sets style attributes), `'wasm-unsafe-eval'` for tesseract and pdf.js, and `data:` and `blob:` for images and media.
6. **The small ones.** The photo preview `src` is escaped, the `X-Senny-Chat-Key` header is gone from responses, localhost origins are off in production, and the snapshot sends the student's real upcoming exams instead of an empty array.

## What it does today

Six tabs plus a profile: يومي · الجدول · الامتحانات · المواد · الألعاب · الأصدقاء. A round سِنّي button floats over all six, and the chat it opens is the shortest way to do most of what is below.

**Plan**
- **My Day**: a day timeline you fill from your own tasks, or let the app build for you. The plan stays editable, and a task you already added does not come back in the list. A lecture you will not attend is marked "مش هحضرها" and its hour becomes free time the plan can use. If you are still up after your bedtime, the day's plan is built up to the next bedtime instead of saying there is no time left.
- **Schedule**: a week of seven days (Saturday to Friday), a fixed weekly day off plus dated days off, and «خطّط الأسبوع»: pick the subjects and tick the lectures you want in the week, and the AI lays the week out from today to its end with breaks and rest. It shares the plan allowance with the day plan, two a day between them; when that is used up the app says so and the week is yours to arrange. Subjects carry a 1 to 5 favourite rating that weighs the plan, with exams always first.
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
- The chat above is the front door now. Behind its tools menu (⋮) sit the five original flows, each with its own daily limit per account, all resetting at midnight: **جدول الكلية من صورة** (1/day), **جدول الامتحانات من صورة** (1/day), **موادك ومحاضراتك** (1/day), **أسبوعك بالكلام** (1/day), **بلان اليوم** (2/day). When a limit is used up the app says so and sends nothing.
- **بلان اليوم** and **خطّط الأسبوع** are the plan tier: each opens with a picker, the subjects and the lectures you want in it, and the two share the two-a-day allowance. The plan is built from your nearest exam, your favourite subjects, what you need to catch up and your performance, and nothing it writes lands in sleep, on a fixed lecture or section, or on a block that is already there.
- The two photo features send the photo itself to the model, which reads it; the two words features send what you typed or dictated; the two plan features send the app's own data for the day or the week (fixed blocks, unfinished tasks with their remaining minutes, exam dates and their weeks, bedtime, break settings) plus the lectures you ticked, and none of your own words.
- Nothing is applied until you confirm the preview, and a reply that is not the expected JSON writes nothing at all - no partial import.
- The model sits behind a Cloudflare Worker of its own (`sennyai.sennyapp-eg.workers.dev`), which holds the Google key as a secret and counts six requests a day per person. No API key is ever in this repo or on the device. A second engine (SovereignEG, text only) exists as a fallback.
- The five flows keep nothing: no photo and no typed words stay on the device. The chat is the one exception and it stays on the phone: its history is saved locally, and the account holds only the usage counter.

**Study**
- **Focus sessions**: a Pomodoro-style timer that keeps counting on the real clock while the app or the phone is closed (capped at the session's own length), an in-app focus lock (two taps to leave), and a "% of the lecture done" log after each session that carries into the next one.
- **Subjects**: a page per subject with lectures, notes, progress, and a place to attach files. A lecture can carry its week number, which is how the app knows whether an exam covers it.
- **Review (مراجعة)**: under «بريك» in My Day, «مراجعة» takes a subject, then one of the lectures you have already finished (each one shows how many times it has been reviewed), and the review drops into your day as a block with the same lengths and the same «↑ قدّمها / ↓ أخّرها» as a task block. In My Day it reads «مراجعة ↻» with «↻ ابدأ المراجعة» and «↻ راجعتها ×N»: the session is 25 or 50 minutes, chosen on its own and separate from the block's length, and «راجعتها» counts a full task, with its 10 points, the leaderboard, the streak, the challenges and the shared five-task daily limit. Every finished lecture on its subject page carries a ↻ counter, and a review pays points once every two weeks per lecture.
- **Boards (البورد)**: a drawing board per lecture and a free board per subject. Pen, highlighter, eraser, five sizes, undo and redo, mind maps, typed text, images, PDF pages laid out in a grid, lined or dotted or gridded backgrounds, zoom and pan. Boards live on the device only.
- **Video on a board**: the ▶ button in the board header takes a link, and the video drops onto the board as a card of its own: move it, resize it, play it in place, and draw over it while it plays. YouTube, Telegram, Vimeo, Dailymotion, Facebook, TikTok and direct video files. Only the link and where it sits are saved, never the video, and a video whose owner has turned embedding off says so instead of playing.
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
- **حرب التسوس**: a tooth-defence game in its own file (`senny-game.html`), with waves of monsters and bosses, a monster log («سجل الوحوش»), one-finger charging and keyboard keys on a laptop. It follows the app's language.
- **Achievements (الانجازات)**: 36 achievements in 6 categories, each paying its own stars, with a tag and a ring you can equip; finishing a category pays its crown, its ring and 500 stars. Everything done before the update was counted and paid once.
- **Challenges**: weekly (finish 5 of 7) and a daily objective, counted automatically from in-app focus and tasks, with a card in My Day.
- A study streak, a consistency heat map, and a "تتبع الأداء" dashboard with focus time, subjects to catch up, a readiness forecast and your best focus hour, over a period you pick (day, week, month, all). Every weekly figure starts on Saturday at midnight. The numbers behind it are stored on your account.
- **Stars**: earned by studying and playing, spent on tooth characters and themes. Cosmetic only, never bought with money.
- **Store (المتجر)**: tooth characters, themes (including the Arabic calligraphy theme, Arabic-only by design), and bundles, plus a 🎟️ tickets tab for sponsor vouchers. The earned theme «الملتزم» is not for sale: it unlocks after four consecutive weeks of finishing 5 of 7 weekly challenges.
- **Seasonal set**: «كريسماس سِنّي», a dark navy-and-red theme with falling snow, hanging lights, corner trees and a countdown (1000 stars), «بابا نويل الملكي» (1000), and the two together as a bundle at 1000. A seasonal item someone has bought stays theirs after the season ends.
- **Weekly prizes**: the top ten of each batch get stars credited automatically every Saturday.

## Seasonal releases

A seasonal release is the ordinary app plus one themed set, built on the live version and sold in stars like everything else in the store. What a student buys stays theirs after the season ends.

While a set is new, the owner decides who can see it. In Profile, under «فريق سِنّي», the card «بوابة الإصدارات الموسمية» lists every seasonal item with its kind (ثيم · شخصية · حزمة) and two buttons, «للفريق» and «للكل». «للفريق» shows the item to the team only and hides it from everybody else, with «مخفي عن غير الفريق» under it; «للكل» shows it to everyone. The change reaches apps that are already open through one listener: no new version, no upload, no reload.

The choice is one Firestore document, `config/seasonal`, shaped `gates: { 'theme:xmas': 'team' }`. Every signed-in account reads it, because every store screen has to agree, and only the owner's account writes it. Until the first switch is set the document does not exist and nothing is hidden.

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

Since v57.70 the button in Profile does the whole job. It asks for the password and re-authenticates, stops every cloud listener on the device so nothing re-creates what it removes, deletes the account's documents (`planner_states`, `friend_stats`, `friendships`, `cheers`, `friend_codes`, `usernames`, `challenge_invites`, `presence`, 14 weeks of `leaderboard_weeks`, then `stars`, `play`, `push`, `bank_states`, `bonus`, `game` and 14 weeks of `prize_claims`), deletes the sign-in account itself, checks that it is really gone before saying so, and wipes local storage, IndexedDB and caches on the phone.

If a step that must succeed fails, the account is kept and the app names exactly what stayed behind instead of showing a clean success. What the button removes is what `privacy.html` and `delete-account.html` promise; the two must move together.

## Legal pages

- `privacy.html` and `terms.html`: the full policy and terms, Arabic then English, linked from the footer at the bottom of the app.
- `delete-account.html`: the public page that explains how to delete an account from inside the app or by email. Google Play requires this page to exist, to be reachable without signing in, and to name the app and the developer.
- The in-app privacy sheet shows a short version of the policy; the full pages are linked from the footer.

## How it is built

- **No build step.** Plain files, uploaded exactly as they are: `index.html` (markup and external tags), `styles.css` (all the CSS), `app.js` (all the app JavaScript), `ai.js` (the five AI flows, plus the chat's prompt and the code that validates its answer), `chat.js` (the chat screen), `senny-avatar.js` (the face and its expressions), `shell.js` (the scrolling shell), `gtag-init.js` (analytics), `senny-game.html` (the tooth-decay game), and `sw.js` (the service worker). No framework, no bundler, no npm. A change is a change to one of those files.
- **Firebase** (compat SDK 10.14.1, loaded from gstatic): Authentication for email/password, Google sign-in and anonymous guests; Firestore for sync, friends, leaderboards, challenges, stars and presence; Cloud Messaging for the daily notification. Project id `dental-student-planner`.
- **A service worker** (`sw.js`) for offline and install, with two caches: the app shell, whose name changes with every release, and a library cache (pdf.js, tesseract.js and its language data) that never re-downloads.
- **Google Sheets** for lecture and exam data: one sheet per academic year, shared as "anyone with the link can view", read as CSV.
- **GitHub Pages** for hosting, from a public repo. Public on purpose: on the free plan a private repo takes the Pages site down.
- **Two GitHub Actions**: `weekly-prizes` (Saturdays 00:20 Cairo) and `daily-push` (hourly), both using a Firebase service-account secret. This is the only server-side code; the app itself has no backend of its own.
- **A Cloudflare Worker** (`sennyai.sennyapp-eg.workers.dev`) in front of the model, holding the API key as a secret, checking the Firebase token, and counting each account's allowance.
- **A Content-Security-Policy** in `index.html` that names every origin the app may talk to, so a script injected into the page cannot reach anywhere else.
- **Local libraries**: pdf.js to open PDF pages, tesseract.js for OCR on pages that carry no text. Both run on the device.
- **Fonts** from Google Fonts: Cairo, Inter, Manrope.

## Repository layout

```
app/
├── index.html                  markup and the external tags only
├── styles.css                  all the app CSS
├── app.js                      all the app JavaScript
├── ai.js                       the five AI flows, the chat prompt and its validator
├── chat.js                     the chat screen (سِنّي بيكلمك)
├── senny-avatar.js             سِنّي's face and its expressions
├── shell.js                    the scrolling shell (was inline in index.html)
├── gtag-init.js                Google Analytics setup (was inline in index.html)
├── senny-game.html             حرب التسوس, the tooth-decay game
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

The chat adds one path. The message, and the photo if there is one, go to the model provider together with a small snapshot of the student's own day (blocks, subjects, next exams, free hours) and nothing about anyone else. Short text goes to SovereignEG (`backend.sovereigneg.com`) first, and long or hard Arabic text and every photo go to Google Gemini. Both are outside Egypt. The chat history stays on the device; the account keeps only a usage counter (`chat_usage/{uid}`: units used, photos used, the day), which resets at midnight Cairo time.

Account and sync data sit in Google Firebase. Lecture and exam data come from public Google Sheets. The AI features send their request to a Cloudflare Worker (`sennyai.sennyapp-eg.workers.dev`) that passes it to the Google Gemini API; the two photo features send the photo itself, the two words features send the text, and the two plan features send the app's own data for that day or that week. The dictionary is a local file with its own licence and credits (see `LICENSES.txt` and `senny-glossary.LICENCE.txt`). Nothing is sold and there are no ads. Google Analytics counts visits (pages opened, device and browser type, approximate country - no name, no email, no study content). A video on a board is embedded from the site its link points at, so that site sees the request; the video itself is never stored. `privacy.html` describes exactly what is stored, what is sent, where, and who can see it.

## Feedback

Use the suggestions and problems button in the app footer, the Instagram account, or the email above. Bug reports with the phone model and what you were doing are the most useful ones.

## Copyright

© 2026 Ahmed Sadek (أحمد صادق). All rights reserved.

The سِنّي name, logo, characters and code belong to the project. Please do not copy, republish or resell them, or present them as your own or as an official product of any institution. Sharing the link with classmates is always welcome.

