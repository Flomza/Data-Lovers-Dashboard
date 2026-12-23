# Versions

Newest first.

## 0.2.0 - 2026-12-22 - First public release
First public version of **Data Lovers Dashboard**, an unofficial dashboard that replaces the Canvas LMS home page at `<school>.instructure.com`.

- **Class cards:** current or final grade with the letter from your own grading scale (custom scales per class), credits, nicknames that sync with Canvas, optional teacher names, shortcut links to course pages, and reordering or hiding classes.
- **GPA:** term and all-time GPA with editable credits; classes with 0 credits are left out.
- **Coursework planner:**
  - Week-by-week list that opens on the current week, with a "This week" button.
  - Filters for not submitted, missing and submitted; sorting by due date, % of grade or title.
  - Warnings for unusual due times, and optional "finish by" times a set number of hours or days before each deadline.
  - Pins: this week only, always the current week, or any week of the term.
  - Hover previews with the assignment's details and instructions.
- **Notifications:** announcements, grade feedback (score, weight, grade impact and regrades) and inbox messages together, with paging and hover previews. Reading inbox threads never marks them as read.
- **Exports:** customisable markdown, CSV for Excel or Sheets, and a settings backup you can restore.
- **Search:** one box for classes, course pages, assignments and notifications, usable from the keyboard alone. In the address bar, type `cc`, a space, then your words.
- **Privacy mode:** blur or replace grades, names, messages and more for screen sharing, with hover to reveal.
- **Fast start:** the last load is kept locally and shown instantly, then refreshed from Canvas.
- **Runs only on the Canvas home page**, never on quizzes or course pages. The classic dashboard is always at `/?classic=1`.
- **Packaging:** `build.ps1` builds the Chrome and Firefox store zips.
