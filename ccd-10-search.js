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
      ['Assignments', workAll.filter((w) => hit(`${w.title} ${cn(w.courseId)}`)).map((w) => ({ url: w.url, t: mt('assign', w.title), s: `${mt('courses', cn(w.courseId))} · ${w.date ? fmtDate(w.date) : 'no due date'}`, bl: 'assign', pin: w.key }))],
      ['Notifications', notifs.filter((n) => hit(`${n.title} ${noteText(n)} ${cn(n.courseId)}`)).map((n) => ({ url: n.url, t: mt('ntitle', n.title), s: `${KIND[n.kind]} · ${fmtDate(n.date)} · ${mt('courses', cn(n.courseId))}`, bl: 'ntitle' }))],
    ];
    let ri = -1;
    const total = groups.reduce((a, g) => a + g[1].length, 0);
    if (!total) return `<div class="ccd-srbox"><div class="ccd-srnone">No matches for "${esc(searchQ.trim())}"</div></div>`;
    return `<div class="ccd-srbox"><div class="ccd-srhint">↑ ↓ to move · <b>Enter</b> opens the highlighted result · <b>→</b> on an assignment to pin it · Esc to close</div>${groups.filter((g) => g[1].length).map(([name, list]) => `<div class="ccd-srgrp">${name} <small>${list.length}</small></div>${list.slice(0, 6).map((r) => { const act = ++ri === srActive; const a = `<a class="ccd-srrow${act ? ' active' : ''}${act && r.pin && srFocus === 'pin' ? ' pinfocus' : ''}" href="${esc(r.url)}"><span data-bl="${r.bl}">${esc(r.t)}</span><small>${esc(r.s)}</small></a>`;
      if (!r.pin) return a;
      const pinned = !!S.pins[r.pin];
      return `<div class="ccd-srline">${a}<button class="ccd-srpin${pinned ? ' on' : ''}${act && srFocus === 'pin' ? ' kbd' : ''}" data-sract="pin" data-key="${esc(r.pin)}" data-ri="${ri}" title="${pinned ? 'Pinned - change or unpin' : 'Pin to a week'} (→ then Enter)" aria-label="Pin">${ICON_PIN}</button></div>${srMenu && srMenu.key === r.pin ? srMenuHtml() : ''}`; }).join('')}${list.length > 6 ? `<div class="ccd-srmore">+${list.length - 6} more: refine your search</div>` : ''}`).join('')}</div>`;
  }
  // ----- pinning from the search results (keyboard: → to the pin, Enter, ↑ ↓ Enter to choose, ← or Esc to step back) -----
  let srFocus = 'row', srMenu = null;   // srMenu: { key, i (highlighted choice), custom (week list open) }
  function srMenuItems() {
    const pin = S.pins[srMenu.key], cur = wkOf(new Date()), pw = pin && pin.mode === 'fixed' ? pinWeekOf(pin) : null;
    const items = [
      { kind: 'fixed', label: 'Pin to this week only', sub: `Week of ${weekText(cur)}`, on: pw === cur },
      { kind: 'current', label: 'Always pin to the current week', sub: `Follows you; now ${weekText(cur)}`, on: !!pin && pin.mode === 'current' },
      { kind: 'custom', label: `Pin to custom week ${srMenu.custom ? '▾' : '▸'}`, sub: pw !== null && pw !== cur ? `Pinned to ${weekText(pw)}` : 'Choose any week of the term', on: pw !== null && pw !== cur },
    ];
    if (srMenu.custom) termWeeks().forEach((k) => items.push({ kind: 'week', wk: k, label: weekText(k) + (k === cur ? ' (this week)' : ''), on: pw === k, week: true }));
    if (pin) items.push({ kind: 'clear', label: 'Unpin' });
    return items;
  }
  function srMenuHtml() {
    return `<div class="ccd-srmenu">${srMenuItems().map((it, i) => `<button class="ccd-sropt${it.week ? ' wk' : ''}${i === srMenu.i ? ' active' : ''}${it.on ? ' on' : ''}" data-sract="opt" data-i="${i}">${it.on ? '✓ ' : ''}${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('')}</div>`;
  }
  function srChoose(i) {
    const items = srMenuItems(), it = items[i], key = srMenu.key;
    if (!it) return;
    if (it.kind === 'custom') {   // open (or close) the list of weeks, starting on the pinned week or this week
      srMenu.custom = !srMenu.custom;
      const list = srMenuItems(), pin = S.pins[key], want = pin && pin.mode === 'fixed' ? pinWeekOf(pin) : wkOf(new Date());
      const j = list.findIndex((x) => x.kind === 'week' && x.wk === want);
      srMenu.i = srMenu.custom && j >= 0 ? j : list.findIndex((x) => x.kind === 'custom');
      refreshSearch(); srScrollMenu(); return;
    }
    let msg;
    if (it.kind === 'clear') { delete S.pins[key]; msg = 'Unpinned'; }
    else if (it.kind === 'current') { S.pins[key] = { mode: 'current' }; msg = 'Pinned to the current week'; }
    else { const k = it.kind === 'week' ? it.wk : wkOf(new Date()); S.pins[key] = { mode: 'fixed', week: k }; msg = `Pinned to the week of ${weekText(k)}`; }
    srMenu = null; srFocus = 'pin'; wkInit = true;
    saveSettings(); render(); toast(msg);
  }
  const srScrollMenu = () => { const b = root.querySelector('.ccd-sropt.active'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); };
  const srPinOf = (i) => { const r = srRows()[i]; const b = r && r.parentElement && r.parentElement.classList.contains('ccd-srline') ? r.parentElement.querySelector('.ccd-srpin') : null; return b ? b.dataset.key : null; };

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
  root.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('[data-search]')) { searchQ = e.target.value; searchOpen = true; srActive = 0; srFocus = 'row'; srMenu = null; refreshSearch(); syncCcq(); } });
  root.addEventListener('focusin', (e) => { if (e.target.matches && e.target.matches('[data-search]') && searchQ) { searchOpen = true; refreshSearch(); } });
  root.addEventListener('keydown', (e) => {
    if (!(e.target.matches && e.target.matches('[data-search]'))) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (srMenu) {   // choosing where to pin
      const n = srMenuItems().length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); srMenu.i = (srMenu.i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; refreshSearch(); srScrollMenu(); return; }
      if (e.key === 'Enter') { stop(); srChoose(srMenu.i); return; }
      if (e.key === 'Escape' || e.key === 'ArrowLeft') {
        stop();
        if (srMenu.custom) { srMenu.custom = false; srMenu.i = srMenuItems().findIndex((x) => x.kind === 'custom'); }
        else { srMenu = null; srFocus = 'pin'; }
        refreshSearch(); return;
      }
      return;
    }
    if (srFocus === 'pin') {   // on the pin button of the highlighted assignment
      if (e.key === 'Enter') { const k = srPinOf(srActive); if (k) { stop(); srMenu = { key: k, i: 0, custom: false }; refreshSearch(); return; } }
      if (e.key === 'ArrowLeft' || e.key === 'Escape') { stop(); srFocus = 'row'; refreshSearch(); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') srFocus = 'row';
    } else if (e.key === 'ArrowRight' && srPinOf(srActive) && e.target.selectionStart === e.target.value.length) { stop(); srFocus = 'pin'; refreshSearch(); return; }
    const rows = srRows();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!searchOpen && searchQ) { searchOpen = true; refreshSearch(); }
      const r = srRows(); if (!r.length) return;
      e.preventDefault(); srActive = (srActive + (e.key === 'ArrowDown' ? 1 : -1) + r.length) % r.length; srMark();
    } else if (e.key === 'Enter') {
      const r = rows[Math.min(Math.max(srActive, 0), rows.length - 1)]; if (r) { e.preventDefault(); r.click(); }
    }
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-sract]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.sract === 'pin') { srActive = Number(b.dataset.ri); srFocus = 'pin'; srMenu = srMenu && srMenu.key === b.dataset.key ? null : { key: b.dataset.key, i: 0, custom: false }; refreshSearch(); }
    else if (b.dataset.sract === 'opt') srChoose(Number(b.dataset.i));
    const si = root.querySelector('[data-search]'); if (si) si.focus();
  }, true);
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
