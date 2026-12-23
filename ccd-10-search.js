// Data Lovers Dashboard - Dashboard search.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- search: assignments, classes, class pages, notifications ----------
  const noteText = (n) => {
    if (n._sq === undefined) n._sq = (n.kind === 'announcement' ? stripHtml(n.html) : n.kind === 'feedback' ? (n.commentLines || []).join(' ') + ' ' + (n.scoreLine || '') : String(n.text || '')) + ' ' + (n.sender || '');
    return n._sq;
  };
  function searchHtml() {
    const q = searchQ.trim().toLowerCase();
    if (!searchOpen || !q) return '';
    const terms = q.split(/\s+/);
    const hit = (hay) => { const h = String(hay).toLowerCase(); return terms.every((t) => h.includes(t)); };
    const cn = (id) => { const c = courseById(id); return c ? dn(c) : ''; };
    const groups = [
      ['Classes', termCourses().filter((c) => hit(`${dn(c)} ${c.name} ${c.nickname || ''} ${c.code || ''}`)).map((c) => ({ url: `/courses/${c.id}`, t: mt('courses', dn(c)), s: mt('courses', c.code || ''), bl: 'courses' }))],
      ['Class pages', visibleCourses().flatMap((c) => tabsOf(c).filter((t) => hit(`${t.label} ${dn(c)} ${c.code || ''}`)).map((t) => ({ url: t.url, t: t.label, s: mt('courses', dn(c)), bl: 'courses' })))],
      ['Assignments', workAll.filter((w) => hit(`${w.title} ${cn(w.courseId)}`)).map((w) => ({ url: w.url, t: mt('assign', w.title), s: `${mt('courses', cn(w.courseId))} · ${w.date ? fmtDate(w.date) : 'no due date'}`, bl: 'assign' }))],
      ['Notifications', notifs.filter((n) => hit(`${n.title} ${noteText(n)} ${cn(n.courseId)}`)).map((n) => ({ url: n.url, t: mt('ntitle', n.title), s: `${KIND[n.kind]} · ${fmtDate(n.date)} · ${mt('courses', cn(n.courseId))}`, bl: 'ntitle' }))],
    ];
    let ri = -1;
    const total = groups.reduce((a, g) => a + g[1].length, 0);
    if (!total) return `<div class="ccd-srbox"><div class="ccd-srnone">No matches for "${esc(searchQ.trim())}"</div></div>`;
    return `<div class="ccd-srbox"><div class="ccd-srhint">↑ ↓ to move · <b>Enter</b> opens the highlighted result · Esc to close</div>${groups.filter((g) => g[1].length).map(([name, list]) => `<div class="ccd-srgrp">${name} <small>${list.length}</small></div>${list.slice(0, 6).map((r) => `<a class="ccd-srrow${++ri === srActive ? ' active' : ''}" href="${esc(r.url)}"><span data-bl="${r.bl}">${esc(r.t)}</span><small>${esc(r.s)}</small></a>`).join('')}${list.length > 6 ? `<div class="ccd-srmore">+${list.length - 6} more: refine your search</div>` : ''}`).join('')}</div>`;
  }
  const syncCcq = () => {   // if the dashboard was opened from the address bar, keep ?ccq= in step with the box (so a reload matches)
    try {
      const u = new URL(location.href);
      if (!u.searchParams.has('ccq')) return;
      if (searchQ.trim()) u.searchParams.set('ccq', searchQ.trim()); else u.searchParams.delete('ccq');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) { /* ignore */ }
  };
  const refreshSearch = () => { const el = root.querySelector('.ccd-sr'); if (el) { el.innerHTML = searchHtml(); markBlur(el); } };
  const srRows = () => [...root.querySelectorAll('.ccd-srrow')];
  const srMark = () => { const rows = srRows(); rows.forEach((r, i) => r.classList.toggle('active', i === srActive)); if (rows[srActive] && rows[srActive].scrollIntoView) rows[srActive].scrollIntoView({ block: 'nearest' }); };

// statements that run at start-up (after settings are loaded)
function ccdInitSearch() {
  root.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-search]')) { searchQ = e.target.value; searchOpen = true; srActive = 0; refreshSearch(); syncCcq(); } });
  root.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('[data-search]') && searchQ) { searchOpen = true; refreshSearch(); } });
  root.addEventListener('keydown', (e) => {
    if (!(e.target.matches && e.target.matches('[data-search]'))) return;
    const rows = srRows();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!searchOpen && searchQ) { searchOpen = true; refreshSearch(); }
      const r = srRows(); if (!r.length) return;
      e.preventDefault(); srActive = (srActive + (e.key === 'ArrowDown' ? 1 : -1) + r.length) % r.length; srMark();
    } else if (e.key === 'Enter') {
      const r = rows[Math.min(Math.max(srActive, 0), rows.length - 1)]; if (r) { e.preventDefault(); r.click(); }
    }
  });
  document.addEventListener('keydown', (e) => {   // optional: any printable key starts a search
    if (!S.typeToSearch || drawerOpen || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const t = e.target;
    if (t && t.matches && t.matches('input,textarea,select,[contenteditable],button,a')) return;
    const si = root.querySelector('[data-search]');
    if (si && document.activeElement !== si) { si.focus(); }   // the character is then typed into the box by the browser
  });
  document.addEventListener('keydown', (e) => {   // Enter while results are open (focus not in a field) opens the highlighted one
    if (e.key !== 'Enter' || !searchOpen || !searchQ.trim() || drawerOpen || e.defaultPrevented) return;
    const t = e.target;
    if (t && t.matches && t.matches('input,textarea,select,[contenteditable],button,a')) return;
    const rows = srRows(), r = rows[Math.min(Math.max(srActive, 0), rows.length - 1)];
    if (r) { e.preventDefault(); r.click(); }
  });
  document.addEventListener('keydown', (e) => {   // Esc anywhere on the dashboard jumps to the search box
    if (e.key !== 'Escape' || e.defaultPrevented || drawerOpen) return;
    const t = e.target;
    if (t && t.matches && t.matches('input,textarea,select,[contenteditable]')) return;
    const si = root.querySelector('[data-search]'); if (si) { e.preventDefault(); si.focus(); si.select(); }
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.matches && e.target.matches('[data-search]')) { searchQ = ''; searchOpen = false; e.target.value = ''; refreshSearch(); syncCcq(); e.target.blur(); } });
  document.addEventListener('click', (e) => { if (pinMenu && !(e.target.closest && (e.target.closest('.ccd-pinmenu') || e.target.closest('[data-act="pinmenu"]')))) { pinMenu = null; render(); }
    if (searchOpen && !(e.target.closest && e.target.closest('.ccd-search'))) { searchOpen = false; refreshSearch(); } });

}
