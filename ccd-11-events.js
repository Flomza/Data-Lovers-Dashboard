// Data Lovers Dashboard - Click / change / keyboard handlers.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- events ----------
  const reload = async (feedsOnly = false) => {
    render();
    const coursesP = feedsOnly ? null : loadCourses().then(() => { errors.courses = null; }, (e) => { errors.courses = 'Could not load courses: ' + e.message; }).then(render);   // courses first
    if (coursesP && !warm) await coursesP;   // cold start: coursework needs the class list first
    const used = await loadFeeds();          // warm start: uses the saved class list, so it runs alongside the class refresh
    if (coursesP && warm) {
      await coursesP;
      if (used !== visibleCourses().map((c) => c.id).join(',') + '|' + S.termId) await loadFeeds();   // a class was added or removed meanwhile
    }
    warm = false;
    render();
    saveSnap();
    saveSearchIndex();
  };

  // ----- settings drawer: edits go to a draft; Apply saves them, Cancel throws them away -----
  function openDrawer() { D = clone(S); base = clone(S); nickDraft = {}; editingNick = null; scaleTarget = 'default'; drawerOpen = true; render(); }
  function openWizard() { wizStep = 0; if (drawerOpen) refreshDrawer(); else openDrawer(); }
  function closeDrawer() { wizStep = null; drawerOpen = false; D = null; base = null; nickDraft = {}; editingNick = null; render(); }
  function requestClose() { if (wizStep !== null) return;   // the setup only closes with Skip or Finish
    if (dirtyCount() && !window.confirm('Discard your unsaved settings changes?')) return; closeDrawer(); }
  // a nickname still being typed (pencil open, no tick pressed yet) counts as an edit
  function commitOpenNick() {
    if (!editingNick) return;
    const inp = root.querySelector(`[data-nickin="${editingNick}"]`), c = courseById(editingNick);
    if (inp && c) {
      let v = inp.value.trim();
      if (v === c.name) v = '';
      if (v === (c.nickname || '')) delete nickDraft[editingNick]; else nickDraft[editingNick] = v;
    }
    editingNick = null;
  }
  async function applyDrawer(close) {
    commitOpenNick();
    const keys = dirtyKeys();
    const termChanged = keys.includes('termId'), hiddenChanged = keys.includes('hidden');
    keys.forEach((k) => { S[k] = clone(D[k]); });
    if (keys.some((k) => ['dateOrder', 'dateDelim', 'dateYear', 'timeFmt', 'weekdayFmt'].includes(k))) notifs.forEach((n) => { delete n._pv; });
    await saveSettings();
    // nicknames are written to Canvas itself
    const failed = [], savedNames = [];
    if (Object.keys(nickDraft).length) toast('Saving nickname' + (Object.keys(nickDraft).length > 1 ? 's' : '') + ' to Canvas…');
    for (const [id, nick] of Object.entries(nickDraft)) {
      try {
        if (nick) await apiSend('PUT', `users/self/course_nicknames/${id}`, { nickname: nick });
        else await apiSend('DELETE', `users/self/course_nicknames/${id}`);
        // ask Canvas what it now has, so the dashboard shows the truth (and we notice a write that silently didn't stick)
        let saved = nick || null;
        try { const r = await apiGet(`users/self/course_nicknames/${id}`); saved = (r && r.nickname) || null; } catch (e) { /* DELETE answers 404 when it is gone */ }
        if ((saved || '') !== (nick || '')) throw new Error('Canvas still reports ' + (saved ? `"${saved}"` : 'no nickname'));
        const c = courseById(id); if (c) c.nickname = nick || null;
        delete nickDraft[id];
        savedNames.push(dn(courseById(id)));
      } catch (err) { failed.push(`${dn(courseById(id))} (${err.message})`); }
    }
    notifPage = 0; page = 0; wkInit = true;
    if (termChanged) workCourse = 'all';
    base = clone(S); D = clone(S); editingNick = null;   // what is saved is now the baseline for "unsaved"
    if (failed.length) render();                       // keep the panel open so the failed nickname can be retried
    else if (close) closeDrawer(); else render();
    if (failed.length) toast(`Couldn't save the nickname for ${failed.join(', ')}. Everything else was applied.`);
    else if (savedNames.length) toast(`Nickname saved to Canvas: ${savedNames.join(', ')}`);
    if (termChanged || hiddenChanged) await reload(true);
  }
  function revertAll() { D = clone(base); nickDraft = {}; editingNick = null; refreshDrawer(); }
  // undo one item: put the draft back to the baseline for just that thing
  function undoItem(kind, k) {
    const inList = (arr, v) => (arr || []).includes(v);
    if (kind === 'set') { if (k in base) D[k] = clone(base[k]); else delete D[k]; }
    else if (kind === 'blcat') D.blurCats = inList(base.blurCats, k) ? [...new Set([...D.blurCats, k])] : D.blurCats.filter((x) => x !== k);
    else if (kind === 'tab') D.shortcuts = inList(base.shortcuts, k) ? [...new Set([...D.shortcuts, k])] : D.shortcuts.filter((x) => x !== k);
    else if (kind === 'course') {
      if (base.hidden[k]) D.hidden[k] = true; else delete D.hidden[k];
      if (k in base.credits) D.credits[k] = base.credits[k]; else delete D.credits[k];
      delete nickDraft[k]; if (editingNick === k) editingNick = null;
      D.courseOrder = clone(base.courseOrder || []);
    }
    else if (kind === 'scale') {
      if (k === 'default') D.scale = clone(base.scale);
      else if (base.courseScales[k]) D.courseScales[k] = clone(base.courseScales[k]); else delete D.courseScales[k];
    }
  }
  // add "unsaved" + undo button beside every setting that differs from the baseline
  function decorateDrawer(scope) {
    if (!D || !scope) return;
    if (wizStep !== null) wizFilter(scope);
    const diff = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
    const inList = (arr, v) => (arr || []).includes(v);
    const mk = (kind, k) => { const w = document.createElement('span'); w.className = 'ccd-unsaved'; w.innerHTML = `<span class="ccd-pend">unsaved</span><button type="button" class="ccd-ico ccd-undo" data-act="undo" data-kind="${kind}" data-k="${esc(k)}" title="Undo this change" aria-label="Undo this change">${ICON_UNDO}</button>`; return w; };
    const put = (host, kind, k) => { if (host && !host.querySelector(':scope > .ccd-unsaved')) host.appendChild(mk(kind, k)); };
    scope.querySelectorAll('[data-set]').forEach((el) => { const k = el.dataset.set; if (diff(D[k], base[k])) { const r = el.closest('.ccd-row'); put(r && r.querySelector('label'), 'set', k); } });
    scope.querySelectorAll('[data-setlabel]').forEach((el) => { const k = el.dataset.setlabel; if (diff(D[k], base[k])) put(el, 'set', k); });
    scope.querySelectorAll('[data-blcat]').forEach((el) => { const k = el.dataset.blcat; if (inList(D.blurCats, k) !== inList(base.blurCats, k)) put(el.closest('label'), 'blcat', k); });
    scope.querySelectorAll('[data-tab]').forEach((el) => { const k = el.dataset.tab; if (inList(D.shortcuts, k) !== inList(base.shortcuts, k)) put(el.closest('label'), 'tab', k); });
    scope.querySelectorAll('.ccd-crow[data-cid]').forEach((row) => {
      const id = row.dataset.cid;
      const oi = (arr) => orderedTerm(arr).findIndex((c) => String(c.id) === id);
      if (!!D.hidden[id] !== !!base.hidden[id] || diff(D.credits[id], base.credits[id]) || id in nickDraft || oi(D.courseOrder) !== oi(base.courseOrder)) put(row.querySelector('.ccd-cn-main') || row.querySelector('.ccd-cn'), 'course', id);
    });
    scope.querySelectorAll('[data-scaletarget]').forEach((el) => {
      const t = scaleTarget, d = t === 'default' ? D.scale : D.courseScales[t], b = t === 'default' ? base.scale : base.courseScales[t];
      if (diff(d, b)) { const r = el.closest('.ccd-row'); put(r && r.querySelector('label'), 'scale', t); }
    });
  }
  function drawerClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act;
    if (a === 'closedrawer' || a === 'cancel') return requestClose();
    if (a === 'wizgo') { wizStep = Math.max(0, Math.min(WIZ.length - 1, Number(el.dataset.i) || 0)); refreshDrawer(); const d = root.querySelector('.ccd-drawer'); if (d) d.scrollTop = 0; return; }
    if (a === 'wiznext' || a === 'wizback') { wizStep = Math.max(0, Math.min(WIZ.length - 1, wizStep + (a === 'wiznext' ? 1 : -1))); refreshDrawer(); const d = root.querySelector('.ccd-drawer'); if (d) d.scrollTop = 0; return; }
    if (a === 'wizfinish' || a === 'wizskip') { wizStep = null; S.setupDone = true; saveSettings(); return applyDrawer(true); }
    if (a === 'wizard') { openWizard(); const d = root.querySelector('.ccd-drawer'); if (d) d.scrollTop = 0; return; }
    if (a === 'apply') return applyDrawer(false);
    if (a === 'applyclose') return applyDrawer(true);
    if (a === 'exportset') return exportSettings();
    if (a === 'importset') { const f = root.querySelector('[data-importfile]'); if (f) f.click(); return; }
    if (a === 'revertall') return revertAll();
    if (a === 'undo') { undoItem(el.dataset.kind, el.dataset.k); return refreshDrawer(); }
    if (a === 'jump') { const t = root.querySelector('#' + el.dataset.to); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    asDraft(() => {
      if (a === 'vis') { const id = el.dataset.id; if (S.hidden[id]) delete S.hidden[id]; else S.hidden[id] = true; }
      else if (a === 'nickedit') editingNick = el.dataset.id;
      else if (a === 'nickcancel') editingNick = null;
      else if (a === 'nicksave') {
        const inp = root.querySelector(`[data-nickin="${el.dataset.id}"]`), c = courseById(el.dataset.id);
        let v = (inp ? inp.value : '').trim();
        if (c && v === c.name) v = '';
        if (c && v === (c.nickname || '')) delete nickDraft[el.dataset.id]; else nickDraft[el.dataset.id] = v;
        editingNick = null;
      }
      else if (a === 'customscale') S.courseScales[scaleTarget] = S.scale.map((x) => ({ ...x }));
      else if (a === 'removescale') delete S.courseScales[scaleTarget];
      else if (a === 'addscale') setEditScale([...editScale(), { letter: '?', min: 0, pts: 0 }]);
      else if (a === 'delscale') { const sc = sortedScale(editScale()); sc.splice(Number(el.dataset.i), 1); setEditScale(sc); }
      else if (a === 'resetscale') S.scale = DEF_SCALE.map((x) => ({ ...x }));
      else if (a === 'resetorder') S.courseOrder = [];
      else if (a === 'mdup' || a === 'mddown') {
        const i = Number(el.dataset.i), j = i + (a === 'mdup' ? -1 : 1), f = S.mdFields;
        if (j >= 0 && j < f.length) { [f[i], f[j]] = [f[j], f[i]]; }
      }
      else if (a === 'mvup' || a === 'mvdown') {
        const ids = orderedTerm().map((c) => String(c.id)), i = ids.indexOf(String(el.dataset.id)), j = i + (a === 'mvup' ? -1 : 1);
        if (i >= 0 && j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; S.courseOrder = [...ids, ...(S.courseOrder || []).map(String).filter((x) => !ids.includes(x))]; }
      }
    });
    refreshDrawer();
    if (a === 'nickedit') { const i = root.querySelector('[data-nickin]'); if (i) { i.focus(); i.select(); } }
  }
  function drawerChange(e) {
    const t = e.target;
    if (t.dataset && t.dataset.importfile !== undefined) { if (t.files && t.files[0]) importSettings(t.files[0]); t.value = ''; return; }
    if (t.dataset.nickin) { const c = courseById(t.dataset.nickin); if (c) { let v = t.value.trim(); if (v === c.name) v = ''; if (v === (c.nickname || '')) delete nickDraft[c.id]; else nickDraft[c.id] = v; } return; }
    asDraft(() => {
      if (t.dataset.teach) {   // which teachers a class card shows
        const [cid, tid] = t.dataset.teach.split('|'), h = Object.assign({}, S.teacherHide[cid] || {});
        if (t.checked) delete h[tid]; else h[tid] = true;
        S.teacherHide = Object.assign({}, S.teacherHide, { [cid]: h });
        if (!Object.keys(h).length) delete S.teacherHide[cid];
      }
      else if (t.dataset.zero) {   // "No credit": 0 credits; untick to go back to the default
        const cr = Object.assign({}, S.credits);
        if (t.checked) cr[t.dataset.zero] = 0; else delete cr[t.dataset.zero];
        S.credits = cr;
      }
      else if (t.dataset.credits) S.credits[t.dataset.credits] = Math.max(0, parseFloat(t.value) || 0);
      else if (t.dataset.mdfmt) { const f = S.mdFields.find((x) => x.id === t.dataset.mdfmt); if (f) f.fmt = t.value; }
      else if (t.dataset.mdtog) { const f = S.mdFields.find((x) => x.id === t.dataset.mdtog); if (f) f.on = t.checked; }
      else if (t.dataset.blcat) S.blurCats = t.checked ? [...new Set([...S.blurCats, t.dataset.blcat])] : S.blurCats.filter((k) => k !== t.dataset.blcat);
      else if (t.dataset.tab) S.shortcuts = t.checked ? [...S.shortcuts, t.dataset.tab] : S.shortcuts.filter((k) => k !== t.dataset.tab);
      else if (t.dataset.sc !== undefined) {
        const sc = sortedScale(editScale()); const g = sc[Number(t.dataset.sc)]; const f = t.dataset.f;
        g[f] = f === 'letter' ? t.value : parseFloat(t.value) || 0; setEditScale(sc);
      }
      else if (t.matches('[data-scaletarget]')) scaleTarget = t.value;
      else if (t.dataset.set) {
        const k = t.dataset.set;
        if (t.type === 'checkbox') S[k] = t.checked;
        else if (t.type === 'number') S[k] = Math.max(0, parseFloat(t.value) || 0);
        else if (k === 'weekStart' || k === 'blurPx') S[k] = Number(t.value);
        else S[k] = t.value;
      }
    });
    refreshDrawer();
  }
  // ----- "More" menu: opens on hover, placed with fixed coordinates so it never hides under the sidebar or off-screen -----
  function openMore(box) {
    const btn = box.querySelector('.ccd-more-btn'), menu = box.querySelector('.ccd-menu');
    if (!btn || !menu) return;
    box.classList.add('hov');
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight, m = 8;
    let left = Math.min(r.left, window.innerWidth - w - m);
    left = Math.max(m, left);
    let top = r.bottom - 2;
    if (top + h > window.innerHeight - m) top = Math.max(m, r.top - h + 2);
    menu.style.left = left + 'px'; menu.style.top = top + 'px';
  }

// statements that run at start-up (after settings are loaded)
function ccdInitEvents() {
  root.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.nickin) return;
    if (e.key === 'Enter') { e.preventDefault(); const b = root.querySelector('[data-act="nicksave"]'); if (b) b.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editingNick = null; refreshDrawer(); }
  });

  root.addEventListener('click', async (e) => {
    if (drawerOpen && (e.target.closest('.ccd-drawer') || e.target.closest('.ccd-scrim'))) {
      if (e.target.closest('.ccd-scrim')) return requestClose();
      return drawerClick(e);
    }
    const link = e.target.closest('a[data-ann]');
    if (link) { dismissed.add(link.dataset.ann); saveDismissed(); return; } // let navigation proceed
    const el = e.target.closest('[data-act]');
    if (!el) {
      root.querySelectorAll('.ccd-more.open').forEach((d) => { if (!d.contains(e.target)) d.classList.remove('open'); });
      return;
    }
    const a = el.dataset.act;
    if (a === 'blur') { S.blurOn = !S.blurOn; saveSettings(); render(); }
    else if (a === 'refresh') { tabsCache = {}; await reload(); }
    else if (a === 'drawer') openDrawer();
    else if (a === 'wfirst') { wkInit = false; page = 0; render(); }
    else if (a === 'wlast') { page = 0; wkInit = 'last'; render(); }   // last page of the sorted list, before undated/ungraded items
    else if (a === 'wprev') { wkInit = false; page--; render(); }
    else if (a === 'wnext') { wkInit = false; page++; render(); }
    else if (a === 'nfirst') { notifPage = 0; render(); }
    else if (a === 'nlast') { notifPage = 1e9; render(); }
    else if (a === 'nprev') { notifPage = Math.max(0, notifPage - 1); render(); }
    else if (a === 'nnext') { notifPage++; render(); }
    else if (a === 'copynmd') await copyNotifMd();
    else if (a === 'copyweek') { const md = buildMarkdown(el.dataset.wk); await copyText(md, `Copied ${lastMdN} items from this week`); }
    else if (a === 'copywork') { const w = workAll.find((x) => x.key === el.dataset.key); if (w) await copyText(workLine(w) + '\n', 'Copied assignment'); }
    else if (a === 'copynotif') { const n = notifs.find((x) => x.key === el.dataset.key); if (n) await copyText(await notifMd(n), 'Copied notification'); }
    else if (a === 'wfchip') { S.workFilters = toggleIn(S.workFilters, el.dataset.v); page = 0; wkInit = true; saveSettings(); render(); }
    else if (a === 'ntchip') { S.notifTypes = toggleIn(S.notifTypes, el.dataset.v); notifPage = 0; saveSettings(); render(); }
    else if (a === 'dlnmd') await downloadNotifMd();
    else if (a === 'dismiss') { dismissed.add(el.dataset.id); saveDismissed(); render(); }
    else if (a === 'dismissall') { announcements.forEach((x) => dismissed.add(String(x.id))); saveDismissed(); render(); }
    else if (a === 'copymd') await copyMd();
    else if (a === 'pinmenu') {
      const r = el.getBoundingClientRect(), key = el.dataset.key;
      hidePop(); pinMenu = pinMenu && pinMenu.key === key ? null : { key, custom: false, x: Math.max(8, Math.min(r.right - 250, window.innerWidth - 262)), y: Math.min(r.bottom + 4, window.innerHeight - 150) };
      render();
    }
    else if (a === 'pinset') { S.pins[pinMenu.key] = el.dataset.mode === 'current' ? { mode: 'current' } : { mode: 'fixed', week: wkOf(new Date()) }; pinMenu = null; wkInit = true; saveSettings(); render(); toast(el.dataset.mode === 'current' ? 'Pinned to the current week' : 'Pinned to this week'); }
    else if (a === 'pincustom') { pinMenu.custom = !pinMenu.custom; if (pinMenu.custom) pinMenu.y = Math.max(8, Math.min(pinMenu.y, window.innerHeight - 380)); render(); }
    else if (a === 'pinweek') { const k = Number(el.dataset.wk); S.pins[pinMenu.key] = { mode: 'fixed', week: k }; pinMenu = null; wkInit = true; saveSettings(); render(); toast(`Pinned to the week of ${weekText(k)}`); }
    else if (a === 'wtoday') { jumpToday = true; wkInit = true; page = 0; render(); }
    else if (a === 'pinclear') { delete S.pins[pinMenu.key]; pinMenu = null; saveSettings(); render(); }
    else if (a === 'dlcsv') downloadCsv();
  });

  root.addEventListener('change', async (e) => {
    if (drawerOpen && e.target.closest('.ccd-drawer')) return drawerChange(e);
    const t = e.target;
    if (t.dataset.set) {
      const k = t.dataset.set;
      if (k === 'termId') { S.termId = t.value; page = 0; wkInit = true; workCourse = 'all'; saveSettings(); await reload(true); }
    }
    else if (t.matches('[data-goto]')) {
      const v = Math.max(1, Math.floor(Number(t.value) || 1)) - 1;
      if (t.dataset.goto === 'w') { wkInit = false; page = v; } else notifPage = v;
      render();
    }
    else if (t.matches('[data-ns]')) { S.notifSort = t.value; notifPage = 0; saveSettings(); render(); }
    else if (t.matches('[data-sort]')) { S.sortBy = t.value; page = 0; wkInit = true; saveSettings(); render(); }
    else if (t.matches('[data-wc]')) { workCourse = t.value; page = 0; wkInit = true; render(); }
  });

  root.addEventListener('mouseover', (e) => { const b = e.target.closest && e.target.closest('.ccd-more'); if (b && !b.classList.contains('hov')) openMore(b); });
  root.addEventListener('focusin', (e) => { const b = e.target.closest && e.target.closest('.ccd-more'); if (b) openMore(b); });
  root.addEventListener('mouseout', (e) => { const b = e.target.closest && e.target.closest('.ccd-more'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('hov'); });
  root.addEventListener('focusout', (e) => { const b = e.target.closest && e.target.closest('.ccd-more'); if (b && !b.contains(e.relatedTarget)) b.classList.remove('hov'); });
  window.addEventListener('scroll', () => root.querySelectorAll('.ccd-more.hov').forEach((b) => b.classList.remove('hov')), true);

}
