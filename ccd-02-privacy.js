// Data Lovers Dashboard - Helpers, dates, and the privacy blur (hover to reveal).
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ---------- privacy blur ----------
  const BLUR_CATS = [
    ['grades', 'Grades (percent and letter on class cards)'],
    ['gpa', 'GPA'],
    ['credits', 'Credits'],
    ['courses', 'Course names and codes'],
    ['assign', 'Assignment names'],
    ['points', 'Assignment points and % of grade'],
    ['ntitle', 'Notification titles'],
    ['people', "People's names (senders, recipients, teachers)"],
    ['messages', 'Message and announcement text'],
    ['feedback', 'Feedback scores, grade impact and comments'],
    ['instr', 'Assignment instructions (coursework preview)'],
  ];
  const blurring = (cat) => !!S.blurOn && Array.isArray(S.blurCats) && S.blurCats.includes(cat);
  const fillerOn = (cat) => blurring(cat);   // whatever the look (blur, bars, plain filler), the real text is replaced first
  const fake = (t, noSigns) => { let o = String(t == null ? '' : t).replace(/[A-Z]/g, 'X').replace(/[a-z]/g, 'x').replace(/[0-9]/g, '0'); if (noSigns) o = o.replace(/[+\-\u2212]/g, ''); return o; };   // same shape, no information
  const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ';
  const lorem = (len) => { let o = ''; while (o.length < len) o += LOREM; o = o.slice(0, Math.max(0, len)).replace(/\s+\S*$/, '').trim(); return o ? o[0].toUpperCase() + o.slice(1) + '.' : ''; };
  // hover-to-reveal real text: the filler is wrapped with a hidden marker that points at the real text
  const realReg = [], realHtmlReg = [];
  const shield = (real, filler) => {
    if (S.blurHover !== 'real') return filler;
    realReg.push(String(real == null ? '' : real));
    return '\uE000' + (realReg.length - 1) + '\uE002' + filler + '\uE001';
  };
  const mt = (cat, str) => (fillerOn(cat) ? shield(str, fake(str, cat === 'grades' || cat === 'gpa')) : str);   // grade filler also drops the + / - of B+, A-
  // after a render: turn each marked piece of filler into a span that can swap to the real text on hover
  const MARK_RE = /\uE000(\d+)\uE002([\s\S]*?)\uE001/g, MARK_ANY = /[\uE000-\uE002]/;
  const ATTR_MARK = /="[^"<>]*\uE000/;
  function markBlur(scope, html) {   // html: the markup just inserted, if known (lets us skip the attribute scan)
    if (!scope || S.blurHover !== 'real' || !S.blurOn) return;
    if (html === undefined || ATTR_MARK.test(html)) scope.querySelectorAll('*').forEach((el) => {   // markers must never leak into attributes
      for (const a of [...el.attributes]) if (MARK_ANY.test(a.value)) el.setAttribute(a.name, a.value.replace(MARK_RE, '$2'));
    });
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT), nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (MARK_ANY.test(n.nodeValue)) nodes.push(n);
    nodes.forEach((node) => {
      const txt = node.nodeValue, inOpt = node.parentNode && /^(OPTION|TITLE|TEXTAREA)$/.test(node.parentNode.nodeName);
      if (inOpt) { node.nodeValue = txt.replace(MARK_RE, '$2'); return; }
      const frag = document.createDocumentFragment(); let last = 0, m;
      MARK_RE.lastIndex = 0;
      while ((m = MARK_RE.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const sp = document.createElement('span'); sp.className = 'bl-t'; sp.dataset.real = realReg[Number(m[1])] || ''; sp.dataset.fake = m[2]; sp.textContent = m[2];
        frag.appendChild(sp); last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  let revealed = null;
  // swapping markup replaces the nodes, which would skip the CSS blur transition the class cards get; replay it by hand (same 120 ms)
  const fadeBlur = (host, toBlur) => {
    if (S.blurMode && S.blurMode !== 'blur') return;
    const px = `${Math.max(2, Number(S.blurPx) || 8)}px`;
    host.querySelectorAll('[data-bl]').forEach((el) => { if (el.animate) el.animate(toBlur ? [{ filter: 'blur(0px)' }, { filter: `blur(${px})` }] : [{ filter: `blur(${px})` }, { filter: 'blur(0px)' }], { duration: 120, easing: 'ease' }); });
  };
  const swapHtmlIn = (host, on) => {
    if (on) { if (host.dataset.hreg === undefined || !realHtmlReg[host.dataset.hreg]) return; host.dataset.fakehtml = host.innerHTML; host.innerHTML = realHtmlReg[host.dataset.hreg]; host.classList.add('bl-live'); fadeBlur(host, false); }
    else { if (host.dataset.fakehtml !== undefined) host.innerHTML = host.dataset.fakehtml; host.classList.remove('bl-live'); fadeBlur(host, true); }
  };
  const swapTextsIn = (el, on) => el.querySelectorAll('.bl-t').forEach((t) => { t.textContent = on ? t.dataset.real : t.dataset.fake; });
  const GRP_SEL = '[data-bl~="feedback"], [data-bl~="messages"]';
  function reveal(el, on) {
    if (el.classList.contains('bl-grp')) {   // a feedback notification: grade lines and the grader's comment un-filler together
      el.querySelectorAll('.bl-h').forEach((h) => swapHtmlIn(h, on));
      el.querySelectorAll(GRP_SEL).forEach((x) => swapTextsIn(x, on));
      el.classList.toggle('bl-grp-live', on);
    } else if (el.classList.contains('bl-h')) swapHtmlIn(el, on);
    else swapTextsIn(el, on);
  }
  const hideReal = () => { if (revealed) { reveal(revealed, false); revealed = null; } };
  function syncBlur(el) {
    [...el.classList].filter((c) => c.startsWith('bl-') || c === 'ccd-blur').forEach((c) => el.classList.remove(c));
    el.style.setProperty('--ccd-blur', `${Math.max(2, Number(S.blurPx) || 8)}px`);
    if (!S.blurOn) return;
    el.classList.add('ccd-blur', 'bl-mode-' + (S.blurMode || 'blur'));
    (S.blurCats || []).forEach((c) => el.classList.add('bl-' + c));
    if (S.blurHover && S.blurHover !== 'off') el.classList.add('bl-reveal');
  }
  const abs = (u) => (u && u.startsWith('/') ? ORIGIN + u : u);
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // --- display formats (all dates/times shown or copied go through these) ---
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  // named date formats: [id, official name, order, separator]
  const DATE_FORMATS = [
    ['iso', 'ISO 8601 (year-month-day)', 'YMD', '-'],
    ['iso-basic', 'ISO 8601 basic (compact)', 'YMD', ''],
    ['us', 'American / United States (month/day/year)', 'MDY', '/'],
    ['us-dash', 'American, dashed (month-day-year)', 'MDY', '-'],
    ['uk', 'British / European (day/month/year)', 'DMY', '/'],
    ['de', 'German, DIN 5008 (day.month.year)', 'DMY', '.'],
    ['nl', 'Dutch (day-month-year)', 'DMY', '-'],
    ['jp', 'Japanese, JIS X 0301 (year/month/day)', 'YMD', '/'],
    ['kr', 'Korean (year.month.day)', 'YMD', '.'],
  ];
  const dateSpec = () => ({ order: S.dateOrder || 'YMD', sep: S.dateDelim === undefined ? '-' : S.dateDelim });
  const MD_FIELDS = [['check', 'Checkbox (- [ ] / - [x])'], ['title', 'Title (as a link)'], ['course', 'Course'], ['date', 'Date (the due date, or the day before for early-morning deadlines)'], ['weekday', 'Weekday'], ['time', 'Due time'], ['due', 'Actual due date and time'], ['rec', 'Recommended completion date and time'], ['status', 'Status (submitted / missing / not submitted)'], ['points', 'Points possible'], ['weight', '% of course grade'], ['score', 'Score earned'], ['url', 'Plain link address']];
  const MD_ON = ['check', 'title', 'course', 'date', 'weekday'];
  function normMd() {
    const have = Array.isArray(S.mdFields) ? S.mdFields.filter((f) => MD_FIELDS.some((d) => d[0] === f.id)).map((f) => ({ fmt: '', ...f })) : [];
    MD_FIELDS.forEach(([id]) => { if (!have.some((f) => f.id === id)) have.push({ id, on: MD_ON.includes(id) || (id === 'due' && !!S.copyNote && !S.v43), fmt: '' }); });
    S.mdFields = have;
  }
  const fmtDate = (d) => {
    const y = d.getFullYear();
    const f = dateSpec();
    const part = { Y: S.dateYear === 'YY' ? pad(y % 100) : String(y), M: pad(d.getMonth() + 1), D: pad(d.getDate()) };
    return f.order.split('').map((k) => part[k]).join(f.sep);
  };
  const weekday = (d) => (S.weekdayFmt === 'short' ? WD[d.getDay()].slice(0, 3) : WD[d.getDay()]);
  const fmtTime = (d) => {
    const h = d.getHours(), m = pad(d.getMinutes());
    return S.timeFmt === '24' ? `${pad(h)}:${m}` : `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  };
  // dates baked into stored text are kept as a token so a format change applies without reloading
  const rd = (t) => String(t == null ? '' : t).replace(/\u0001(\d+)\u0001/g, (_, ms) => fmtDate(new Date(Number(ms))));
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

  // writes (nicknames) need Canvas's CSRF token from the session cookie
  async function apiSend(method, path, form) {
    const m = document.cookie.match(/(?:^|;\s*)_csrf_token=([^;]+)/);
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(new URL('/api/v1/' + path, ORIGIN).href, {
        method, credentials: 'same-origin', signal: ctl.signal,
        headers: { Accept: 'application/json+canvas-string-ids', 'Content-Type': 'application/x-www-form-urlencoded', 'X-CSRF-Token': m ? decodeURIComponent(m[1]) : '' },
        body: form ? new URLSearchParams(form).toString() : undefined,
      });
      if (!r.ok) {
        let why = ''; try { const j = JSON.parse((await r.text()).replace(/^while\(1\);/, '')); why = (j.errors && (j.errors[0] && (j.errors[0].message || j.errors[0]))) || j.message || ''; } catch (e) { /* not JSON */ }
        throw new Error(`${r.status}${why ? ' ' + why : ''}${m ? '' : ', no CSRF cookie found'}`);
      }
    } catch (e) { throw e.name === 'AbortError' ? new Error('timed out after 20 s') : e; }
    finally { clearTimeout(timer); }
  }
  async function apiGet(path) {
    const r = await fetch(new URL('/api/v1/' + path, ORIGIN).href, { credentials: 'same-origin', headers: { Accept: 'application/json+canvas-string-ids' } });
    if (!r.ok) throw new Error(String(r.status));
    return JSON.parse((await r.text()).replace(/^while\(1\);/, ''));
  }
  async function apiAll(path, qs = [], maxPages = 40, enough = null) {   // enough(page): true = stop paging (the rest is not needed)
    const url = new URL('/api/v1/' + path, ORIGIN);
    for (const [k, v] of qs) url.searchParams.append(k, v);
    if (!url.searchParams.has('per_page')) url.searchParams.set('per_page', '100');
    let next = url.href, out = [], guard = 0;
    while (next && guard++ < maxPages) {
      const r = await fetch(next, { credentials: 'same-origin', headers: { Accept: 'application/json+canvas-string-ids' } });
      if (!r.ok) throw new Error(`${r.status} on ${path}`);
      const j = JSON.parse((await r.text()).replace(/^while\(1\);/, ''));
      if (!Array.isArray(j)) return j;
      out.push(...j);
      if (enough && enough(j)) break;
      const m = (r.headers.get('Link') || '').match(/<([^>]+)>;\s*rel="next"/);
      next = m ? m[1] : null;
    }
    return out;
  }

  const scaleOf = (id) => (id && S.courseScales[id]) || S.scale;
  const sortedScale = (sc) => [...sc].sort((a, b) => b.min - a.min);
  function gradeFor(pct, courseId) {
    if (pct == null || isNaN(pct)) return null;
    const p = S.roundBeforeLetter ? Math.round(pct) : Math.round(pct * 100) / 100;
    const sc = sortedScale(scaleOf(courseId));
    for (const g of sc) if (p >= g.min) return g;
    return sc[sc.length - 1] || null;
  }
  const creditsOf = (c) => (S.credits[c.id] != null ? Number(S.credits[c.id]) : Number(S.defaultCredits));
  const dn = (c) => (c ? (S.titleMode === 'original' || S.titleMode === 'original_both' ? c.name : c.nickname || c.name) : '');   // the main title everywhere


// statements that run at start-up (after settings are loaded)
function ccdInitPrivacy() {
  document.addEventListener('mouseover', (e) => {
    if (S.blurHover !== 'real' || !S.blurOn) return;
    const t = e.target.closest ? e.target : null;
    let el = t && (t.closest('.bl-h') || t.closest('[data-bl]'));
    const fb = t && t.closest('.ccd-notif[data-kind="feedback"]');
    if (fb && el && (el.classList.contains('bl-h') || /\b(feedback|messages)\b/.test(el.dataset.bl || ''))) { fb.classList.add('bl-grp'); el = fb; }
    if (el === revealed) return;
    hideReal();
    if (!el) return;
    reveal(el, true);
    revealed = el;
  });
  document.addEventListener('mouseleave', hideReal);
  if (S.dateFmt && S.dateFmt !== 'custom') {   // older presets become the equivalent order + separator
    const f = DATE_FORMATS.find((x) => x[0] === S.dateFmt);
    if (f) { S.dateOrder = f[2]; S.dateDelim = f[3]; }
  }
  S.dateFmt = 'custom';
  if (S.blurHover === true || S.blurHover === 'filler') S.blurHover = 'real'; else if (!S.blurHover) S.blurHover = 'off';
  normMd();
  if (!S.v43) { S.v43 = true; saveSettings(); }
  if (stored.settings && !('setupDone' in stored.settings)) { S.setupDone = true; saveSettings(); }   // already using the dashboard: no first-run setup
  if (!S.v021) {   // 0.2.1: settings still at the old default move to the new default; anything changed by hand stays
    if (stored.settings) {
      const OLD = { showTeacher: false, titleMode: 'nickname', dateFmt: 'iso', dateOrder: 'YMD', dateDelim: '-', typeToSearch: false, recOn: false, weekStart: 0,
        blurCats: ['grades', 'gpa', 'credits', 'courses', 'assign', 'points', 'ntitle', 'people', 'messages', 'feedback', 'instr'] };
      const same = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && b.every((x) => a.includes(x)) : a === b);
      Object.keys(OLD).forEach((k) => { if (same(S[k], OLD[k]) || (k === 'blurCats' && same(S[k], OLD[k].filter((x) => x !== 'instr')))) S[k] = JSON.parse(JSON.stringify(DEFAULTS[k])); });
    }
    delete S.weekSep;   // replaced by weekSepDash + weekSepMd (both on)
    S.v021 = true; S.v011 = true; saveSettings();
  }
  if (!S.v011) { S.v011 = true; if (S.blurCats.includes('messages') && !S.blurCats.includes('instr')) S.blurCats.push('instr'); saveSettings(); }   // 0.1.1: instructions blur like message text
  if (!S.v38) { S.v38 = true; S.notifRange = 'term'; saveSettings(); }   // 0.0.38: no 25-notification cap by default
}
