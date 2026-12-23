# Data Lovers Dashboard

_This README is written by AI until I have time to rewrite it myself. The whole extension, including the privacy policy, is AI generated. The privacy policy was read over and corrected._

An unofficial browser extension that replaces the Canvas LMS home page (`https://<school>.instructure.com/`) with a faster, data-rich dashboard: grades and GPA, how each grade moved your course grade, a week-by-week coursework planner, announcements, feedback and inbox in one place, plus markdown and CSV exports.

Not affiliated with, endorsed by or sponsored by Instructure, Inc. "Canvas" is a trademark of its owner and is used here only to describe what the extension works with.

## Features
- **Class cards:** current or final grade with the letter from your own grading scale (custom scales per class), credits, nicknames that sync with Canvas, optional teacher names, and shortcut links to course pages. Classes can be reordered or hidden.
- **GPA:** term and all-time GPA with editable credits.
- **Coursework planner:** week-by-week list that opens on the current week, filters (not submitted, missing, submitted), sorting, warnings for unusual due times, optional "finish by" times, pins (this week, always the current week, or any week of the term), and hover previews with the assignment's details and instructions.
- **Notifications:** announcements, grade feedback (score, weight, grade impact, regrades) and inbox messages together, with paging and hover previews.
- **Exports:** customizable markdown, CSV for Excel or Sheets, and a settings backup you can restore.
- **Search:** one box for classes, course pages, assignments and notifications. In the browser's address bar, type `cc`, a space, then your words.
- **Privacy mode:** blur or replace grades, names, messages and more for screen sharing, with hover to reveal.
- **Runs only on the dashboard page.** It never runs on quizzes or course pages. The classic Canvas dashboard is always at `/?classic=1`.

## Privacy
The extension has no servers, analytics or third-party services. Everything it shows comes from your own Canvas site using your existing sign-in, and everything it keeps (settings and a saved copy of your last dashboard, for a fast start) stays in your browser's local extension storage. The only thing it ever writes to Canvas is a course nickname, when you change one yourself. See `PRIVACY.md` for the full privacy policy.

The first time the dashboard opens, a short setup walks through the most important settings (credits, grading scale, titles, dates, coursework paging, due times and privacy blur). It can be run again from Settings > Backup.

## Install from source
**Chrome / Edge:** open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick this folder.

**Firefox (testing):** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick `dist/firefox/manifest.json` after running the build (below). Temporary add-ons are removed when Firefox restarts.

Then sign in to Canvas and open your school's Canvas home page.

Only Canvas sites at `*.instructure.com` are supported. Schools that use their own domain for Canvas (for example `canvas.school.edu`) are not covered yet.

## Building the store packages
On Windows, run in PowerShell from this folder:

```
powershell -ExecutionPolicy Bypass -File build.ps1
```

This creates `dist/data-lovers-dashboard-chrome-<version>.zip` and `dist/data-lovers-dashboard-firefox-<version>.zip`. The Firefox package gets a few Firefox-only manifest keys (a background script entry, the add-on ID and the data-collection declaration). The Chrome package uses `manifest.json` as is. `dist/` is not committed.

After editing any file, reload the extension (`chrome://extensions`, reload icon) and refresh Canvas.

## Code layout
Plain scripts, no build step needed to run. They share one scope and load in the order listed in `manifest.json`:

| File | What it holds |
| --- | --- |
| `ccd-01-core.js` | settings, defaults, storage, saved copy of the last load |
| `ccd-02-privacy.js` | helpers, dates, Canvas API calls, privacy blur |
| `ccd-03-state.js` | live state |
| `ccd-04-load.js` | data loading (courses, coursework, notifications) |
| `ccd-05-render.js` | GPA and class cards |
| `ccd-06-notifications.js` | notification lists and hover previews |
| `ccd-07-coursework.js` | coursework: weeks, filters, pins, paging |
| `ccd-08-drawer.js` | settings panel and main render |
| `ccd-09-exports.js` | markdown, CSV and settings backup |
| `ccd-10-search.js` | dashboard search |
| `ccd-11-events.js` | click, change and keyboard handlers |
| `ccd-12-boot.js` | start-up |
| `background.js` | the `cc` address-bar search |
| `dashboard.css` | all styling |

A new script file must also be added to `manifest.json`. `build.ps1` packages every `ccd-*.js` file, `background.js`, `dashboard.css` and `icons/*.png` automatically. Release notes are in `VERSIONS.md`.
