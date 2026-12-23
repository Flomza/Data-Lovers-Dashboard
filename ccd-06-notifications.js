// Data Lovers Dashboard - Notification lists, hover popup and notification exports.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // feedback with no commenter shows the label "Grade posted" where a name would be: it is not a name, so it blurs with notification titles
  const senderCat = (n) => (n.kind === 'feedback' && n.sender === 'Grade posted' ? 'ntitle' : 'people');

  // ---------- notifications (announcements + recent feedback + inbox) ----------
  const ICON_EYE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const ICON_EYE_OFF = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.7 10.7 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/><path d="M14.1 14.1A3 3 0 0 1 9.9 9.9"/></svg>';
  const ICON_PENCIL = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const ICON_UNDO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/></svg>';
  const ICON_CHECK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  const ICON_X = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const ICON_COPY = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
  const ICON_DL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg>';
  const hTools = (copyAct, dlAct, what, extra = '') => `<span class="ccd-h-tools">${extra}<button class="ccd-ico" data-act="${copyAct}" title="Copy ${what} as markdown">${ICON_COPY}</button><button class="ccd-ico" data-act="${dlAct}" title="Download ${what} as a .md file">${ICON_DL}</button></span>`;
  const oneBtn = (act, key, what) => `<button class="ccd-ico ccd-copy1" data-act="${act}" data-key="${esc(key)}" title="Copy this ${what}">${ICON_COPY}</button>`;
  const toggleIn = (arr, v) => (arr.includes(v) ? (arr.length > 1 ? arr.filter((x) => x !== v) : arr) : [...arr, v]);   // always keep at least one
  const chips = (cur, act, opts) => `<div class="ccd-chips">${opts.map(([v, l]) => `<button class="ccd-chip ${cur.includes(v) ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  async function copyText(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); } catch (e) { toast('Copy failed - allow clipboard access'); }
  }
  // ----- clickable links: [text](url) from HTML anchors AND bare https:// URLs -----
  const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s<>()\[\]]*[^\s<>()\[\].,;:!?'"])/g;
  function segmentsOf(str) {
    const segs = []; let last = 0, m;
    LINK_RE.lastIndex = 0;
    while ((m = LINK_RE.exec(str))) {
      if (m.index > last) segs.push({ t: str.slice(last, m.index) });
      segs.push(m[1] ? { t: m[1], href: m[2] } : { t: m[3], href: m[3] });
      last = LINK_RE.lastIndex;
    }
    if (last < str.length) segs.push({ t: str.slice(last) });
    return segs;
  }
  const isExternal = (h) => { try { return new URL(h).origin !== ORIGIN; } catch (e) { return true; } };
  function renderSegs(segs, max) {            // HTML string, truncated by visible characters
    let left = max, out = '';
    for (const sg of segs) {
      if (left <= 0) { out += '…'; break; }
      let t = sg.t, cut = false;
      if (t.length > left) { t = t.slice(0, left); cut = true; }
      out += sg.href ? `<a class="ccd-link" href="${esc(sg.href)}"${isExternal(sg.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>` : esc(t);
      left -= t.length;
      if (cut) { out += '…'; break; }
    }
    return out;
  }
  function fillSegs(parent, str) {            // DOM version (used by the hover popup), no truncation
    segmentsOf(str).forEach((sg) => {
      if (!sg.href) { parent.appendChild(document.createTextNode(sg.t)); return; }
      const a = document.createElement('a');
      a.className = 'ccd-link'; a.href = sg.href; a.textContent = sg.t;
      if (isExternal(sg.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      parent.appendChild(a);
    });
  }
  function previewHtml(n, max) {
    if (n._pv === undefined) {
      const t = n.kind === 'announcement' ? htmlToText(n.html, true) : n.kind === 'feedback' ? n.commentLines.join(' ').replace(/\*\*/g, '') : String(n.text || '');
      n._pv = rd(t).replace(/\s+/g, ' ').trim();
    }
    if (blurring('messages') || (n.kind === 'feedback' && blurring('feedback'))) return esc(shield(n._pv, lorem(Math.min(n._pv.length, max))));
    return renderSegs(segmentsOf(n._pv), max);
  }
  const KIND = { announcement: 'Announcement', feedback: 'Feedback', inbox: 'Inbox' };
  const isNewAnn = (n) => n.kind === 'announcement' && !dismissed.has(n.id);
  const escMd = (t) => String(t).replace(/\s*\n\s*/g, ' ').replace(/([\[\]])/g, '\\$1');

  function selectedNotifs() {
    let base = notifs.filter((n) => S.notifTypes.includes(n.kind));
    const total = base.length;
    if (S.notifRange === 'latest') base = base.slice(0, Math.max(1, Number(S.notifCount) || 25));   // newest N first, then sorted below
    const cmp = {
      date_desc: (a, b) => b.date - a.date, date_asc: (a, b) => a.date - b.date,
      az: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true }),
      za: (a, b) => b.title.localeCompare(a.title, undefined, { sensitivity: 'base', numeric: true }),
    }[S.notifSort] || ((a, b) => b.date - a.date);
    return { items: [...base].sort(cmp), total };
  }


  function fbStatsHtml(n) {
    if (fillerOn('feedback')) {
      const fake = '<div class="ccd-fb" data-bl="feedback"><b>00/00</b> · 00.0% · worth 0.00% · <b>earned 0.00%</b></div><div class="ccd-fb-grade" data-bl="feedback">Course 00.00% → 00.00% <span>0.00</span></div>';
      if (S.blurHover !== 'real') return fake;
      realHtmlReg.push(fbStatsReal(n));   // hovering swaps the whole block for the real markup
      return `<div class="bl-h" data-hreg="${realHtmlReg.length - 1}">${fake}</div>`;
    }
    return fbStatsReal(n);
  }
  function fbStatsReal(n) {
    if (n.score == null || n.points == null) return n.scoreLine ? `<div class="ccd-fb" data-bl="feedback">${esc(n.scoreLine)}</div>` : '';
    const pct = n.points ? (100 * n.score / n.points).toFixed(1) + '%' : '';
    const i = n.impact;
    let l1 = n.points === 0 ? `<b>${esc(n.score)} pts</b> · extra credit` : `<b>${esc(n.score)}/${esc(n.points)}</b>${pct ? ' · ' + pct : ''}`;
    if (i && i.weight != null) l1 += ` · worth ${i.weight.toFixed(2)}% · <b>earned ${i.earned.toFixed(2)}%</b>`;
    let l2 = '';
    if (n.regrade) { const d = n.regrade.to - n.regrade.from; l2 += `<div class="ccd-fb-grade" data-bl="feedback">Regraded: ${esc(n.regrade.from)} → ${esc(n.regrade.to)} <span class="${d < 0 ? 'down' : 'up'}">${d >= 0 ? '+' : ''}${+d.toFixed(2)} pts</span></div>`; }
    if (i && i.after != null) {
      if (i.before != null) {
        const d = i.after - i.before;
        l2 += `<div class="ccd-fb-grade" data-bl="feedback">Course ${i.before.toFixed(2)}% → ${i.after.toFixed(2)}% <span class="${d < 0 ? 'down' : 'up'}">${d >= 0 ? '▲ +' : '▼ '}${d.toFixed(2)}</span></div>`;
      } else l2 += `<div class="ccd-fb-grade" data-bl="feedback">Course grade now ${i.after.toFixed(2)}%</div>`;
    }
    return `<div class="ccd-fb" data-bl="feedback">${l1}</div>${l2}${i && i.note ? `<div class="ccd-fb-grade" data-bl="feedback">${esc(i.note)}</div>` : ''}${i && i.diff ? `<div class="ccd-fb-grade" data-bl="feedback">${esc(i.diff)}</div>` : ''}`;
  }

  function notifHtml(n, big) {
    const c = n.courseId ? courseById(n.courseId) : null;
    const when = `${fmtDate(n.date)} ${fmtTime(n.date)}`;
    return `<div class="ccd-ann ccd-notif" data-nk="${esc(n.key)}" data-kind="${n.kind}">
      ${oneBtn('copynotif', n.key, 'notification')}
      <a class="ccd-ann-title ${n.unread ? 'unread' : ''}" data-bl="ntitle" ${n.kind === 'announcement' ? `data-ann="${esc(n.id)}"` : ''} href="${esc(n.url)}">${n.unread ? '<span class="ccd-unread">●</span> ' : ''}${esc(mt('ntitle', n.title))}</a>
      <div class="ccd-ann-meta"><span class="ccd-kind ccd-kind-${n.kind}">${KIND[n.kind]}</span>${c ? `<span style="color:${esc(c.color)}">●</span> <span data-bl="courses">${esc(mt('courses', dn(c)))}</span> · ` : ''}${n.sender ? `<span data-bl="${senderCat(n)}">${esc(mt(senderCat(n), n.sender))}</span> · ` : ''}${esc(when)}</div>
      ${n.kind === 'feedback' ? fbStatsHtml(n) : ''}
      ${(() => { const pv = previewHtml(n, 700); return pv ? `<div class="ccd-ann-body ccd-clamp3" data-bl="messages${n.kind === 'feedback' ? ' feedback' : ''}">${pv}</div>` : ''; })()}
      ${big ? `<div class="ccd-ann-actions"><button data-act="dismiss" data-id="${esc(n.id)}">Dismiss</button></div>` : ''}
    </div>`;
  }

  function renderNotifToolbar() {
    const opt = (cur, arr) => arr.map(([v, l, t]) => `<option value="${v}" ${cur === v ? 'selected' : ''} title="${t || l}">${l}</option>`).join('');
    return `<div class="ccd-toolbar">
      ${chips(S.notifTypes, 'ntchip', [['announcement', 'Announcements'], ['feedback', 'Feedback'], ['inbox', 'Inbox']])}
      <select class="ccd-mini" data-ns title="Sort">${opt(S.notifSort, [['date_desc', 'Newest', 'Newest first'], ['date_asc', 'Oldest', 'Oldest first'], ['az', 'A–Z', 'A to Z'], ['za', 'Z–A', 'Z to A']])}</select>
    </div>`;
  }

  function renderNotifs() {
    const has = (k) => S.notifTypes.includes(k), errs = [];
    if (errors.ann && has('announcement')) errs.push('announcements: ' + errors.ann);
    if (errors.fb && has('feedback')) errs.push('recent feedback: ' + errors.fb);
    if (errors.inbox && has('inbox')) errs.push('inbox: ' + errors.inbox);
    let html = errs.length ? `<div class="ccd-err">Couldn't load ${esc(errs.join('; '))}</div>` : '';
    const { items, total } = selectedNotifs();
    if (!items.length) return html + `<div class="ccd-empty">Nothing to show for this selection.</div>`;
    const fresh = items.filter(isNewAnn), rest = items.filter((n) => !isNewAnn(n));
    const per = Math.max(1, Number(S.notifPerPage) || 10), pages = Math.max(1, Math.ceil(rest.length / per));
    notifPage = Math.min(notifPage, pages - 1);
    if (fresh.length && notifPage === 0) {   // new announcements always sit on top of the first page
      html += `<div class="ccd-new"><div class="ccd-new-head"><span>● ${fresh.length} new announcement${fresh.length > 1 ? 's' : ''}</span>
        <button data-act="dismissall">Dismiss all</button></div>${fresh.map((n) => notifHtml(n, true)).join('')}</div>`;
    }
    const slice = rest.slice(notifPage * per, notifPage * per + per);
    queueHydrate([...(notifPage === 0 ? fresh : []), ...slice]);
    if (slice.length) html += (fresh.length && notifPage === 0 ? '<div class="ccd-sub">Earlier</div>' : '') + slice.map((n) => notifHtml(n, false)).join('');
    if (rest.length > per) html += pagerHtml('n', notifPage, pages, `${notifPage * per + 1}–${Math.min(rest.length, notifPage * per + per)} of ${rest.length}`);
    return html;
  }

  // ----- hover popup with the full message -----
  const pop = document.createElement('div');
  let hoverKey = null, hideT = null;
  const hidePop = () => { pop.style.display = 'none'; hoverKey = null; };
  const schedHide = () => { clearTimeout(hideT); hideT = setTimeout(hidePop, 180); };
  let popNotif = null, popEl = null;
  function renderTo(d, n, expanded) {          // "To: You, A, B, plus 21 others" - hover the "plus" part to list everyone
    d.textContent = `${n.toLabel}: `;
    const names = (n.toNames || []).map((x) => mt('people', x)), extra = names.length - MAX_TO;
    if (expanded || extra <= 0) { d.appendChild(document.createTextNode(names.length ? names.join(', ') : mt('people', n.toLine))); return; }
    d.appendChild(document.createTextNode(names.slice(0, MAX_TO).join(', ') + ', '));
    const sp = document.createElement('span');
    sp.className = 'ccd-others'; sp.textContent = `plus ${extra} other${extra > 1 ? 's' : ''}`; sp.title = 'Hover to see everyone';
    d.appendChild(sp);
  }
  function fillPop(n, body) {
    const c = n.courseId ? courseById(n.courseId) : null;
    pop.innerHTML = '';
    const mk = (cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; pop.appendChild(d); };
    const mk2 = (cls, cat, parts) => { const d = document.createElement('div'); d.className = cls; if (cat) d.dataset.bl = cat; parts.forEach((x) => { if (typeof x === 'string') d.appendChild(document.createTextNode(x)); else { const sp = document.createElement('span'); sp.dataset.bl = x[0]; sp.textContent = x[1]; d.appendChild(sp); } }); pop.appendChild(d); };
    syncBlur(pop); pop.classList.add('ccd-pop');
    mk2('ccd-pop-title', 'ntitle', [mt('ntitle', n.title)]);
    mk2('ccd-pop-meta', '', [KIND[n.kind], ...(c ? [' · ', ['courses', mt('courses', dn(c))]] : []), ...(n.sender ? [' · ', [senderCat(n), mt(senderCat(n), n.sender)]] : []), ` · ${fmtDate(n.date)} ${fmtTime(n.date)}`]);
    popNotif = n;
    if (n.kind === 'inbox' && n.toLine) { const d = document.createElement('div'); d.className = 'ccd-pop-meta ccd-pop-to'; d.dataset.bl = 'people'; renderTo(d, n, false); pop.appendChild(d); }
    const b = document.createElement('div');
    b.className = 'ccd-pop-body'; b.dataset.bl = n.kind === 'feedback' ? 'messages feedback' : 'messages';
    const bodyFiller = (blurring('messages') || (n.kind === 'feedback' && blurring('feedback')));
    fillSegs(b, bodyFiller ? shield(String(body), lorem(Math.min(String(body).length, 1200))) : body);
    pop.appendChild(b);
    markBlur(pop);
  }
  // ----- hover popup for a coursework item: details + the assignment's instructions -----
  const SUB_TYPES = { online_upload: 'File upload', online_text_entry: 'Text entry', online_url: 'Website URL', online_quiz: 'Quiz', discussion_topic: 'Discussion', media_recording: 'Media recording', student_annotation: 'Annotation', on_paper: 'On paper', external_tool: 'External tool', wiki_page: 'Page', none: 'No submission' };
  const descLoading = {};
  async function loadDesc(w) {   // instructions missing (e.g. painted from the saved copy): fetch this one assignment
    if (w.desc !== undefined) return w.desc;
    if (!descLoading[w.key]) descLoading[w.key] = apiGet(`courses/${w.courseId}/assignments/${w.assignId || w.key.split(':')[1]}`).then((a) => (a && a.description) || '', () => null);
    const d = await descLoading[w.key];
    if (d != null) w.desc = d; else delete descLoading[w.key];
    return d;
  }
  function fillWorkPop(w, body) {
    const c = courseById(w.courseId);
    pop.innerHTML = '';
    const line = (cls, parts) => { const d = document.createElement('div'); d.className = cls; parts.forEach((x) => { if (typeof x === 'string') d.appendChild(document.createTextNode(x)); else { const sp = document.createElement('span'); sp.dataset.bl = x[0]; sp.textContent = x[1]; d.appendChild(sp); } }); pop.appendChild(d); };
    syncBlur(pop); pop.classList.add('ccd-pop');
    line('ccd-pop-title', [['assign', mt('assign', w.title)]]);
    line('ccd-pop-meta', ['Assignment', ...(c ? [' · ', ['courses', mt('courses', dn(c))]] : []), ' · ', w.date ? `Due ${fmtDate(w.date)} ${fmtTime(w.date)}` : 'No due date']);
    const wt = w.weightPct != null ? `${mt('points', w.weightPct < 0.01 ? '<0.01' : w.weightPct.toFixed(2))}% of grade` : 'not graded';
    line('ccd-pop-meta', ['Points: ', ['points', w.points != null ? `${mt('points', String(w.points))} pts · ${wt}` : `— · ${wt}`]]);
    const status = w.excused ? 'Excused' : w.missing ? 'Missing' : w.complete ? (w.late ? 'Submitted late' : 'Submitted') : 'Not submitted';
    line('ccd-pop-meta', [`Status: ${status}`, ...(w.score != null ? [' · Score ', ['points', `${mt('points', String(w.score))}${w.points != null ? ' / ' + mt('points', String(w.points)) : ''}`]] : [])]);
    const types = (w.subTypes || []).map((t) => SUB_TYPES[t] || t.replace(/_/g, ' '));
    if (types.length) line('ccd-pop-meta', [`Submit: ${types.join(', ')}`]);
    const rd2 = recDate(w);
    if (rd2) line('ccd-pop-meta', [`Finish by: ${fmtDate(rd2)} ${fmtTime(rd2)}`]);
    if (w.pinned) line('ccd-pop-meta', [`Pinned to the week of ${weekText(w.pinWeek)}`]);
    const b = document.createElement('div');
    b.className = 'ccd-pop-body'; b.dataset.bl = 'instr';
    fillSegs(b, blurring('instr') ? shield(String(body), lorem(Math.min(String(body).length, 1200))) : body);
    pop.appendChild(b);
    markBlur(pop);
  }
  function placePop(el) {
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    let left;
    if (el.classList.contains('ccd-item')) { left = r.right + 4; if (left + w > window.innerWidth - 8) left = r.left - w - 4; }   // coursework: prefer the right side
    else { left = r.left - w; if (left < 8) left = Math.min(r.right, window.innerWidth - w - 8); }   // notifications: prefer the left side (column is on the right)
    const top = Math.min(r.top, window.innerHeight - h - 8);
    pop.style.left = Math.max(8, left) + 'px';
    pop.style.top = Math.max(8, top) + 'px';
  }

// statements that run at start-up (after settings are loaded)
function ccdInitNotifications() {
  pop.className = 'ccd-pop';
  pop.style.display = 'none';   // attached to the page on first hover (document.body doesn't exist yet at document_start)
  pop.addEventListener('mouseenter', () => clearTimeout(hideT));
  pop.addEventListener('mouseleave', schedHide);

  pop.addEventListener('mouseover', (e) => {
    const sp = e.target.closest && e.target.closest('.ccd-others');
    if (sp && popNotif) {
      const d = sp.parentNode;
      renderTo(d, popNotif, true);
      markBlur(d);                                  // hidden real names become hover-revealable spans
      if (S.blurOn && S.blurHover === 'real') { if (revealed !== d) hideReal(); reveal(d, true); revealed = d; e.stopPropagation(); }   // the pointer is on this line: show the real names now
      if (popEl) placePop(popEl);
    }
  });
  root.addEventListener('mouseover', async (e) => {
    const el = e.target.closest('.ccd-notif');
    if (!el || !S.notifPreview) return;
    clearTimeout(hideT);
    const key = el.dataset.nk;
    if (hoverKey === key) return;
    hoverKey = key;
    const n = notifs.find((x) => x.key === key);
    if (!n) return;
    if (!pop.isConnected) (document.body || document.documentElement).appendChild(pop);
    pop.style.display = 'block';
    popEl = el;
    fillPop(n, 'Loading…'); placePop(el);
    const txt = (await fullText(n, true)).replace(/\*\*/g, '');
    if (hoverKey === key) { fillPop(n, txt || '(no content)'); placePop(el); }
  });
  root.addEventListener('mouseout', (e) => {
    const from = e.target.closest && e.target.closest('.ccd-notif, .ccd-item');
    const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.ccd-notif, .ccd-item');
    if (from && from !== to) schedHide();
  });
  root.addEventListener('mouseover', async (e) => {
    const el = e.target.closest('.ccd-item');
    if (!el || !S.workPreview || pinMenu) return;
    clearTimeout(hideT);
    const key = 'w:' + el.dataset.wkey;
    if (hoverKey === key) return;
    hoverKey = key;
    const base0 = workAll.find((x) => x.key === el.dataset.wkey);
    if (!base0) return;
    const w = el.dataset.pin ? Object.assign({}, base0, { pinned: true, pinWeek: Number(el.dataset.pin) }) : base0;
    if (!pop.isConnected) (document.body || document.documentElement).appendChild(pop);
    pop.style.display = 'block';
    popEl = el; popNotif = null;
    const ready = base0.desc !== undefined;
    fillWorkPop(w, ready ? (htmlToText(base0.desc, true).trim() || '(No instructions)') : 'Loading…'); placePop(el);
    if (ready) return;
    const d = await loadDesc(base0);
    if (hoverKey === key) { fillWorkPop(w, d == null ? "(Couldn't load the instructions)" : (htmlToText(d, true).trim() || '(No instructions)')); placePop(el); }
  });

}
