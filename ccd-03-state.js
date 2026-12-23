// Data Lovers Dashboard - Live state variables.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- state ----------
  let courses = [];
  let colors = {};
  let announcements = [];
  let workAll = [];
  let errors = { ann: null, fb: null, inbox: null, work: null, courses: null };
  let notifPage = 0;
  let notifs = [];            // merged: announcements + recent feedback + inbox
  let fbItems = [], inboxItems = [];
  const groupsByCourse = {};  // courseId -> assignment groups (with assignments + submissions)
  const convCache = {};       // inbox conversation id -> full thread detail (or null if it failed)
  const convErr = {};
  let page = 0, wkInit = true;   // wkInit: next time the coursework list shows, jump to the current week
  let searchQ = '', searchOpen = false, srActive = 0, focusSearchOnce = false;
  let workCourse = 'all';
  const termEnded = () => { const t = terms().find((x) => x.id === String(S.termId)); return !!(t && t.end && new Date(t.end) < new Date()); };
  const rangeMode = () => (S.workRange === 'window' || S.workRange === 'all' ? S.workRange : (termEnded() ? 'all' : 'window'));
  let drawerOpen = false;
  let scaleTarget = 'default';
  // settings drawer works on a draft; nothing changes until Apply
  let D = null, base = null, nickDraft = {}, editingNick = null;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const asDraft = (fn) => { const real = S; S = D; try { return fn(); } finally { S = real; } };
  const dirtyKeys = () => (D ? Object.keys(D).filter((k) => JSON.stringify(D[k]) !== JSON.stringify(base[k])) : []);
  const dirtyCount = () => dirtyKeys().length + Object.keys(nickDraft).length;
  let toastMsg = '';

  const termCourses = () => courses.filter((c) => c.term.id === String(S.termId));
  const sortByOrder = (list, order) => {
    const ord = (order || []).map(String), rank = (c) => { const i = ord.indexOf(String(c.id)); return i < 0 ? 1e6 : i; };
    return list.map((c, i) => [c, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  };
  const orderedTerm = (order = S.courseOrder) => sortByOrder(termCourses(), order);
  const visibleCourses = () => orderedTerm().filter((c) => !S.hidden[c.id]);
  const courseById = (id) => courses.find((c) => String(c.id) === String(id));

