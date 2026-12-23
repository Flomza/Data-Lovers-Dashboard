// Data Lovers Dashboard - Settings drawer, toast, and top-level render.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ----- scale editor helpers -----
  const editScale = () => (scaleTarget === 'default' ? S.scale : S.courseScales[scaleTarget]);
  const setEditScale = (arr) => { if (scaleTarget === 'default') S.scale = arr; else S.courseScales[scaleTarget] = arr; };   // drawer only: edits the draft, saved on Apply

  // ----- first-run setup: the settings panel, one topic at a time -----
  // sections: whole settings sections shown; keys: single settings (data-set) shown with their explanation line
  const WIZ = [
    // sections: settings sections on the page. adv: settings that go under "Advanced settings for this page".
    // skip: settings covered on another page. keys: single settings borrowed from other sections.
    { title: 'Welcome to Data Lovers Dashboard', intro: true,
      text: `<p>This dashboard replaces your Canvas home page with your grades, GPA, coursework and notifications in one place.</p>
        <p>This setup goes through every setting, one topic at a time, and explains what each one does. The main choices are on each page, and the rest are under <b>Advanced settings for this page</b> at the bottom. Nothing is saved until you press <b>Finish</b>, and everything can be changed later in <b>Settings</b> (top right of the dashboard).</p>
        <p><b>Used the dashboard before?</b> Import the settings file you exported (Settings &gt; Backup). Every step fills in from it, and you can press Finish straight away.</p>` },
    { title: 'Your classes and credits', sections: ['courses'], adv: ['[data-set="defaultCredits"]'],
      text: `<p><b>Term:</b> which term's classes the dashboard shows.</p>
        <p><b>Eye:</b> hides a class from the dashboard (for example chapel or an orientation course). Hidden classes still count toward GPA unless they have 0 credits.</p>
        <p><b>Credits:</b> how much each class counts in your GPA. Tick <b>No credit</b> for classes that don't count toward GPA.</p>
        <p><b>Arrows</b> change the order of the class cards. The <b>pencil</b> sets a nickname, which is saved in Canvas itself.</p>` },
    { title: 'Grades and GPA', sections: ['grades'], adv: ['[data-set="roundBeforeLetter"]', '[data-set="gpaRound"]'],
      text: `<p><b>Score shown:</b> "Graded work only" is your current grade, counting only what has been graded (what Canvas shows by default). "Final" counts ungraded work as 0, like an end-of-term grade if nothing else were turned in.</p>
        <p><b>Grading scale:</b> the percentage needed for each letter, and the grade points each letter is worth in your GPA. Choose a class in the scale menu to give it its own scale if its syllabus differs.</p>` },
    { title: 'Class cards and appearance', sections: ['look', 'shortcuts'], skip: ['[data-set="typeToSearch"]'], adv: ['[data-set="courseImages"]', '[data-set="showMore"]', '[data-tab]'],
      text: `<p><b>Course title:</b> what each class card is called. With a nickname, you can show the nickname with the official name underneath, or the other way round.</p>
        <p><b>Teacher names</b> appear in small text under the title. For classes with more than one teacher, choose which ones in Settings &gt; Term &amp; courses.</p>
        <p><b>Theme:</b> light, dark, or the same as your computer.</p>
        <p>Advanced: the course picture behind each card's header, and which course pages get a shortcut button on the cards.</p>` },
    { title: 'Dates and times', sections: ['dates'], adv: ['[data-set="dateYear"]', '[data-set="weekdayFmt"]'],
      text: `<p>How dates and times are written everywhere on the dashboard and in anything you copy or export.</p>` },
    { title: 'The coursework list', sections: ['work'], skip: ['[data-set="workPreview"]'],
      adv: ['[data-set="perPage"]', '[data-set="workRange"]', '[data-set="daysAhead"]', '[data-set="daysBack"]', '[data-set="weekSepDash"]', '[data-set="showUndated"]'],
      text: `<p>Coursework is listed by due date, a week at a time, and opens on the current week.</p>
        <p><b>Prev / Next</b> move one week (with several weeks per page, the next week slides in at the bottom; you can switch to a full page at a time). <b>This week</b> jumps back to today's week, or to the next week that has work, or at the end of a term to the last one. The first and last buttons go to the start and to the last dated week. Assignments with no due date come after that, on their own page. You can also type a week number into the page box.</p>
        <p>The chips above the list choose what is shown (not submitted, missing, submitted).</p>
        <p><b>Pins:</b> the pin icon on an assignment (also in search results) shows a copy of it in another week, for example to plan an undated assignment. Pin it to this week, to whichever week is current, or to any week of the term. The original stays where it is, and copying a week includes its pinned assignments.</p>
        <p>Advanced: paging by a number of items instead of weeks, limiting the list to a window of days, week header lines, and assignments with no due date.</p>` },
    { title: 'Due times', sections: ['due'], adv: ['[data-set="recDash"]'],
      text: `<p>Most work is due at 11:59 PM, so a deadline at 8:00 AM is easy to miss. <b>The warning</b> marks anything due at another time.</p>
        <p><b>The cutoff</b> handles work due early in the day: it can be listed on the day before, so it lands where you actually need to do it.</p>
        <p><b>Finish-by reminders</b> set a target before each deadline (for example 1 day early). They show on the dashboard and can be added to copied lists.</p>` },
    { title: 'Notifications', sections: ['notifs'], skip: ['[data-set="notifPreview"]'], adv: ['[data-set="notifCount"]'],
      text: `<p>Announcements, grade feedback and inbox messages are shown together, newest first, a page at a time. The chips above the list choose which kinds to show.</p>
        <p><b>Window:</b> everything from this term, or only the latest few. Feedback shows your score, how much the assignment was worth and how it moved your course grade.</p>` },
    { title: 'Hover previews', keys: ['notifPreview', 'workPreview'],
      text: `<p>Hold the mouse over a notification to read the whole message, or over an assignment to see its details and instructions, without leaving the dashboard.</p>` },
    { title: 'Search', keys: ['typeToSearch'],
      text: `<p>The search box at the top finds classes, course pages, assignments and notifications. Use the arrow keys and Enter to open a result, and Esc to jump to the search box from anywhere on the dashboard. On an assignment, press <b>→</b> then Enter to pin it.</p>
        <p><b>From any tab:</b> type <b>cc</b> and a space in the browser's address bar, then your words. Enter opens the best match. Open the dashboard once first so it knows your classes.</p>` },
    { title: 'Copying and exporting', sections: ['md'], adv: ['[data-set="weekSepMd"]', '[data-set="mdGroup"]', '[data-set="mdHead"]', '[data-set="mdDueMode"]'],
      text: `<p>The copy button in the Coursework header copies the list as markdown, ready to paste into notes or a to-do app such as Obsidian, Notion or GitHub. Each week and each assignment also has its own copy button. The download button saves the list as a CSV file for Excel or Google Sheets. Copies follow the filters and sort you have chosen.</p>
        <p><b>Choose exactly what each copied line contains:</b> tick the pieces you want, put them in order with the arrows, and give any piece a style (bold, italic, code and so on). The preview underneath shows real lines from your coursework.</p>
        <ul class="ccd-wiz-list">
          <li><b>Checkbox</b>: <code>- [ ]</code> for open work, <code>- [x]</code> for submitted, so the list works as a to-do list.</li>
          <li><b>Title</b>: the assignment name, as a link back to Canvas (or plain text).</li>
          <li><b>Course</b>: the class name, as shown on your cards.</li>
          <li><b>Date</b>, <b>Weekday</b>, <b>Due time</b>: when it's due. For work due before the cutoff, the date can be the day before (see Due times).</li>
          <li><b>Actual due date and time</b>: the real deadline, useful when the date was moved to the day before.</li>
          <li><b>Recommended completion</b>: the finish-by time.</li>
          <li><b>Status</b>: submitted, missing or not submitted.</li>
          <li><b>Points possible</b>, <b>% of course grade</b>, <b>Score earned</b>: how much it's worth and what you got.</li>
          <li><b>Plain link address</b>: the Canvas address on its own, for apps that don't read markdown links.</li>
        </ul>
        <p>Advanced: week headings, grouping by course, weekday or date, heading style, and when the actual due date is added.</p>` },
    { title: 'Privacy blur', sections: ['privacy'], adv: ['[data-set="blurMode"]', '[data-set="blurPx"]'],
      text: `<p>The <b>Blur</b> button at the top hides private things on the dashboard, for screen sharing or working in public. Choose what it hides. With hover-to-reveal on, holding the mouse over something shows it.</p>
        <p>You're all set. Press <b>Finish</b> to save. You can export your settings or run this setup again from Settings &gt; Backup.</p>` },
  ];
  const wizAdvOpen = {};   // step -> advanced box left open
  let wizStep = null;   // index into WIZ while the setup is showing, otherwise null
  function wizFilter(aside) {   // show this step's settings; the rest of its sections go in "Advanced settings for this page"
    const st = WIZ[wizStep], secs = st.sections || [];
    aside.classList.add('ccd-wiz');
    const sel = (list) => (list || []).join(',');
    const has = (el, s) => !!s && (el.matches(s) || !!el.querySelector(s));
    const keySel = sel((st.keys || []).map((k) => `[data-set="${k}"]`)), advSel = sel(st.adv), skipSel = sel(st.skip);
    const adv = [];
    let inStep = false, prev = 'hide';
    [...aside.children].forEach((el) => {
      if (el.classList.contains('ccd-drawer-top') || el.classList.contains('ccd-foot')) return;
      if (el.tagName === 'H3') { inStep = secs.includes((el.id || '').replace('ccd-s-', '')); el.classList.add('ccd-wiz-hide'); prev = 'hide'; return; }
      let where;
      if (el.dataset.wiz === 'keep') where = inStep ? 'main' : 'hide';
      else if (el.dataset.wiz === 'adv') where = inStep ? 'adv' : 'hide';
      else if (el.tagName === 'SMALL') where = prev;   // an explanation goes with the setting above it
      else if (inStep) where = has(el, skipSel) ? 'hide' : has(el, advSel) ? 'adv' : 'main';
      else where = has(el, keySel) ? 'main' : 'hide';
      prev = where;
      el.classList.toggle('ccd-wiz-hide', where === 'hide');
      if (where === 'adv') adv.push(el);
    });
    if (adv.length) {
      const box = document.createElement('details');
      box.className = 'ccd-wiz-adv';
      box.open = !!wizAdvOpen[wizStep];
      box.innerHTML = '<summary>Advanced settings for this page</summary>';
      adv.forEach((el) => box.appendChild(el));
      box.addEventListener('toggle', () => { wizAdvOpen[wizStep] = box.open; });
      aside.insertBefore(box, aside.querySelector('.ccd-foot'));
    }
  }


  function renderDrawer() {
    if (!drawerOpen) return '';
    const tc = orderedTerm();
    if (scaleTarget !== 'default' && !courseById(scaleTarget)) scaleTarget = 'default';
    const allTabs = new Map();
    visibleCourses().forEach((c) => tabsOf(c).forEach((t) => allTabs.set(t.key, t.label)));
    const num = (k, label, min = 0, step = 1) => `<div class="ccd-row"><label>${label}</label><input type="number" min="${min}" step="${step}" data-set="${k}" value="${S[k]}"></div>`;
    const es = editScale();
    const SECTIONS = [['courses', 'Courses'], ['grades', 'Grades'], ['work', 'Coursework'], ['due', 'Due times'], ['dates', 'Dates'], ['md', 'Markdown'], ['notifs', 'Notifications'], ['shortcuts', 'Shortcuts'], ['privacy', 'Privacy'], ['look', 'Appearance'], ['backup', 'Backup']];
    const dc = dirtyCount();
    return `<div class="ccd-scrim" data-act="closedrawer"></div>
    <aside class="ccd-drawer">
      ${wizStep !== null ? `<div class="ccd-drawer-top ccd-wiz-head">
        <small>Setup · step ${wizStep + 1} of ${WIZ.length}</small>
        <div class="ccd-wiz-dots">${WIZ.map((_, i) => `<span class="${i === wizStep ? 'on' : i < wizStep ? 'done' : ''}"></span>`).join('')}</div>
        <h2>${WIZ[wizStep].title}</h2>
        <div class="ccd-wiz-text">${WIZ[wizStep].text}</div>
        ${WIZ[wizStep].intro ? '<div class="ccd-row"><button data-act="importset">Import a settings file…</button></div>' : ''}
      </div>` : `<div class="ccd-drawer-top">
        <div class="ccd-row"><h2>Dashboard settings</h2><button data-act="closedrawer">Close</button></div>
        <div class="ccd-toc">${SECTIONS.map(([k, l]) => `<button data-act="jump" data-to="ccd-s-${k}">${l}</button>`).join('')}</div>
      </div>`}

      <h3 id="ccd-s-courses">Term &amp; courses</h3>
      <div class="ccd-row"><label>Term</label><select data-set="termId">${terms().map((t) => `<option value="${esc(t.id)}" ${t.id === String(S.termId) ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <small>Eye open = shown on the dashboard, eye closed = hidden. The pencil changes the course's nickname in Canvas itself (saved when you press Apply).</small>
      <div class="ccd-row"><small>The arrows next to each eye move that class up or down on the dashboard.</small><button data-act="resetorder" ${(S.courseOrder || []).length ? '' : 'disabled'}>Reset class order</button></div>
      ${tc.map((c, ci) => {
        const hid = !!S.hidden[c.id];
        const pend = c.id in nickDraft;
        const eff = pend ? (nickDraft[c.id] || null) : c.nickname;
        const lock = fillerOn('courses');
        const nameHtml = editingNick === c.id && !lock
          ? `<div class="ccd-nickedit"><input class="ccd-nick" data-nickin="${c.id}" value="${esc(eff || '')}" maxlength="59" placeholder="${esc(c.name)}" title="Leave empty to remove the nickname"><button class="ccd-ico" data-act="nicksave" data-id="${c.id}" title="Keep (applied with Apply)">${ICON_CHECK}</button><button class="ccd-ico" data-act="nickcancel" title="Cancel">${ICON_X}</button></div>`
          : `<div class="ccd-cn-main"><span class="ccd-cn-name" data-bl="courses">${esc(mt('courses', eff || c.name))}</span><button class="ccd-ico" data-act="nickedit" data-id="${c.id}" ${lock ? 'disabled' : ''} title="Edit nickname (changes it in Canvas)">${ICON_PENCIL}</button></div>${eff ? `<div class="ccd-orig" data-bl="courses">${esc(mt('courses', c.name))}</div>` : ''}`;
        return `<div class="ccd-crow ${hid ? 'is-hidden' : ''}" data-cid="${c.id}">
          <button class="ccd-ico ccd-eye" data-act="vis" data-id="${c.id}" title="${hid ? 'Hidden on the dashboard - click to show' : 'Shown on the dashboard - click to hide'}" aria-pressed="${!hid}">${hid ? ICON_EYE_OFF : ICON_EYE}</button>
          <span class="ccd-mv"><button class="ccd-ico" data-act="mvup" data-id="${c.id}" ${ci === 0 ? 'disabled' : ''} title="Move up" aria-label="Move up">▲</button><button class="ccd-ico" data-act="mvdown" data-id="${c.id}" ${ci === tc.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move down">▼</button></span>
          <div class="ccd-cn">${nameHtml}${S.showTeacher && (c.teachers || []).length > 1 ? `<div class="ccd-teach"><small>Teachers on the card:</small>${c.teachers.map((t) => `<label><input type="checkbox" data-teach="${esc(c.id)}|${esc(t.id)}" ${(S.teacherHide[c.id] || {})[t.id] ? '' : 'checked'}> <span data-bl="people">${esc(mt('people', t.name))}</span></label>`).join('')}</div>` : ''}</div>
          <span class="ccd-crw"><label class="ccd-cr">Credits<input type="number" min="0" step="0.5" data-bl="credits" title="Credits (0 = excluded from GPA)" data-credits="${c.id}" ${fillerOn('credits') ? 'disabled value="0"' : `value="${creditsOf(c)}"`}></label>
          <label class="ccd-zero" title="Doesn't count toward GPA (0 credits)"><input type="checkbox" data-zero="${c.id}" ${fillerOn('credits') ? 'disabled' : ''} ${!fillerOn('credits') && Number(creditsOf(c)) === 0 ? 'checked' : ''}> No credit</label></span>
        </div>`;
      }).join('') || '<small>No courses in this term.</small>'}
      <small>Credits of 0 are left out of GPA. Hidden courses still count toward GPA unless set to 0 credits.</small>
      ${num('defaultCredits', 'Default credits (when not set)', 0, 0.5)}

      <h3 id="ccd-s-grades">Grades</h3>
      <div class="ccd-row"><label>Score shown on class cards</label><select data-set="scoreMode">
        <option value="current" ${S.scoreMode === 'current' ? 'selected' : ''}>Graded work only</option>
        <option value="final" ${S.scoreMode === 'final' ? 'selected' : ''}>Final (ungraded = 0)</option>
        <option value="both" ${S.scoreMode === 'both' ? 'selected' : ''}>Both at once</option></select></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="roundBeforeLetter" ${S.roundBeforeLetter ? 'checked' : ''}> Round to whole % before assigning letter</label></div>
      <div class="ccd-row"><label>GPA rounding (3 decimals)</label><select data-set="gpaRound">${[['normal', 'Round normally'], ['down', 'Round down'], ['up', 'Round up']].map(([v, l]) => `<option value="${v}" ${S.gpaRound === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Letter scale for</label><select data-scaletarget data-scalekey="${esc(scaleTarget)}">
        <option value="default" ${scaleTarget === 'default' ? 'selected' : ''}>Default (all courses)</option>
        ${tc.map((c) => `<option value="${c.id}" ${scaleTarget === c.id ? 'selected' : ''}>${esc(dn(c))}${S.courseScales[c.id] ? ' ✓ custom' : ''}</option>`).join('')}</select></div>
      ${scaleTarget !== 'default' && !es ? `<div class="ccd-row"><small>This course uses the default scale.</small><button data-act="customscale">Create custom scale</button></div>` : ''}
      ${es ? `<div class="ccd-scalebox">
        <div class="ccd-scale ccd-scale-head"><span>Letter</span><span>Min %</span><span>GPA points</span><span></span></div>
        ${sortedScale(es).map((g, i) => `<div class="ccd-scale">
          <input value="${esc(g.letter)}" data-sc="${i}" data-f="letter" aria-label="Letter grade">
          <input type="number" step="0.01" value="${g.min}" data-sc="${i}" data-f="min" aria-label="Lowest percent for this letter">
          <input type="number" step="0.1" value="${g.pts}" data-sc="${i}" data-f="pts" aria-label="GPA points">
          <button class="ccd-ico" data-act="delscale" data-i="${i}" title="Remove this row">${ICON_X}</button></div>`).join('')}
        </div>
        <small>A grade at or above "Min %" earns that letter and its GPA points.</small>
        <div class="ccd-row"><button data-act="addscale">+ Add row</button>
          ${scaleTarget === 'default' ? '<button data-act="resetscale">Reset default</button>' : '<button data-act="removescale">Use default instead</button>'}</div>` : ''}

      <h3 id="ccd-s-work">Coursework list</h3>
      <div class="ccd-row"><label>Page by</label><select data-set="workPaging">${[['weeks', 'Weeks (one or more weeks per page)'], ['items', 'Number of items']].map(([v, l]) => `<option value="${v}" ${S.workPaging === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${num('weeksPerPage', 'Weeks per page (when paging by weeks)', 1)}
      <div class="ccd-row"><label>Prev / Next moves</label><select data-set="weekStep">${[['one', 'One week at a time'], ['page', 'A full page at a time']].map(([v, l]) => `<option value="${v}" ${S.weekStep === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <small>With 2 or more weeks per page: "one week at a time" moves the bottom week to the top and brings in the next week below it. "A full page" replaces all the weeks at once.</small>
      ${num('perPage', 'Items per page (when paging by items, or sorted other than by date)', 1)}
      <div class="ccd-row"><label>Date window</label><select data-set="workRange">${[['auto', 'Automatic (whole term once it has ended)'], ['window', 'Window: days back and ahead'], ['all', 'Whole term']].map(([v, l]) => `<option value="${v}" ${S.workRange === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${num('daysAhead', 'Window: days ahead to show', 1)}
      ${num('daysBack', 'Window: days back (overdue) to show', 0)}
      <div class="ccd-row"><label><input type="checkbox" data-set="weekSepDash" ${S.weekSepDash ? 'checked' : ''}> Week headers on the dashboard</label></div>
      <small>A line with the week's dates (and a button to copy that week) above each week's coursework. Shown when sorted by due date. The markdown copy has its own switch under Coursework markdown.</small>
      <div class="ccd-row"><label>Week starts on</label><select data-set="weekStart">${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d, i) => `<option value="${i}" ${Number(S.weekStart) === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
      <small>Week headers (with the start - end dates) only show when sorted by due date.</small>
      <div class="ccd-row"><label><input type="checkbox" data-set="showUndated" ${S.showUndated ? 'checked' : ''}> Show assignments with no due date (at the end)</label></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="workPreview" ${S.workPreview ? 'checked' : ''}> Preview on hover: assignment details and instructions</label></div>

      <h3 id="ccd-s-due">Due times</h3>
      <div class="ccd-row"><label><input type="checkbox" data-set="warnLate" ${S.warnLate ? 'checked' : ''}> Warn when something isn't due at 11:59 PM</label></div>
      <div class="ccd-row ccd-row-stack"><label>Due earlier than the cutoff</label><select data-set="lateMode">
        ${[['prev_copy', 'Copy as the day before'], ['real', 'Always use the real date'], ['prev_all', 'Day before on the dashboard too']].map(([v, l]) => `<option value="${v}" ${S.lateMode === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <small>For work due early in the day (before the cutoff below), which is easy to miss if you plan by date. "Copy as the day before": the dashboard shows the real date, but copied lists put it on the day before. "Always use the real date": nothing moves. "Day before on the dashboard too": it's listed on the day before everywhere. The real due time is always shown on the item.</small>
      <div class="ccd-row"><label><input type="checkbox" data-set="recOn" ${S.recOn ? 'checked' : ''}> Use recommended completion times (needed for the dashboard tag and the markdown piece)</label></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="recDash" ${S.recDash !== false ? 'checked' : ''} ${S.recOn ? '' : 'disabled'}> Show the "finish by" tag on the dashboard (turn off to use it only in the markdown copy)</label></div>
      <div class="ccd-row"><label>Finish this long before it is due</label><span class="ccd-inl"><input type="number" min="0" step="1" data-set="recAmount" value="${S.recAmount}" ${S.recOn ? '' : 'disabled'}><select data-set="recUnit" ${S.recOn ? '' : 'disabled'}>${[['hours', 'hours'], ['days', 'days']].map(([v, l]) => `<option value="${v}" ${S.recUnit === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span></div>
      <small>The recommended time is counted back from the real due date and time, so it works alongside the "not 11:59 PM" warning: an item due Tuesday 11:00 AM with 1 day set shows both the warning and "finish by Monday 11:00 AM". Submitted work shows no recommendation.</small>
      <div class="ccd-row"><label>Cutoff: earlier than</label><input type="time" data-set="lateCutoff" value="${esc(S.lateCutoff)}"></div>
      <small>Example: with a 5:00 PM cutoff, a paper due 11:00 AM Tuesday is copied as due Monday. Items due between the cutoff and 11:58 PM keep their date but still get the warning.</small>

      <h3 id="ccd-s-dates">Date &amp; time format</h3>
      ${[['dateOrder', 'Order', [['YMD', 'Year-Month-Day (ISO 8601 style)'], ['MDY', 'Month-Day-Year (US style)'], ['DMY', 'Day-Month-Year (European style)']]],
         ['dateDelim', 'Separator', [['-', 'Dash  -'], ['.', 'Dot  .'], ['/', 'Slash  /'], ['', 'None']]],
         ['dateYear', 'Year', [['YYYY', '4 digits (2026)'], ['YY', '2 digits (26)']]],
         ['timeFmt', 'Clock', [['12', '12-hour (4:05 PM)'], ['24', '24-hour (16:05)']]],
         ['weekdayFmt', 'Weekday', [['long', 'Full (Tuesday)'], ['short', 'Short (Tue)']]]]
        .map(([k, l, opts]) => `<div class="ccd-row"><label>${l}</label><select data-set="${k}">${opts.map(([v, t]) => `<option value="${v}" ${S[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}
      <small data-wiz="keep">Preview: ${esc(`${fmtDate(new Date(2026, 11, 1, 16, 5))} ${weekday(new Date(2026, 11, 1))} ${fmtTime(new Date(2026, 11, 1, 16, 5))}`)}. Applies to coursework and notifications, on the dashboard and when copying.</small>

      <h3 id="ccd-s-md">Coursework markdown (copy / download)</h3>
      <div class="ccd-row"><label data-setlabel="mdFields">Pieces of each line, in order</label></div>
      ${S.mdFields.map((f, i) => `<div class="ccd-mdrow"><span class="ccd-mv"><button class="ccd-ico" data-act="mdup" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="Move up" aria-label="Move up">▲</button><button class="ccd-ico" data-act="mddown" data-i="${i}" ${i === S.mdFields.length - 1 ? 'disabled' : ''} title="Move down" aria-label="Move down">▼</button></span><label><input type="checkbox" data-mdtog="${f.id}" ${f.on ? 'checked' : ''}> ${esc((MD_FIELDS.find((d) => d[0] === f.id) || [])[1] || f.id)}</label>${f.id === 'check' ? '' : `<select class="ccd-mdfmt" data-mdfmt="${f.id}" title="Markdown style for this piece">${[['', 'plain'], ['b', 'bold'], ['i', 'italic'], ['bi', 'bold italic'], ['c', 'code'], ['s', 'strikethrough']].map(([v, l]) => `<option value="${v}" ${(f.fmt || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</div>`).join('')}
      <div class="ccd-row"><label><input type="checkbox" data-set="mdBullet" ${S.mdBullet !== false ? 'checked' : ''}> Start each line with a bullet (- ) when the checkbox piece is off</label></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="mdLink" ${S.mdLink !== false ? 'checked' : ''}> Make the title a link (off = plain text)</label></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="weekSepMd" ${S.weekSepMd ? 'checked' : ''}> Week headings in the markdown copy</label></div>
      <small>Puts each week's assignments under a heading with that week's dates (when sorted by due date). Any grouping chosen below happens inside each week.</small>
      <div class="ccd-row"><label>Group the export by</label><select data-set="mdGroup">${[['follow', 'Nothing extra (only the week headings, if on)'], ['none', 'Nothing (one plain list)'], ['week', 'Week'], ['course', 'Course'], ['weekday', 'Weekday'], ['date', 'Each day (Monday 2026-12-21)']].map(([v, l]) => `<option value="${v}" ${S.mdGroup === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Group heading style</label><select data-set="mdHead">${[['bold', '**Bold line**'], ['h2', '## Heading 2'], ['h3', '### Heading 3'], ['plain', 'Plain line']].map(([v, l]) => `<option value="${v}" ${S.mdHead === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Between the pieces</label><select data-set="mdSep">${[[' - ', 'Dash  -'], [' | ', 'Bar  |'], [', ', 'Comma  ,'], [' · ', 'Dot  ·'], [' ', 'Space']].map(([v, l]) => `<option value="${esc(v)}" ${S.mdSep === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Actual due date and time</label><select data-set="mdDueMode">${[['differs', 'Only when the copied date was moved earlier'], ['always', 'Always']].map(([v, l]) => `<option value="${v}" ${S.mdDueMode === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <small data-wiz="keep">Preview of copied lines (your coursework, with these settings):</small>
      <pre class="ccd-mdprev" data-wiz="keep">${esc((() => { const ws = (workAll || []).filter((x) => x.date).slice(0, 3); return ws.length ? ws.map((w) => workLine(w)).join('\n') : '(no coursework loaded yet)'; })())}</pre>
      <small data-wiz="adv">With week headings turned on (above), the export is split by week first and the choice above groups inside each week; days or courses with no work that week are left out.</small>
      <small data-wiz="adv">The "Actual due date and time" piece only appears when the "Date" piece is the day before; turn off "Date" and on "Actual due date" to show only real dates (set the mode to Always).</small>

      <h3 id="ccd-s-notifs">Notifications</h3>
      ${num('notifPerPage', 'Notifications per page', 1)}
      <div class="ccd-row"><label>Window</label><select data-set="notifRange">${[['latest', 'Only the latest notifications'], ['term', 'Whole term']].map(([v, l]) => `<option value="${v}" ${S.notifRange === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${num('notifCount', 'How many are "the latest"', 1)}
      <div class="ccd-row"><label><input type="checkbox" data-set="notifPreview" ${S.notifPreview ? 'checked' : ''}> Preview on hover: the full message</label></div>
      <small>Announcements, feedback and inbox are merged and split into pages.</small>

      <h3 id="ccd-s-shortcuts">Course shortcut buttons</h3>
      <div class="ccd-row"><label><input type="checkbox" data-set="showMore" ${S.showMore ? 'checked' : ''}> Show a "More" menu (opens on hover) with the unchecked pages</label></div>
      <small>Checked pages appear as buttons on each course.</small>
      ${[...allTabs].map(([k, l]) => `<div class="ccd-row"><label><input type="checkbox" data-tab="${esc(k)}" ${S.shortcuts.includes(k) ? 'checked' : ''}> ${esc(l)}</label></div>`).join('')}

      <h3 id="ccd-s-privacy">Privacy blur</h3>
      <div class="ccd-row"><label><input type="checkbox" data-set="blurOn" ${S.blurOn ? 'checked' : ''}> Blur is on (also the Blur button at the top)</label></div>
      <small>Choose what gets blurred:</small>
      ${BLUR_CATS.map(([k, l]) => `<div class="ccd-row"><label><input type="checkbox" data-blcat="${k}" ${S.blurCats.includes(k) ? 'checked' : ''}> ${l}</label></div>`).join('')}
      <div class="ccd-row"><label>Hide with</label><select data-set="blurMode">${[['blur', 'Blur (over filler text)'], ['bars', 'Black censor bars (over filler text)'], ['filler', 'Filler text only']].map(([v, l]) => `<option value="${v}" ${(S.blurMode || 'blur') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Hover over hidden text</label><select data-set="blurHover">${[['off', 'Do nothing'], ['real', 'Un-blur it and show the real text']].map(([v, l]) => `<option value="${v}" ${S.blurHover === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="ccd-row"><label>Blur strength (blur only)</label><select data-set="blurPx">${[[4, 'Light'], [8, 'Medium'], [14, 'Strong']].map(([v, l]) => `<option value="${v}" ${Number(S.blurPx) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>

      <h3 id="ccd-s-look">Appearance</h3>
      <div class="ccd-row"><label>Course title</label><select data-set="titleMode">${[['nickname', 'Nickname'], ['original', 'Original name'], ['both', 'Nickname, original name underneath'], ['original_both', 'Original name, nickname underneath']].map(([v, l]) => `<option value="${v}" ${S.titleMode === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <small>Courses without a nickname always show their original name. The main title is used everywhere on the dashboard.</small>
      <div class="ccd-row"><label><input type="checkbox" data-set="showTeacher" ${S.showTeacher ? 'checked' : ''}> Show the teacher's name on class cards (under the title)</label></div>
      <small>Classes with more than one teacher: choose which ones to show under Term &amp; courses.</small>
      <div class="ccd-row"><label>Course images on cards</label><select data-set="courseImages"><option value="banner" ${S.courseImages !== 'off' ? 'selected' : ''}>Behind the card header</option><option value="off" ${S.courseImages === 'off' ? 'selected' : ''}>Off</option></select></div>
      <div class="ccd-row"><label><input type="checkbox" data-set="typeToSearch" ${S.typeToSearch ? 'checked' : ''}> Start searching as soon as I type (any letter or number, anywhere on the dashboard)</label></div>
      <div class="ccd-row"><label>Theme</label><select data-set="theme">${['auto', 'light', 'dark'].map((t) => `<option ${S.theme === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <h3 id="ccd-s-backup">Backup</h3>
      <div class="ccd-row"><label>Settings file</label><span class="ccd-inl"><button data-act="exportset">Export settings</button><button data-act="importset">Import settings…</button><input type="file" accept="application/json,.json" data-importfile hidden></span></div>
      <div class="ccd-row"><label>First-run setup</label><button data-act="wizard">Run the setup again</button></div>
      <small>Export saves every dashboard setting to a .json file (nicknames live in Canvas itself and are not included). Import loads a file into the panel so you can check it, then Apply.</small>
      <div class="ccd-foot">
        <span>${wizStep !== null ? 'Saved when you press Finish' : dc ? `${dc} unsaved change${dc > 1 ? 's' : ''}` : 'No unsaved changes'}</span>
        ${wizStep !== null ? `<div class="ccd-foot-btns">
          <button data-act="wizskip" title="Close the setup and keep what you've chosen so far">Skip the rest</button>
          <button data-act="wizback" ${wizStep === 0 ? 'disabled' : ''}>Back</button>
          ${wizStep === WIZ.length - 1 ? '<button class="ccd-primary" data-act="wizfinish">Finish</button>' : '<button class="ccd-primary" data-act="wiznext">Next</button>'}
        </div>` : ''}
        <div class="ccd-foot-btns"${wizStep !== null ? ' hidden' : ''}>
          <button data-act="revertall" ${dc ? '' : 'disabled'} title="Undo everything you changed since you opened Settings or last applied">Revert all changes</button>
          <button data-act="cancel">Cancel</button>
          <button data-act="apply" ${dc ? '' : 'disabled'}>Apply</button>
          <button class="ccd-primary" data-act="applyclose">Apply and close</button>
        </div>
      </div>
    </aside>`;
  }
  const drawerHtml = () => (drawerOpen && D ? asDraft(renderDrawer) : '');
  function refreshDrawer() {
    const host = root.querySelector('.ccd-drawer-host');
    if (!host) return render();
    const old = host.querySelector('.ccd-drawer'), top = old ? old.scrollTop : 0;
    host.innerHTML = drawerHtml();
    markBlur(host);
    const nu = host.querySelector('.ccd-drawer');
    decorateDrawer(nu);
    if (nu) nu.scrollTop = top;
  }

  function render() {
    const keepPop = pop.style.display === 'block' ? hoverKey : null;   // an open hover popup stays open across the redraw
    realReg.length = 0; realHtmlReg.length = 0;   // hover-reveal text for this render only (root is rebuilt below)
    const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('ccd-dark', dark);
    syncBlur(root);
    const hadSearch = (focusSearchOnce && root.isConnected) || !!document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-search]') && root.contains(document.activeElement);
    const oldDrawer = root.querySelector('.ccd-drawer'), drawerTop = oldDrawer ? oldDrawer.scrollTop : 0;
    const vis = visibleCourses();
    const allCourses = courses;
    const termName = (terms().find((t) => t.id === String(S.termId)) || {}).name || '';
    const workHtml = renderWork();   // first, so the pager at the top of the list knows the page count
    const html = `
      <div class="ccd-header">
        <h1>Dashboard</h1>
        <select data-set="termId" title="Term">${terms().map((t) => `<option value="${esc(t.id)}" ${t.id === String(S.termId) ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
        ${gpaChip('Term GPA', termCourses())}
        ${gpaChip('All-time GPA', allCourses)}
        <div class="ccd-search"><input type="search" data-search placeholder="Search…  (Esc)" value="${esc(searchQ)}" autocomplete="off" spellcheck="false" aria-label="Search"><div class="ccd-sr">${searchHtml()}</div></div>
        <span class="ccd-spacer"></span>
        <button class="ccd-btn ccd-blurbtn${S.blurOn ? ' on' : ''}" data-act="blur" aria-pressed="${!!S.blurOn}" title="Hide private details (choose what in Settings)">${S.blurOn ? ICON_EYE_OFF : ICON_EYE} Blur ${S.blurOn ? 'on' : 'off'}</button>
        <a class="ccd-btn" href="/courses">All courses</a>
        <a class="ccd-btn" href="/?classic=1">Classic view</a>
        <button class="ccd-btn" data-act="refresh">↻ Refresh</button>
        <button class="ccd-btn" data-act="drawer">⚙ Settings</button>
      </div>
      ${errors.courses ? `<div class="ccd-err">${esc(errors.courses)}</div>` : ''}
      <div class="ccd-main">
        <section class="ccd-col"><h2>Classes</h2>
          <div class="ccd-courses">${vis.map(renderCard).join('') || `<div class="ccd-empty">No visible courses for ${esc(termName)}. Open Settings to restore hidden courses or change term.</div>`}</div></section>
        <section class="ccd-col ccd-panel"><h2>Coursework <span class="ccd-h-tools"><button class="ccd-ico" data-act="copymd" title="Copy the coursework list as markdown">${ICON_COPY}</button><button class="ccd-ico" data-act="dlcsv" title="Download the coursework list as a .csv file (opens in Excel / Sheets)">${ICON_DL}</button></span></h2>
          <div class="ccd-toolbar">
            ${chips(S.workFilters, 'wfchip', [['notsub', 'Not submitted'], ['missing', 'Missing'], ['submitted', 'Submitted']])}
            <select class="ccd-mini" data-wc title="Course"><option value="all">All courses</option>${vis.map((c) => `<option value="${c.id}" ${workCourse === c.id ? 'selected' : ''}>${esc(mt('courses', dn(c)))}</option>`).join('')}</select>
            <select class="ccd-mini" data-sort title="Sort">${[['date_asc', 'Due ↑', 'Due: oldest to newest'], ['date_desc', 'Due ↓', 'Due: newest to oldest'], ['pct_desc', '% ↓', '% of course: most to least'], ['pct_asc', '% ↑', '% of course: least to most'], ['az', 'A–Z', 'A to Z'], ['za', 'Z–A', 'Z to A']].map(([v, l, t]) => `<option value="${v}" title="${t}" ${S.sortBy === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <span class="ccd-tpager"><button class="ccd-chip" data-act="wprev" ${workNav.page === 0 ? 'disabled' : ''} title="Previous ${S.workPaging === 'weeks' && dateSort() ? 'week' : 'page'}">◀ Prev</button>${dateSort() ? '<button class="ccd-chip" data-act="wtoday" title="Jump to the current week (or the next week with coursework; at the end of a term, the latest one)">This week</button>' : ''}<button class="ccd-chip" data-act="wnext" ${workNav.page >= workNav.pages - 1 ? 'disabled' : ''} title="Next ${S.workPaging === 'weeks' && dateSort() ? 'week' : 'page'}">Next ▶</button></span>
          </div>${workHtml}</section>
        <section class="ccd-col ccd-col-ann ccd-panel"><h2>Notifications ${hTools('copynmd', 'dlnmd', 'the notifications')}</h2>${renderNotifToolbar()}${renderNotifs()}</section>
      </div>
      <div class="ccd-drawer-host">${drawerHtml()}</div>
      ${pinMenuHtml()}
      ${toastMsg ? `<div class="ccd-toast">${esc(toastMsg)}</div>` : ''}`;
    root.innerHTML = html;
    markBlur(root, html);
    const pw = root.querySelector('.ccd-pinweeks');   // custom-week list: start scrolled to the chosen (or current) week
    if (pw) { const t = pw.querySelector('.on') || pw.querySelector('.cur'); if (t) pw.scrollTop = Math.max(0, t.offsetTop - pw.offsetTop - pw.clientHeight / 2 + t.offsetHeight / 2); }
    if (keepPop) {
      const el = keepPop.startsWith('w:') ? [...root.querySelectorAll('.ccd-item')].find((x) => 'w:' + x.dataset.wkey === keepPop) : [...root.querySelectorAll('.ccd-notif')].find((x) => x.dataset.nk === keepPop);
      if (el) { popEl = el; placePop(el); } else hidePop();
    }
    if (hadSearch) { const si = root.querySelector('[data-search]'); if (si) { focusSearchOnce = false; si.focus(); si.setSelectionRange(si.value.length, si.value.length); } }
    const nd = root.querySelector('.ccd-drawer');
    decorateDrawer(nd);
    if (nd && drawerTop) nd.scrollTop = drawerTop;   // keep your place in the settings panel
  }

  let toastT = null;
  function toast(msg) {   // shown in place (no full re-render); render() keeps it while it is up
    toastMsg = msg;
    let t = root.querySelector('.ccd-toast');
    if (!t) { t = document.createElement('div'); t.className = 'ccd-toast'; root.appendChild(t); }
    t.textContent = msg;
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastMsg = ''; const x = root.querySelector('.ccd-toast'); if (x) x.remove(); }, 2200);
  }

