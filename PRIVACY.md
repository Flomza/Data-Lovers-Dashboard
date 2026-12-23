# Privacy Policy - Data Lovers Dashboard

**Effective date:** December 22, 2026

Data Lovers Dashboard ("the extension") is an unofficial browser extension that replaces the home page of a Canvas LMS site with a dashboard. This policy explains what data the extension uses, where that data goes, and what control you have over it.

**In short:** the extension has no servers, analytics, advertising or tracking. Your data stays between your browser and your own Canvas site, and the developer never receives any of it.

## What data the extension accesses
When you open your Canvas home page (`https://<school>.instructure.com/`), the extension reads the following from your own Canvas account, using the sign-in you already have:

- your courses, grades, grading information and course navigation links;
- your assignments, submissions, scores and instructor comments;
- announcements from your courses;
- your inbox conversations, including sender and recipient names;
- teacher names, course colors and course nicknames.

It runs only on the Canvas home page. It does not run on quizzes, course pages or any other website.

## How the data is used
The data is used only to provide the extension's features: class cards, GPA, the coursework planner, notifications, search, and exports. It is not used for advertising, profiling, credit or lending decisions, or anything unrelated to these features.

## Who the data is shared with
No one. The extension does not send your data to the developer or to any third party.

Its only network requests go to your own Canvas site:
- **Reading:** it requests the data listed above.
- **Writing:** the one change it can make is a course nickname, and only when you change it yourself in the extension's settings. To authorize that change, it reads Canvas's security token from your browser, the same way Canvas's own page does. The token is not stored or sent anywhere else.

Course images, and links you click, load from Canvas's own servers, just as they do on Canvas itself.

## What is stored, and where
The extension stores data only in your browser, on your computer:

- your settings (for example credits, grading scales, pinned assignments, hidden classes and privacy-blur choices);
- a copy of your last dashboard load (classes and grades, coursework, announcements, feedback and inbox previews), so the dashboard can appear instantly on your next visit. It is replaced on each load;
- a history of assignment scores, used to detect regrades;
- each course's navigation links, refreshed weekly;
- a list of class, page, assignment and notification titles and links, plus your Canvas site's address, used by the `cc` address-bar search;
- on the Canvas site itself, the notifications you dismissed and a first-run marker.

Files you choose to export (markdown, CSV or a settings backup) and text you copy go only where you put them.

## Your choices
- **Remove the data:** uninstalling the extension deletes everything it stored in the extension's storage. The two small entries kept on the Canvas site are removed when you clear that site's data in your browser.
- **Back up your settings:** use Settings > Backup to export or import your settings.
- **Use the classic Canvas dashboard:** it is always available at `/?classic=1`, or you can turn the extension off at any time.

## Children and students
The extension collects no data from anyone, students and minors included. Everything it handles stays in the user's own browser and their own Canvas account.

## Changes to this policy
If this policy changes, the updated version will be published in the extension's GitHub repository, with a new effective date at the top.

## Contact
Questions about this policy can be raised on the project's GitHub page: https://github.com/Flomza/Data-Lovers-Dashboard/issues

---

Data Lovers Dashboard is not affiliated with, endorsed by or sponsored by Instructure, Inc. Canvas is a trademark of its owner.
