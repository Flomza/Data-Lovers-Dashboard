// Data Lovers Dashboard - Coursework: due dates, weeks, filters, pins, paging and rendering.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ----- markdown export of the current selection -----
  async function notifMd(n) {
    const body = await fullText(n, true);
    const c = n.courseId ? courseById(n.courseId) : null;
    const course = c ? `[${escMd(dn(c))}](${ORIGIN}/courses/${c.id})` : KIND[n.kind];
    const who = n.kind === 'inbox' ? (n.sender || 'Unknown sender') : n.sender;
    const to = n.kind === 'inbox' && n.toLine ? `\n${n.toLabel}: ${n.toLine}` : '';
    return `### [${escMd(n.title)}](${abs(n.url)})\n${course} - ${who} - ${fmtDate(n.date)} - ${fmtTime(n.date)}${to}\n\n${body}\n`;
  }
  async function buildNotifMarkdown() {
    const { items } = selectedNotifs();
    const parts = await Promise.all(items.map(notifMd));
    return { md: parts.join('\n'), count: items.length };
  }
  async function copyNotifMd() {
    toast('Preparing…');
    const { md, count } = await buildNotifMarkdown();
    try { await navigator.clipboard.writeText(md); toast(`Copied ${count} notification${count === 1 ? '' : 's'}`); }
    catch (e) { await downloadNotifMd(md); }
  }
  async function downloadNotifMd(text) {
    const md = typeof text === 'string' ? text : (await buildNotifMarkdown()).md;
    saveFile(`notifications-${isoDate(new Date())}.md`, md, 'text/markdown');
  }

  // ----- due times: not 11:59 PM, optional "day before" handling, undated items -----
  const lastMinute = (d) => d.getHours() === 23 && d.getMinutes() >= 59;
  const isOdd = (w) => !!w.date && !lastMinute(w.date);
  const cutoffMin = () => { const [h, m] = String(S.lateCutoff || '17:00').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const shifted = (w) => S.lateMode !== 'real' && isOdd(w) && w.date.getHours() * 60 + w.date.getMinutes() < cutoffMin();
  const effDate = (w) => { if (!w.date) return null; if (!shifted(w)) return w.date; const x = new Date(w.date); x.setDate(x.getDate() - 1); return x; };
  const listDate = (w) => (S.lateMode === 'prev_all' ? effDate(w) : w.date);   // the date the dashboard counts days from
  const wkOf = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - ((x.getDay() - S.weekStart + 7) % 7)); return x.getTime(); };
  const groupKey = (w) => { if (w.pinWeek !== undefined) return w.pinWeek; const e = effDate(w); return e ? wkOf(e) : 'none'; };
  const weekText = (k) => {
    if (k === 'none') return 'No due date';
    const a = new Date(k), b = new Date(k); b.setDate(b.getDate() + 6);
    return `${fmtDate(a)} - ${fmtDate(b)}`;
  };
  const wkBtn = (k) => `<button class="ccd-ico ccd-wk-copy" data-act="copyweek" data-wk="${k}" title="Copy this week's coursework">${ICON_COPY}</button>`;
  function weekHdrHtml(k) {
    if (k === 'none') return `<div class="ccd-weekhdr none"><span class="ccd-wk-range">No due date</span>${wkBtn(k)}</div>`;
    const cur = wkOf(new Date()), nxt = new Date(cur); nxt.setDate(nxt.getDate() + 7);
    const tag = k === cur ? 'This week' : k === wkOf(nxt) ? 'Next week' : '';
    return `<div class="ccd-weekhdr"><span class="ccd-wk-range">${esc(weekText(k))}</span>${tag ? `<span class="ccd-wk-tag">${tag}</span>` : ''}${wkBtn(k)}</div>`;
  }
  // recommended completion = the real due date/time minus your chosen lead time (independent of the 11:59 PM day shift)
  const recDate = (w) => {
    if (!S.recOn || !w.date) return null;
    const ms = (Number(S.recAmount) || 0) * (S.recUnit === 'hours' ? 3600e3 : 86400e3);
    return ms > 0 ? new Date(w.date.getTime() - ms) : null;
  };
  function recChip(w) {
    const r = recDate(w);
    if (!r || !S.recDash) return '';
    const now = new Date(), past = now > r && !w.complete;
    const when = `${fmtDate(r)} ${weekday(r)} ${fmtTime(r)}`;
    return ` <span class="ccd-rec${past ? ' past' : ''}${w.complete ? ' done' : ''}" title="${esc(past ? `Recommended finish time (${when}) has passed; it is still due ${fmtDate(w.date)} ${fmtTime(w.date)}` : `Recommended to finish by ${when} (${S.recAmount} ${S.recUnit} before it is due)`)}">✓ finish by ${esc(weekday(r))} ${esc(fmtDate(r))} ${esc(fmtTime(r))}</span>`;
  }
  function dueHtml(w) {
    return dueHtmlBase(w) + (w.date ? recChip(w) : '');
  }
  function dueHtmlBase(w) {
    if (!w.date) return '<span class="ccd-nodue">No due date</span>';
    const real = `${fmtDate(w.date)} ${weekday(w.date)} ${fmtTime(w.date)}`;
    const sh = shifted(w), e = effDate(w);
    const odd = `not ${fmtTime(new Date(2000, 0, 1, 23, 59))}`;
    if (S.lateMode === 'prev_all' && sh) return `${esc(fmtDate(e))} ${esc(weekday(e))} <span class="ccd-warn" title="Due ${esc(real)}; shown as the day before">⚠ really due ${esc(weekday(w.date))} ${esc(fmtTime(w.date))}</span>`;
    const chip = !isOdd(w) || !S.warnLate ? ''
      : ` <span class="ccd-warn" title="${esc(sh ? `Due ${real}. Copies as ${fmtDate(e)} ${weekday(e)}.` : `Due ${real}`)}">⚠ ${esc(odd)}${sh ? ` · copies as ${esc(fmtDate(e))} ${esc(weekday(e))}` : ''}</span>`;
    return `${esc(real)}${chip}`;
  }
  const titleCmp = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true });
  function byDateN(a, b) {   // oldest first; no due date goes last (then by course, title)
    if (a.date && b.date) return a.date - b.date;
    if (a.date) return -1;
    if (b.date) return 1;
    const ca = dn(courseById(a.courseId)), cb = dn(courseById(b.courseId));
    return ca.localeCompare(cb, undefined, { sensitivity: 'base' }) || titleCmp(a, b);
  }
  const dateSort = () => S.sortBy === 'date_asc' || S.sortBy === 'date_desc';

  function filteredWork() {
    const lo = startOfDay(new Date()).getTime() - S.daysBack * 864e5;
    const hi = startOfDay(new Date()).getTime() + (S.daysAhead + 1) * 864e5;
    const vis = new Set(visibleCourses().map((c) => c.id)), windowed = rangeMode() === 'window';
    const list = workAll.filter((w) => {
      if (workCourse !== 'all' && w.courseId !== workCourse) return false;
      if (!vis.has(w.courseId)) return false;
      const f = S.workFilters;
      if (!w.date) return !!S.showUndated && ((f.includes('notsub') && !w.complete) || (f.includes('submitted') && w.complete));
      if (f.includes('missing') && w.missing && !w.complete) return true;   // missing ignores the date window
      const t = w.date.getTime();
      if (windowed && (t < lo || t >= hi)) return false;
      return (f.includes('notsub') && !w.complete) || (f.includes('submitted') && w.complete);
    });
    const byDate = byDateN;
    const pct = (w) => (w.weightPct == null ? null : w.weightPct);
    const byPct = (dir) => (a, b) => {
      const x = pct(a), y = pct(b);
      if (x == null && y == null) return byDate(a, b);
      if (x == null) return 1; if (y == null) return -1;   // ungraded always last
      return x === y ? byDate(a, b) : dir * (x - y);
    };
    const cmp = {
      date_asc: byDate, date_desc: (a, b) => (a.date && b.date ? b.date - a.date : byDateN(a, b)),
      pct_desc: byPct(-1), pct_asc: byPct(1),
      az: titleCmp, za: (a, b) => titleCmp(b, a),
    }[S.sortBy] || byDate;
    list.sort(cmp);
    if (dateSort() && Object.keys(S.pins || {}).length) {   // pinned items also appear in their pinned week (the original stays where it is)
      const f = S.workFilters, vis2 = vis, dir = S.sortBy === 'date_desc' ? -1 : 1;
      workAll.forEach((w) => {
        const pin = S.pins[w.key];
        if (!pin || !vis2.has(w.courseId) || (workCourse !== 'all' && w.courseId !== workCourse)) return;
        if (!((f.includes('notsub') && !w.complete) || (f.includes('submitted') && w.complete) || (f.includes('missing') && w.missing && !w.complete))) return;
        const P = pinWeekOf(pin);
        if (groupKey(w) === P && list.includes(w)) return;   // already listed in that week: no second copy
        const copy = Object.assign({}, w, { pinWeek: P, pinned: true, origKey: w.key, key: w.key + '#pin' });
        let i = list.findIndex((x) => { const g = groupKey(x); return g === 'none' || dir * (g - P) > 0; });
        if (i < 0) i = list.length;
        list.splice(i, 0, copy);
      });
    }
    return list;
  }
  const ICON_PIN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg>';
  // the week a pin points at, under the current "week starts on" day (a pin stores the start of its week when it was made; its midweek day keeps it in the same week if the start day changes)
  const pinWeekOf = (pin) => (pin.mode === 'current' ? wkOf(new Date()) : wkOf(new Date(pin.week + 3 * 864e5)));
  let pinMenu = null;   // { key, x, y, custom }
  function termWeeks() {   // every week of the selected term (plus any week that has coursework), oldest first
    const t = terms().find((x) => x.id === String(S.termId)) || {};
    const ds = workAll.filter((w) => w.date).map((w) => w.date.getTime());
    const lo = Math.min(...[t.start && new Date(t.start).getTime(), ...ds, Date.now()].filter((x) => x));
    const hi = Math.max(...[t.end && new Date(t.end).getTime(), ...ds, Date.now()].filter((x) => x));
    const out = [], d = new Date(wkOf(new Date(lo)));
    while (d.getTime() <= hi && out.length < 60) { out.push(wkOf(d)); d.setDate(d.getDate() + 7); }
    return [...new Set(out)];
  }
  function pinMenuHtml() {
    if (!pinMenu) return '';
    const pin = S.pins[pinMenu.key], cur = wkOf(new Date()), pw = pin && pin.mode === 'fixed' ? pinWeekOf(pin) : null;
    const fixedOther = pw !== null && pw !== cur;
    const opt = (act, mode, label, sub, on) => `<button class="ccd-pinopt${on ? ' on' : ''}" data-act="${act}" data-mode="${mode}"><b>${on ? '✓ ' : ''}${label}</b><small>${sub}</small></button>`;
    const weeks = pinMenu.custom ? termWeeks().map((k) => {
      const on = pw === k;
      return `<button class="ccd-pinwk${on ? ' on' : ''}${k === cur ? ' cur' : ''}" data-act="pinweek" data-wk="${k}">${on ? '✓ ' : ''}${esc(weekText(k))}${k === cur ? ' <small>(this week)</small>' : ''}</button>`;
    }).join('') : '';
    return `<div class="ccd-pinmenu" style="left:${pinMenu.x}px;top:${pinMenu.y}px">
      ${opt('pinset', 'fixed', 'Pin to this week only', `Shows in the week of ${esc(weekText(cur))} from now on`, pw === cur)}
      ${opt('pinset', 'current', 'Always pin to the current week', `Follows you: this week is ${esc(weekText(cur))}`, pin && pin.mode === 'current')}
      ${opt('pincustom', '', 'Pin to custom week…', fixedOther ? `Pinned to ${esc(weekText(pw))}` : 'Choose any week of the term', fixedOther)}
      ${pinMenu.custom ? `<div class="ccd-pinweeks">${weeks}</div>` : ''}
      ${pin ? '<button class="ccd-pinopt" data-act="pinclear"><b>Unpin</b></button>' : ''}</div>`;
  }

  const pagerHtml = (p, cur, pages, label) => `<div class="ccd-pager">
    <button data-act="${p}first" ${cur === 0 ? 'disabled' : ''} title="First page" aria-label="First page">⏮</button>
    <button data-act="${p}prev" ${cur === 0 ? 'disabled' : ''}>◀ Prev</button>
    <span class="ccd-goto"><input type="number" min="1" max="${pages}" value="${cur + 1}" data-goto="${p}" title="Type a page number and press Enter" aria-label="Go to page"> / ${pages}</span>
    <button data-act="${p}next" ${cur >= pages - 1 ? 'disabled' : ''}>Next ▶</button>
    <button data-act="${p}last" ${cur >= pages - 1 ? 'disabled' : ''} title="Last page" aria-label="Last page">⏭</button>
    <span class="ccd-pagelbl">${label}</span></div>`;

  let workNav = { page: 0, pages: 1 }, jumpToday = false;
  // the week to show for "today": this week if it has items, else the next week that does, else the latest week that does
  function todayKey(keys) {
    const nowK = wkOf(new Date()), dated = keys.filter((k) => k !== 'none').map(Number);
    if (dated.includes(nowK)) return String(nowK);
    const later = dated.filter((k) => k > nowK).sort((x, y) => x - y);
    if (later.length) return String(later[0]);
    return dated.length ? String(Math.max(...dated)) : keys[0];
  }
  function renderWork() {
    if (errors.work) return `<div class="ccd-err">Couldn't load coursework (${esc(errors.work)})</div>`;
    const list = filteredWork();
    if (!list.length) return `<div class="ccd-empty">Nothing here for this filter. The date window (currently ${rangeMode() === 'all' ? 'whole term' : `${S.daysBack} days back, ${S.daysAhead} days ahead`}) can be changed in Settings.</div>`;
    const byWeeks = S.workPaging === 'weeks' && dateSort();
    let pageList, pages, label;
    if (byWeeks) {
      const keys = [];   // week keys in list order (undated last)
      list.forEach((w) => { const k = String(groupKey(w)); if (!keys.includes(k)) keys.push(k); });
      const wpp = Math.max(1, Number(S.weeksPerPage) || 1);
      const slide = S.weekStep !== 'page';   // slide: each click moves one week (the next week comes in at the bottom)
      const step = slide ? 1 : wpp;
      pages = slide ? Math.max(1, keys.length - wpp + 1) : Math.max(1, Math.ceil(keys.length / wpp));
      if (wkInit) {   // open on the week that matches today (or the nearest upcoming one; at the end of a term, the latest dated week)
        const dated = keys.filter((k) => k !== 'none');   // wkInit stays armed until you page yourself, so an early render can't use it up
        const pick = wkInit === 'last' ? (dated.length ? dated[dated.length - 1] : keys[0]) : todayKey(keys);   // 'last': last dated week in the list's own order
        const i = keys.indexOf(pick);
        page = slide ? (wkInit === 'last' ? i - wpp + 1 : i) : Math.floor(i / wpp);   // sliding: today's week at the top; the last dated week at the bottom
      }
      page = Math.max(0, Math.min(page, pages - 1));
      const at = page * step;
      const mine = new Set(keys.slice(at, at + wpp));
      pageList = list.filter((w) => mine.has(String(groupKey(w))));
      label = `${wpp === 1 ? 'Week' : 'Weeks'} ${at + 1}${wpp > 1 ? '–' + Math.min(keys.length, at + wpp) : ''} of ${keys.length} · ${pageList.length} item${pageList.length === 1 ? '' : 's'}`;
    } else {
      const per = Math.max(1, Number(S.perPage) || 25);
      pages = Math.max(1, Math.ceil(list.length / per));
      if (jumpToday && dateSort()) {   // "This week" while paging by items: the page holding that week's first item
        const keys = [];
        list.forEach((w) => { const k = String(groupKey(w)); if (!keys.includes(k)) keys.push(k); });
        const pick = todayKey(keys);
        page = Math.max(0, Math.floor(list.findIndex((w) => String(groupKey(w)) === pick) / per));
      }
      jumpToday = false;
      if (wkInit === 'last') {   // last page that still has dated (or graded) items; the undated/ungraded tail is one click further
        const isTail = (w) => (dateSort() ? String(groupKey(w)) === 'none' : /^pct_/.test(S.sortBy) ? w.weightPct == null : false);
        const body = list.filter((w) => !isTail(w)).length;
        page = Math.max(0, Math.ceil(body / per) - 1);
      }
      page = Math.min(page, pages - 1);
      pageList = list.slice(page * per, page * per + per);
      label = `${page * per + 1}–${Math.min(list.length, page * per + per)} of ${list.length}`;
    }
    let prevWeek = null;
    const items = pageList.map((w) => {
      const wk = groupKey(w);
      const sep = S.weekSepDash && dateSort() && wk !== prevWeek ? weekHdrHtml(wk) : '';
      prevWeek = wk;
      const c = courseById(w.courseId);
      const ld = listDate(w);
      const n = ld ? daysUntil(ld) : null;
      const cls = w.complete || n == null ? '' : n < 0 ? 'ccd-due-over' : n <= 1 ? 'ccd-due-soon' : '';
      const wt = w.weightPct != null ? `${esc(mt('points', w.weightPct < 0.01 ? '<0.01' : w.weightPct.toFixed(2)))}% of grade` : 'not graded';
      return `${sep}<div class="ccd-item ${w.complete ? 'done' : ''}${w.pinned ? ' pinned' : ''}" data-wkey="${esc(w.origKey || w.key)}"${w.pinned ? ` data-pin="${w.pinWeek}"` : ''} style="--c:${esc(c ? c.color : '#888')}">
        <span class="ccd-dot"></span>
        <div class="ccd-item-main"><a class="ccd-item-title" data-bl="assign" href="${esc(w.url)}">${esc(mt('assign', w.title))}</a>
          <div class="ccd-item-sub"><b data-bl="courses">${esc(mt('courses', dn(c)))}</b> · ${dueHtml(w)}</div>
          <div class="ccd-item-sub" data-bl="points">${w.points != null ? esc(mt('points', String(w.points))) + ' pts' : '— pts'} · ${wt}</div></div>
        ${(() => { const ok = w.origKey || w.key, pn = S.pins[ok]; return `<button class="ccd-ico ccd-pinbtn${pn ? ' on' : ''}" data-act="pinmenu" data-key="${esc(ok)}" title="${pn ? (pn.mode === 'current' ? 'Pinned to the current week' : 'Pinned to a week') + ' - click to change' : 'Pin to a week'}" aria-label="Pin">${ICON_PIN}</button>${oneBtn('copywork', ok, 'assignment')}`; })()}
        <div class="ccd-item-right"><div class="${cls}">${n == null ? '' : esc(dueLabel(n))}</div>
          ${w.pinned ? '<span class="ccd-badge pin">PINNED</span>' : ''}${w.missing ? '<span class="ccd-badge missing">MISSING</span>' : ''}${w.late && !w.missing ? '<span class="ccd-badge late">LATE</span>' : ''}${w.complete ? '<span class="ccd-badge done">DONE</span>' : ''}</div>
      </div>`;
    }).join('');
    workNav = { page, pages };
    const pager = pagerHtml('w', page, pages, label);
    return items + pager;
  }

