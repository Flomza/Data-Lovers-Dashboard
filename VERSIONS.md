# Versions

Newest first.

## 0.2.5
- **Copy preview** (setup step and Settings > Coursework markdown): now built from made-up example assignments and classes, never your own coursework or your school's Canvas address. It shows the whole export: week headings and the line between weeks, group headings, a submitted item, an early deadline moved to the day before, and every piece and style you've turned on. It's kept short: two weeks, two examples each.
- **Formatted preview:** under the raw text, the same export as Obsidian (or another markdown app) shows it, with headings, rules, task checkboxes, links, bold, italic, code and strikethrough.
- **Fixed:** in the Due times step (and Settings), the big gap between "Due earlier than the cutoff" and its choice.

## 0.2.4
- **Setup layout:** only the step number, progress bar and title stay pinned at the top. The explanation scrolls away with the settings, so the settings get most of the panel.
- **Jump between steps:** click any segment of the progress bar.
- **Dates and times:** every setting on the main page (no Advanced section).
- **Coursework list:** a shorter, simpler explanation.
- **Due times:** the main page has only the 11:59 PM warning, what to do with early deadlines, and the cutoff time. Finish-by reminders moved to Advanced.
- **Notifications:** every setting on the main page.
- **Copying and exporting:** main and Advanced swapped. Up front: week headings, grouping, heading style, actual due date, and the preview. Advanced: exactly what each line contains. Each piece now has its description right beside it, here and in Settings.
- **Settings panel:** a choice too wide for its line moves to its own line instead of being cut off. "Page by" now reads simply "Weeks" / "Number of items".

## 0.2.3
- **Pin from search:** assignment results have a pin button. Keyboard: highlight an assignment, press → to reach its pin, Enter to open the choices, then ↑ ↓ and Enter to pick "This week only", "Always the current week", a custom week, or Unpin. ← or Esc steps back. The mouse works too, and the search stays open with your words.
- **Setup covers every setting:** 12 steps. Each page shows its main settings up front, with the rest under a collapsible "Advanced settings for this page" (its open state is kept while you change things). New steps: Notifications, and Class cards and appearance (theme, course pictures, shortcut buttons).
- **Copying and exporting:** the setup step now lets you choose exactly what each copied line contains (pieces, order, style, bullets, links, separator), with an explanation of every piece. "Week headings in the markdown copy" and the grouping options are under Advanced.
- **Copy preview:** shows 3 real lines from your coursework instead of 1, in the setup and in Settings > Coursework markdown.

## 0.2.2
- **First-run setup:** the first time the dashboard opens after installing, the settings panel walks through 11 short steps, each explaining what its settings do:
  1. Welcome, with "Import a settings file" for anyone who used the dashboard before
  2. Term, hidden classes and credits
  3. Grades and GPA (current vs final grade, grading scale, rounding)
  4. Class card titles and teacher names
  5. Dates and times
  6. How the coursework list pages, plus pins
  7. Due times and finish-by reminders
  8. Hover previews
  9. Search, including the `cc` address-bar search
  10. Copying and exporting
  11. Privacy blur
  Nothing is saved until Finish. "Skip the rest" keeps what's been chosen so far. It can be run again from Settings > Backup. People already using the dashboard don't see it.
- **Credits:** a "No credit" tick next to each class's credits (0 credits: left out of GPA).

## 0.2.1
- **New defaults** (new installs; existing installs get them once for every setting still at the old default, while anything changed by hand stays):
  - Teacher names on class cards, all teachers shown.
  - Course title: nickname, with the original name underneath.
  - Dates: month/day/year with `/`, 4-digit year, 12-hour clock, full weekday.
  - Weeks start on Monday.
  - "Finish by" reminder on, 1 day before each deadline.
  - Start searching as soon as you type.
  - Privacy blur hides only grades, GPA, people's names, and feedback scores, grade impact and comments. The other categories are still in Settings > Privacy blur.
- **Week headers:** separate switches for the dashboard (Settings > Coursework list) and the markdown copy (Settings > Coursework markdown), both on by default, with clearer wording about what each one does.
- **Paging by weeks:** Prev / Next now moves one week at a time, even with several weeks per page (the next week comes in at the bottom). "A full page at a time" is still available in Settings > Coursework list.
- **GPA:** shown to 3 decimals, with a choice of rounding normally, down or up (Settings > Grades).
- **Fixed:** the "Due earlier than the cutoff" choices were cut off in Settings. The choice now has its own line, with an explanation of each option.
- **Fixed:** pinned assignments stay in their week when the week's start day changes.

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
