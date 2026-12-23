// Data Lovers Dashboard - Canvas API calls and data loading (courses, coursework, notifications).
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- load ----------
  async function loadCourses() {
    const common = [
      ['include[]', 'term'], ['include[]', 'course_image'], ['include[]', 'teachers'], ['include[]', 'total_scores'], ['include[]', 'current_grading_period_scores'],
      ['enrollment_type', 'student'],
    ];
    const [active, done, col, nicks] = await Promise.all([
      apiAll('courses', [...common, ['enrollment_state', 'active']]),
      apiAll('courses', [...common, ['enrollment_state', 'completed']]).catch(() => []),
      apiAll('users/self/colors').catch(() => ({})),
      apiAll('users/self/course_nicknames').catch(() => []),
    ]);
    colors = (col && col.custom_colors) || {};
    const nickMap = {};
    (Array.isArray(nicks) ? nicks : []).forEach((n) => { nickMap[String(n.course_id)] = { nickname: n.nickname, name: n.name }; });   // name = the original course name
    const seen = new Set();
    courses = [];
    for (const c of [...active, ...done]) {
      if (!c || !c.name || c.access_restricted_by_date || seen.has(c.id)) continue;
      seen.add(c.id);
      const e = (c.enrollments || []).find((x) => x.type === 'student') || (c.enrollments || [])[0] || {};
      // Canvas already swaps a nickname into `name`; the real title is original_name / the nickname record's name
      const nm = nickMap[String(c.id)];
      const orig = (nm && nm.name) || c.original_name || c.name;
      const nick = (nm && nm.nickname) || (c.original_name && c.original_name !== c.name ? c.name : null);
      courses.push({
        id: String(c.id), name: orig, nickname: nick && nick !== orig ? nick : null, code: c.course_code || '',
        weighted: !!c.apply_assignment_group_weights,
        teachers: (c.teachers || []).map((t) => ({ id: String(t.id), name: t.display_name || t.name || '' })).filter((t) => t.name),
        image: c.image_download_url || c.image_url || null,
        term: c.term ? { id: String(c.term.id), name: c.term.name, start: c.term.start_at, end: c.term.end_at } : { id: '0', name: 'No term' },
        color: colors['course_' + c.id] || '#4b5563',
        current: e.computed_current_score ?? null,
        final: e.computed_final_score ?? null,
      });
    }
    if (!S.termId || !courses.some((c) => c.term.id === String(S.termId))) {
      S.termId = pickDefaultTerm();
      saveSettings();
    }
  }

  function terms() {
    const m = new Map();
    courses.forEach((c) => m.set(c.term.id, c.term));
    return [...m.values()].sort((a, b) => new Date(b.start || 0) - new Date(a.start || 0));
  }
  function pickDefaultTerm() {
    const now = Date.now(), ts = terms();
    const cur = ts.find((t) => t.start && new Date(t.start) <= now && (!t.end || new Date(t.end) >= now));
    return (cur || ts[0] || { id: '0' }).id;
  }

  const FALLBACK_TABS = (id) => [
    { key: 'home', label: 'Home', url: `/courses/${id}` },
    { key: 'grades', label: 'Grades', url: `/courses/${id}/grades` },
    { key: 'modules', label: 'Modules', url: `/courses/${id}/modules` },
    { key: 'assignments', label: 'Assignments', url: `/courses/${id}/assignments` },
    { key: 'syllabus', label: 'Syllabus', url: `/courses/${id}/assignments/syllabus` },
  ];

  async function loadTabs(list) {
    const ttl = 7 * 864e5;
    await Promise.all(list.map(async (c) => {
      const hit = tabsCache[c.id];
      if (hit && Date.now() - hit.t < ttl) return;
      try {
        const tabs = await apiAll(`courses/${c.id}/tabs`);
        tabsCache[c.id] = {
          t: Date.now(),
          tabs: tabs.filter((x) => !x.hidden && x.visibility !== 'none').map((x) => ({
            key: x.type === 'external' ? 'ext:' + x.label : x.id, label: x.label, url: x.html_url,
          })),
        };
      } catch (e) { /* fallback links used */ }
    }));
    saveTabs();
  }
  const tabsOf = (c) => (tabsCache[c.id] && tabsCache[c.id].tabs) || FALLBACK_TABS(c.id);

  // like counts(), but also true for 0-point (extra credit) assignments
  const countsEC = (a) => a.published !== false && !a.omit_from_final_grade && a.grading_type !== 'not_graded';
  const counts = (a) => a.published !== false && !a.omit_from_final_grade && a.grading_type !== 'not_graded' && (a.points_possible || 0) > 0;

  function buildWork(c, groups) {
    const all = [];
    groups.forEach((g) => (g.assignments || []).forEach((a) => all.push({ a, g })));
    const totalAll = all.filter((x) => counts(x.a)).reduce((s, x) => s + x.a.points_possible, 0);
    const groupTotals = {};
    all.forEach(({ a, g }) => { if (counts(a)) groupTotals[g.id] = (groupTotals[g.id] || 0) + a.points_possible; });
    const out = [];
    for (const { a, g } of all) {
      if (a.published === false) continue;
      const sub = a.submission || {};
      const complete = !!(sub.excused || sub.submitted_at || ['submitted', 'graded', 'pending_review'].includes(sub.workflow_state));
      let w = null;
      if (counts(a)) {
        if (c.weighted) { const t = groupTotals[g.id]; w = t ? (g.group_weight || 0) * a.points_possible / t : null; }
        else w = totalAll ? 100 * a.points_possible / totalAll : null;
      }
      out.push({
        key: `${c.id}:${a.id}`, title: a.name, url: a.html_url, courseId: c.id, date: a.due_at ? new Date(a.due_at) : null,
        points: a.points_possible, score: sub.score != null && !sub.excused ? sub.score : null, weightPct: w, complete, missing: !!sub.missing && !complete, late: !!sub.late,
        excused: !!sub.excused, assignId: String(a.id), subTypes: a.submission_types || [], desc: a.description == null ? '' : a.description,
      });
    }
    return out;
  }

  function termRange() {
    const t = terms().find((x) => x.id === String(S.termId)) || {};
    const start = t.start ? new Date(t.start) : new Date(Date.now() - 365 * 864e5);
    return { start, end: new Date(Date.now() + 864e5) };
  }

  // HTML -> readable text (paragraph breaks kept; links optionally kept as [text](url))
  function htmlToText(html, links = true) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    const BLOCK = ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'table', 'tr', 'pre'];
    const walk = (n) => {
      let out = '';
      n.childNodes.forEach((ch) => {
        if (ch.nodeType === 3) { out += ch.textContent.replace(/\s+/g, ' '); return; }
        if (ch.nodeType !== 1) return;
        const t = ch.tagName.toLowerCase();
        if (t === 'script' || t === 'style') return;
        if (t === 'br') out += '\n';
        else if (t === 'a' && links && ch.getAttribute('href')) {
          const txt = walk(ch).trim();
          let href = ch.getAttribute('href');
          try { href = new URL(href, ORIGIN).href; } catch (e) { /* keep */ }
          out += txt && txt !== href ? `[${txt}](${href})` : href;
        } else if (t === 'img') out += ch.getAttribute('alt') ? `[image: ${ch.getAttribute('alt')}]` : '';
        else if (t === 'li') out += '\n- ' + walk(ch).trim();
        else if (BLOCK.includes(t)) out += '\n\n' + walk(ch).trim() + '\n\n';
        else out += walk(ch);
      });
      return out;
    };
    return walk(doc.body).replace(/[ \t]+\n/g, '\n').replace(/\n[ \t]+/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function feedbackOf(c, s) {
    const a = s.assignment || {};
    const comments = (s.submission_comments || []).filter((x) => String(x.author_id) !== String(s.user_id));
    const graded = s.graded_at && (s.score != null || s.excused);
    if (!graded && !comments.length) return null;
    const dates = [];
    if (graded) dates.push(new Date(s.graded_at));
    comments.forEach((x) => dates.push(new Date(x.created_at)));
    let scoreLine = '';
    if (graded) {
      const pts = a.points_possible;
      scoreLine = s.excused ? 'Excused.' : pts === 0 ? `Score: ${s.score} pts (extra credit)` : `Score: ${s.score}${pts != null ? ' / ' + pts : ''}${s.score != null && pts ? ` (${(100 * s.score / pts).toFixed(1)}%)` : ''}${s.grade && isNaN(Number(s.grade)) ? ' - ' + s.grade : ''}`;
    }
    const commentLines = comments.map((x) => `**${x.author_name || 'Instructor'}** (\u0001${new Date(x.created_at).getTime()}\u0001): ${x.comment}`);
    const last = comments.length ? comments[comments.length - 1].author_name : null;
    return {
      key: `f${c.id}-${s.id || a.id}`, kind: 'feedback', id: String(s.id || a.id), title: a.name || 'Assignment feedback',
      url: a.html_url ? `${a.html_url}/submissions/${s.user_id}` : `/courses/${c.id}/grades`,
      courseId: c.id, sender: last || 'Grade posted', date: new Date(Math.max(...dates)),
      userId: s.user_id, assignmentId: String(s.assignment_id || a.id), score: s.excused ? null : s.score, points: a.points_possible,
      gradedAt: graded && !s.excused ? new Date(s.graded_at) : null, scoreLine, commentLines,
      text: [scoreLine, ...commentLines].filter(Boolean).join('\n\n'), impact: null,
    };
  }

  // ----- how much a graded assignment moved the course grade -----
  function makeWeigher(c, groups) {
    const all = [];
    groups.forEach((g) => (g.assignments || []).forEach((a) => { if (counts(a)) all.push({ a, g }); }));
    const totalAll = all.reduce((t, x) => t + x.a.points_possible, 0);
    const gt = {};
    all.forEach(({ a, g }) => { gt[g.id] = (gt[g.id] || 0) + a.points_possible; });
    return (a, g) => (c.weighted ? (gt[g.id] ? (g.group_weight || 0) * a.points_possible / gt[g.id] : null) : (totalAll ? 100 * a.points_possible / totalAll : null));
  }

  // Apply a group's drop-lowest / drop-highest / never-drop rules (items: {s: score, p: points, id}).
  // Canvas keeps the subset that maximises the group's percentage, found here by iterating on the ratio.
  function applyDrops(items, rules) {
    if (!rules || !(rules.drop_lowest || rules.drop_highest)) return items;
    const never = new Set((rules.never_drop || []).map(String));
    const pool = items.filter((x) => x.p > 0 && !never.has(String(x.id)));
    const fixed = items.filter((x) => !(x.p > 0 && !never.has(String(x.id))));
    const n = pool.length;
    const dl = Math.min(rules.drop_lowest || 0, Math.max(0, n - 1));
    const dh = Math.min(rules.drop_highest || 0, Math.max(0, n - 1 - dl));
    let kept = pool;
    if (dl > 0) {
      const k = n - dl;
      const ratio = (arr) => arr.reduce((t, x) => t + x.s, 0) / arr.reduce((t, x) => t + x.p, 0);
      let q = ratio(pool);
      for (let i = 0; i < 25; i++) {
        kept = [...pool].sort((a, b) => (b.s - q * b.p) - (a.s - q * a.p)).slice(0, k);
        const nq = ratio(kept);
        if (Math.abs(nq - q) < 1e-9) break;
        q = nq;
      }
    }
    if (dh > 0) kept = [...kept].sort((a, b) => (a.s / a.p) - (b.s / b.p)).slice(0, kept.length - dh);
    return [...fixed, ...kept];
  }

  // course percentage using only work graded before (or up to and including) time t
  function courseGradeAt(c, groups, t, inclusive, override) {
    let totS = 0, totP = 0, wSum = 0, wAcc = 0;
    for (const g of groups) {
      const items = [];
      for (const a of g.assignments || []) {
        const sub = a.submission || {};
        if (!countsEC(a) || sub.score == null || sub.excused || !sub.graded_at) continue;
        const gt = new Date(sub.graded_at).getTime();
        if (inclusive ? gt > t : gt >= t) continue;
        items.push({ s: override && override[String(a.id)] != null ? override[String(a.id)] : sub.score, p: a.points_possible || 0, id: a.id });
      }
      const kept = applyDrops(items, g.rules);
      const gs = kept.reduce((x, i) => x + i.s, 0), gp = kept.reduce((x, i) => x + i.p, 0);
      totS += gs; totP += gp;                       // unweighted: earned extra-credit points count even with 0 possible
      if (gp) { wSum += g.group_weight || 0; wAcc += (g.group_weight || 0) * (gs / gp); }   // weighted: a group needs points possible
    }
    if (c.weighted) return wSum ? 100 * wAcc / wSum : null;
    if (!totP) return null;
    return 100 * totS / totP;
  }

  function impactLines(n) {
    const i = n.impact, L = [];
    if (!i) return L;
    if (n.regrade) { const d = n.regrade.to - n.regrade.from; L.push(`Regraded: ${n.regrade.from} -> ${n.regrade.to} (${d >= 0 ? '+' : ''}${+d.toFixed(2)})`); }
    if (i.weight != null) L.push(`Worth ${i.weight.toFixed(2)}% of grade - earned ${i.earned.toFixed(2)}%`);
    if (i.note) L.push(i.note);
    if (i.after != null) {
      const d = i.before != null ? i.after - i.before : null;
      L.push(i.before != null ? `Course grade ${i.before.toFixed(2)}% -> ${i.after.toFixed(2)}% (${d >= 0 ? '+' : ''}${d.toFixed(2)})` : `Course grade now ${i.after.toFixed(2)}%`);
    }
    return L;
  }

  // ----- regrade detection -----
  function trackScores() {
    let changed = false;
    Object.entries(groupsByCourse).forEach(([cid, groups]) => groups.forEach((g) => (g.assignments || []).forEach((a) => {
      const sub = a.submission || {};
      if (sub.score == null || sub.excused || !sub.graded_at) return;
      const key = `${cid}:${a.id}`, h = scoreHistory[key] || (scoreHistory[key] = []);
      const last = h[h.length - 1];
      if (!last || Math.abs(last.score - sub.score) > 1e-9) { h.push({ score: sub.score, at: sub.graded_at }); changed = true; }
    })));
    if (changed) chrome.storage.local.set({ scoreHistory });
  }

  async function loadAuditPriors(items) {
    if (auditOff) return;
    const list = items.filter((n) => n.gradedAt && n.score != null && n.userId).sort((a, b) => b.gradedAt - a.gradedAt).slice(0, 60);
    const one = async (n) => {
      const d = await apiAll(`audit/grade_change/courses/${n.courseId}/assignments/${n.assignmentId}`, [['student_id', n.userId]]);
      const ev = ((d && d.events) || []).filter((e) => e.grade_after != null).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      const last = ev[ev.length - 1];
      const prior = last && last.grade_before !== '' && last.grade_before != null ? parseFloat(last.grade_before) : NaN;
      auditPrior[n.assignmentId] = Number.isFinite(prior) && prior !== parseFloat(last.grade_after) ? prior : null;
    };
    if (!list.length) return;
    try { await one(list[0]); }                       // probe: students are often not permitted
    catch (e) { auditOff = true; chrome.storage.local.set({ auditOff: Date.now() }); return; }
    for (let i = 1; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map((n) => one(n).catch(() => {})));
  }

  function priorScoreOf(n) {
    if (auditPrior[n.assignmentId] != null) return auditPrior[n.assignmentId];
    const h = scoreHistory[`${n.courseId}:${n.assignmentId}`];
    return h && h.length >= 2 && Math.abs(h[h.length - 1].score - n.score) < 1e-9 ? h[h.length - 2].score : null;
  }

  function enrichFeedback() {
    const weighers = {};   // one per course per pass
    fbItems.forEach((n) => {
      n.impact = null; n.regrade = null;
      if (n.gradedAt && n.score != null) {
        const c = courseById(n.courseId), groups = groupsByCourse[n.courseId];
        let a = null, g = null;
        if (c && groups) for (const gr of groups) { const f = (gr.assignments || []).find((x) => String(x.id) === n.assignmentId); if (f) { a = f; g = gr; break; } }
        if (a && countsEC(a)) {
          const w = counts(a) ? (weighers[c.id] || (weighers[c.id] = makeWeigher(c, groups)))(a, g) : null, t = n.gradedAt.getTime();   // extra credit: no weight, only the grade movement
          const prior = priorScoreOf(n);
          if (prior != null && Math.abs(prior - n.score) > 1e-9) n.regrade = { from: prior, to: n.score };
          n.impact = {
            weight: w, earned: w == null ? null : w * n.score / a.points_possible,
            // regrade: compare against the same assignment at its previous score, not against it being absent
            before: n.regrade ? courseGradeAt(c, groups, t, true, { [n.assignmentId]: prior }) : courseGradeAt(c, groups, t, false),
            after: courseGradeAt(c, groups, t, true), note: null,
          };
          if (!counts(a) && c.weighted) {
            const hasBase = (g.assignments || []).some((x) => counts(x) && x.submission && x.submission.score != null && x.submission.graded_at && !x.submission.excused);
            if (!hasBase) n.impact.note = `Group "${g.name}" has no graded points possible, so this extra credit can't change a weighted grade.`;
          }
        }
      }
      const head = [n.scoreLine, ...impactLines(n)].filter(Boolean).join('\n');
      n.text = [head, ...n.commentLines].filter(Boolean).join('\n\n');
    });
    // Calibrate: on each course's newest graded item, compare this estimate with the grade Canvas itself reports.
    const newest = {};
    fbItems.forEach((n) => { if (n.impact && n.gradedAt && (!newest[n.courseId] || n.gradedAt > newest[n.courseId].gradedAt)) newest[n.courseId] = n; });
    Object.values(newest).forEach((n) => {
      const c = courseById(n.courseId), real = c && (c.current ?? c.final), after = n.impact.after;
      if (real != null && after != null && Math.abs(real - after) > 0.05) {
        n.impact.diff = `Canvas reports ${real.toFixed(2)}% for the course now; this estimate is ${after.toFixed(2)}%.`;
        n.text += '\n' + n.impact.diff;
      }
    });
  }


  async function loadFeedback(list, range) {
    const lo = range.start.getTime();
    const res = await Promise.all(list.map((c) =>
      apiAll(`courses/${c.id}/students/submissions`, [['student_ids[]', 'self'], ['include[]', 'assignment'], ['include[]', 'submission_comments']])
        .then((subs) => subs.map((x) => feedbackOf(c, x)).filter(Boolean)).catch((e) => ({ err: e }))
    ));
    const bad = res.filter((r) => r && r.err);
    if (bad.length && bad.length === res.length) throw bad[0].err;
    return res.filter(Array.isArray).flat().filter((n) => n.date.getTime() >= lo);
  }

  const MAX_TO = 3;
  const toText = (names, total) => {
    const shown = names.slice(0, MAX_TO), extra = total - shown.length;
    return shown.join(', ') + (extra > 0 ? `, plus ${extra} other${extra > 1 ? 's' : ''}` : '');
  };

  async function loadInbox(visIds, range) {
    const lo = range.start.getTime();
    const convs = await apiAll('conversations', [['scope', 'inbox'], ['per_page', '100']], 30,
      (pg) => pg.length > 0 && pg.every((c) => !c.last_message_at || new Date(c.last_message_at).getTime() < lo));   // newest first: older pages aren't needed
    const items = convs.filter((c) => c.last_message_at && new Date(c.last_message_at).getTime() >= lo).map((c) => {
      const cid = String(c.context_code || '').startsWith('course_') ? String(c.context_code).replace('course_', '') : null;
      if (cid && !visIds.has(cid)) return null;
      const aud = (c.audience || []).map(String);
      const names = (c.participants || []).filter((p) => aud.includes(String(p.id))).map((p) => p.name);
      return {
        key: 'i' + c.id, kind: 'inbox', id: String(c.id), title: c.subject || '(no subject)', url: `/conversations/${c.id}`,
        courseId: cid, sender: '', toLabel: 'With', toNames: names, toLine: toText(names, names.length), date: new Date(c.last_message_at), text: c.last_message || '',
        unread: c.workflow_state === 'unread', hydrated: false,
      };
    }).filter(Boolean);
    // fetch full detail (sender, recipients, whole message) for the newest threads so the card is accurate up front
    return items;   // full detail is fetched lazily for just the threads on screen (see queueHydrate)
  }

  async function loadConv(id) {
    if (id in convCache && convCache[id]) return convCache[id];
    try {
      // auto_mark_as_read=false: reading a thread here must not mark it read in Canvas
      const d = await apiAll(`conversations/${id}`, [['auto_mark_as_read', 'false']], 1);
      const m = (d.messages || [])[0] || {};
      const parts = d.participants || [];
      const nameOf = (i) => { const p = parts.find((x) => String(x.id) === String(i)); return p ? p.name : null; };
      const aud = (d.audience || []).map(String);
      const selfId = String((parts.find((p) => !aud.includes(String(p.id))) || {}).id);
      const author = String(m.author_id);
      const recIds = (m.participating_user_ids || parts.map((p) => p.id)).map(String).filter((i) => i !== author);
      const ordered = [...recIds.filter((i) => i === selfId), ...recIds.filter((i) => i !== selfId)];
      const toNames = ordered.map((i) => (i === selfId ? 'You' : nameOf(i) || 'Unknown'));
      convCache[id] = {
        text: m.body || '', sender: author === selfId ? (nameOf(author) || 'You') : nameOf(author), date: m.created_at ? new Date(m.created_at) : null,
        toNames, toLine: toText(toNames, toNames.length),
      };
      delete convErr[id];
    } catch (e) { convCache[id] = null; convErr[id] = e.message; }
    return convCache[id];
  }

  function applyConv(n) {
    const d = convCache[n.id];
    if (!d) return;
    n.sender = d.sender || n.sender; n.toLine = d.toLine || n.toLine; n.toNames = d.toNames || n.toNames; n.toLabel = 'To'; n.hydrated = true; delete n._pv;
    if (d.text) n.text = d.text;
    if (d.date) n.date = d.date;
  }

  async function fullText(n, links = true) {
    if (n.kind === 'announcement') return htmlToText(n.html, links);
    if (n.kind === 'feedback') return rd(n.text);
    const d = await loadConv(n.id);
    if (d) { applyConv(n); return d.text; }
    return `${n.text}\n\n(Couldn't load the full message: ${convErr[n.id] || 'unknown error'})`;
  }

  function buildNotifs() {
    enrichFeedback();
    const fromAnn = announcements.map((a) => ({
      key: 'a' + a.id, kind: 'announcement', id: String(a.id), title: a.title, url: a.html_url,
      courseId: String(a.context_code || '').replace('course_', ''), sender: a.user_name || '', date: new Date(a.posted_at), html: a.message,
    }));
    notifs = [...fromAnn, ...fbItems, ...inboxItems].sort((a, b) => b.date - a.date);
  }

  let feedGen = 0;
  const hydrating = new Set();
  async function queueHydrate(items) {   // inbox threads on screen get their sender/recipients/full text fetched now, the rest on demand
    items.forEach((n) => { if (n.kind === 'inbox' && !n.hydrated && convCache[n.id]) applyConv(n); });   // already fetched (e.g. before a refresh)
    const todo = items.filter((n) => n.kind === 'inbox' && !n.hydrated && !hydrating.has(n.id));
    if (!todo.length) return;
    todo.forEach((n) => hydrating.add(n.id));
    for (let i = 0; i < todo.length; i += 5) await Promise.all(todo.slice(i, i + 5).map(async (n) => { await loadConv(n.id); applyConv(n); }));
    render();
  }
  async function loadFeeds() {
    const gen = ++feedGen, stale = () => gen !== feedGen;   // a newer load (term change, refresh) makes this one's results void
    const list = visibleCourses();
    errors.ann = errors.fb = errors.inbox = errors.work = null;
    const used = list.map((c) => c.id).join(',') + '|' + S.termId;
    if (!list.length) { announcements = []; workAll = []; fbItems = []; inboxItems = []; buildNotifs(); return used; }
    const codes = list.map((c) => 'course_' + c.id);
    const range = termRange();
    const visIds = new Set(list.map((c) => c.id));

    const annP = (async () => {
      const batches = [];
      for (let i = 0; i < codes.length; i += 10) {
        const qs = codes.slice(i, i + 10).map((c) => ['context_codes[]', c]);
        qs.push(['start_date', range.start.toISOString().slice(0, 10)]);
        qs.push(['end_date', range.end.toISOString().slice(0, 10)]);
        qs.push(['active_only', 'true']);
        batches.push(apiAll('announcements', qs));
      }
      const out = (await Promise.all(batches)).flat();
      return out.sort((a, b) => new Date(b.posted_at) - new Date(a.posted_at));
    })().then((r) => {
      if (stale()) return;
      announcements = r;
      if (!localStorage.getItem(IKEY)) { // first run: don't flag the whole backlog as "new"
        r.forEach((a) => dismissed.add(String(a.id)));
        saveDismissed();
        try { localStorage.setItem(IKEY, '1'); } catch (e) { /* ignore */ }
      }
    }).catch((e) => { if (!stale()) { errors.ann = e.message; announcements = []; } });

    const fbP = loadFeedback(list, range).then((r) => { if (!stale()) fbItems = r; }).catch((e) => { if (!stale()) { errors.fb = e.message; fbItems = []; } });
    const inP = loadInbox(visIds, range).then((r) => { if (!stale()) inboxItems = r; }).catch((e) => { if (!stale()) { errors.inbox = e.message; inboxItems = []; } });

    const workP = Promise.all(list.map((c) =>
      apiAll(`courses/${c.id}/assignment_groups`, [['include[]', 'assignments'], ['include[]', 'submission']])
        .then((g) => { groupsByCourse[c.id] = g; return buildWork(c, g); }).catch((e) => ({ err: e }))
    )).then((res) => {
      if (stale()) return;
      const bad = res.filter((r) => r && r.err);
      if (bad.length === res.length) errors.work = bad[0].err.message;
      workAll = res.filter(Array.isArray).flat().sort(byDateN);
      if (!warm) { wkInit = true; page = 0; }
      render();   // coursework is on screen as soon as it is ready; notifications follow
    });

    await Promise.all([annP, fbP, inP, workP, loadTabs(list)]);
    if (stale()) return used;
    trackScores();
    if (!warm) { wkInit = true; page = 0; }
    buildNotifs();
    // grade-history lookups are slow and only refine the feedback estimates: do them after the page is up
    loadAuditPriors(fbItems).then(() => { if (!stale() && !auditOff) { buildNotifs(); render(); } }).catch(() => {});
    return used;
  }

