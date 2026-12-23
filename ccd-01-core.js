// Data Lovers Dashboard - Settings, defaults, storage and the saved copy of the last load.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';


  const ORIGIN = location.origin;
  const DEF_SCALE = [
    ['A', 93, 4.0], ['A-', 90, 3.7], ['B+', 87, 3.3], ['B', 83, 3.0], ['B-', 80, 2.7],
    ['C+', 77, 2.3], ['C', 73, 2.0], ['C-', 70, 1.7], ['D+', 67, 1.3], ['D', 63, 1.0],
    ['D-', 60, 0.7], ['F', 0, 0],
  ].map(([letter, min, pts]) => ({ letter, min, pts }));

  const DEFAULTS = {
    termId: null,
    hidden: {},
    credits: {},
    defaultCredits: 3,
    scale: DEF_SCALE,
    courseScales: {},        // courseId -> custom scale array
    scoreMode: 'current',    // current | final | both
    roundBeforeLetter: false,
    perPage: 25,
    daysAhead: 30,
    daysBack: 7,
    notifCount: 25,          // when the notification window is "Latest": how many
    courseOrder: [],         // class ids in the order you dragged them
    notifPerPage: 10,
    workPaging: 'weeks',     // weeks | items
    weeksPerPage: 1,
    workRange: 'auto',       // auto (whole term once it has ended) | window | all
    notifTypes: ['announcement', 'feedback', 'inbox'],   // which kinds to show (multi-select)
    workFilters: ['notsub'],                             // notsub | missing | submitted (multi-select; all three = everything)
    notifSort: 'date_desc',  // date_desc | date_asc | az | za
    v38: false,
    v43: false,
    v011: false,             // 0.1.1 migration done
    notifPreview: true,      // hover a notification: full message popup
    workPreview: true,       // hover a coursework item: details + instructions popup
    showTeacher: true,       // teacher name(s) under the title on class cards
    teacherHide: {},         // courseId -> { teacherId: true } teachers left off the card
    notifRange: 'term',      // latest | term
    sortBy: 'date_asc',
    weekSepDash: true,       // dashboard: a header line with the week's dates above each week (with copy-week)
    weekSepMd: true,         // markdown copy: a heading for each week, other grouping inside it
    weekStart: 1,            // 0 = Sunday, 1 = Monday
    weekStep: 'one',         // paging by weeks: one = move one week per click | page = move a full page
    gpaRound: 'normal',      // GPA shown to 3 decimals: normal | down | up
    v021: false,             // 0.2.1 migration done
    setupDone: false,        // first-run setup finished or skipped
    showUndated: true,       // list assignments that have no due date (at the end)
    warnLate: true,          // flag assignments not due at 11:59 PM
    lateMode: 'prev_copy',   // prev_copy = copy as the day before | real = never move | prev_all = move on the dashboard too
    lateCutoff: '17:00',     // due times earlier than this count as "the day before"
    copyNote: false,         // add "(due <real date/time>)" to copied lines that were moved
    dateFmt: 'us',           // named preset (see DATE_FORMATS) or 'custom'
    dateOrder: 'MDY',        // custom only: YMD | MDY | DMY
    dateDelim: '/',          // custom only: - | . | / | (none)
    dateYear: 'YYYY',        // YYYY | YY
    timeFmt: '12',           // 12 | 24
    weekdayFmt: 'long',      // long | short
    shortcuts: ['grades', 'modules', 'syllabus', 'assignments'],
    showMore: true,          // show the "More" hover menu with the remaining course pages
    theme: 'auto',
    blurOn: false,           // privacy blur master switch (header button)
    blurCats: ['grades', 'gpa', 'people', 'feedback'],   // the rest can be added in Settings > Privacy blur
    blurMode: 'blur',        // blur | bars | filler
    mdFields: null,          // coursework markdown: ordered [{id,on}] (see MD_FIELDS)
    pins: {},                // assignment key -> { mode: 'fixed', week } | { mode: 'current' }
    mdSep: ' - ',
    mdBullet: true,          // start each line with "- " when the checkbox piece is off
    mdLink: true,            // title is a [title](link); off = plain text
    mdGroup: 'follow',       // follow (dashboard week headers) | none | week | course | weekday | date
    mdHead: 'bold',          // bold | h2 | h3 | plain
    recDash: true,           // show the finish-by tag on the dashboard (recOn still feeds the markdown piece)
    recOn: true,             // show a recommended completion date/time
    recAmount: 1,
    recUnit: 'days',         // hours | days
    mdDueMode: 'differs',    // actual due date: 'always' | 'differs' (only when the copied date was moved)
    typeToSearch: true,      // typing anywhere on the dashboard starts a search
    blurHover: 'off',        // off | filler (reveal the filler on hover) | real (swap in the real text on hover)
    blurPx: 8,
    titleMode: 'both',       // nickname | original | both (nickname, original underneath) | original_both (original, nickname underneath)
    courseImages: 'banner',  // banner | off - the course's Canvas image behind the card header
  };

  let stored = {};
  let S;
  let tabsCache = {};
  let scoreHistory = {};   // 'courseId:assignmentId' -> [{score, at}] seen over time (detects regrades)
  const auditPrior = {};                             // assignmentId -> score before the latest grade change (from Canvas audit log)
  let auditOff = false;   // students are usually not allowed; skip for a day after a refusal
  const saveSettings = () => chrome.storage.local.set({ settings: S });
  // ---- saved copy of the last load, painted at once on the next visit while Canvas is asked for fresh data ----
  const snapKey = () => String(S.termId) + '|' + Object.keys(S.hidden || {}).sort().join(',');
  let warm = false;   // true while the screen shows the saved copy and the live refresh has not finished
  const revive = (k, v) => (v && typeof v === 'object' && '__d' in v ? new Date(v.__d) : v);
  function saveSnap() {
    try {
      const slim = {};
      const workSlim = workAll.map((w) => { const x = Object.assign({}, w); delete x.desc; return x; });
      Object.entries(groupsByCourse).forEach(([cid, gs]) => { slim[cid] = gs.map((g) => Object.assign({}, g, { assignments: (g.assignments || []).map((a) => { const x = Object.assign({}, a); delete x.description; delete x.rubric; return x; }) })); });
      const text = JSON.stringify({ v: 1, t: Date.now(), key: snapKey(), courses, colors, workAll: workSlim, groupsByCourse: slim, announcements, fbItems, inboxItems },
        function (k, v) { const raw = this[k]; return raw instanceof Date ? { __d: raw.getTime() } : v; });
      chrome.storage.local.set({ snap: text }).catch(() => {});
    } catch (e) { /* too big or unavailable: next visit just loads normally */ }
  }
  // compact index for the address-bar search (see background.js): kind, title, detail, absolute link
  function saveSearchIndex() {
    try {
      const cn = (id) => { const c = courseById(id); return c ? dn(c) : ''; };
      const idx = [];
      termCourses().forEach((c) => idx.push({ k: 'Class', t: dn(c), s: c.code || '', u: abs(`/courses/${c.id}`) }));
      visibleCourses().forEach((c) => tabsOf(c).forEach((t) => idx.push({ k: 'Page', t: t.label, s: dn(c), u: abs(t.url) })));
      workAll.forEach((w) => idx.push({ k: 'Assignment', t: w.title, s: cn(w.courseId), u: abs(w.url) }));
      notifs.slice(0, 300).forEach((n) => idx.push({ k: KIND[n.kind] || 'Notification', t: n.title || '', s: cn(n.courseId), u: abs(n.url) }));
      chrome.storage.local.set({ searchIndex: idx.filter((x) => x.u).slice(0, 2500), canvasOrigin: ORIGIN }).catch(() => {});   // canvasOrigin: your Canvas site, for the address-bar search
    } catch (e) { /* the address-bar search just has fewer suggestions */ }
  }
  function loadSnap() {
    try {
      if (!stored.snap) return false;
      const d = JSON.parse(stored.snap, revive);
      delete stored.snap;   // only needed once; don't keep a second copy in memory
      if (!d || d.v !== 1 || !Array.isArray(d.courses) || !d.courses.length) return false;
      courses = d.courses; colors = d.colors || {};
      if (!courses.some((c) => c.term.id === String(S.termId))) return false;
      if (d.key === snapKey()) {
        workAll = d.workAll || []; announcements = d.announcements || []; fbItems = d.fbItems || []; inboxItems = d.inboxItems || [];
        Object.assign(groupsByCourse, d.groupsByCourse || {});
        buildNotifs();
      }
      return true;
    } catch (e) { return false; }
  }
  const saveTabs = () => chrome.storage.local.set({ tabsCache });

  // dismissed announcements live in localStorage so a click-through navigation never loses them
  const DKEY = 'ccd_ann_dismissed_v1', IKEY = 'ccd_ann_init_v1';
  let dismissed = new Set();
  const saveDismissed = () => { try { localStorage.setItem(DKEY, JSON.stringify([...dismissed])); } catch (e) { /* ignore */ } };


// statements that run at start-up (after settings are loaded)
function ccdInitCore() {
  if (stored.settings && 'useFinal' in stored.settings && !('scoreMode' in stored.settings)) S.scoreMode = stored.settings.useFinal ? 'final' : 'current';
  if (!Array.isArray(S.notifTypes)) S.notifTypes = stored.settings && stored.settings.notifType && stored.settings.notifType !== 'all' ? [stored.settings.notifType] : DEFAULTS.notifTypes;
  if (!Array.isArray(S.workFilters)) S.workFilters = DEFAULTS.workFilters;
  if (stored.settings && !('dateFmt' in stored.settings)) S.dateFmt = stored.settings.dateDelim && stored.settings.dateDelim !== '-' ? 'custom' : 'iso';
  if (stored.settings && JSON.stringify(stored.settings.shortcuts) === JSON.stringify(['home', 'grades', 'modules', 'syllabus'])) S.shortcuts = DEFAULTS.shortcuts.slice();   // old default -> new default
  try { dismissed = new Set(JSON.parse(localStorage.getItem(DKEY) || '[]')); } catch (e) { /* ignore */ }
}
