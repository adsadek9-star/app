# سِنّي | Senny

**A free study planner for dental students.**
**مخطط مذاكرة مجاني لطلبة طب الأسنان.**

Live app: https://adsadek9-star.github.io/app
Instagram: [@senny.app](https://instagram.com/senny.app)

> Senny is an independent student project. It is not an official site of any university or faculty.

---

## What is Senny?

Senny helps dental students organize lectures, exams and daily study in one place. It started as a planner for Kasr Al Ainy (Cairo University) dentistry students and is now open to other universities and years.

It runs in the browser, installs on a phone like an app (PWA), and is free to use.

## Features

- **My Day**: a daily timeline you fill from your subject tasks, with a button that builds a plan for you. You can edit the plan afterwards.
- **Weekly plan and Exams**: track exam dates and add your own exams or quizzes.
- **Subjects**: each subject has its own page with lectures, notes and progress.
- **Focus mode**: a Pomodoro-style timer for study sessions.
- **Progress**: study streak, consistency heat map and a progress dashboard.
- **Friends and leaderboard**: add friends by username, weekly leaderboard that resets every Saturday, and "Let's challenge" (1v1 or against everyone).
- **Stars and Store**: earn stars by studying and spend them on tooth characters. Stars are for cosmetics only.
- **Games**: a Sudoku break between study sessions.
- **Arabic and English**, dark and light mode.
- **Accounts**: email verification, privacy page, and account deletion from inside the app.

## Tech

- A single-file web app (`index.html`) plus `manifest.webmanifest`, `sw.js` (offline and install support) and icons.
- Hosted on **GitHub Pages**.
- Accounts and sync with **Firebase** (Authentication and Firestore).
- Lecture and exam data is read from public Google Sheets, one per academic year.

## Run locally

No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Contributing and feedback

Suggestions and bug reports are welcome. Use the feedback button inside the app footer, or open an issue on this repository.

## Copyright

© 2026 Ahmed Sadek (أحمد صادق). All rights reserved.
The Senny name, logo and characters are part of the project's identity. Please do not copy or republish them as your own.
