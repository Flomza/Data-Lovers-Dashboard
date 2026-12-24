// Data Lovers Dashboard - Markdown, CSV and settings backup.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- markdown export ----------
  function workLine(w) {
    const c = courseById(w.courseId), e = effDate(w);
    const cell = {
      title: () => (S.mdLink === false ? w.title : `[${w.title.replace(/([\[\]])/g, '\\$1')}](${abs(w.url)})`),
      course: () => w.sampleCourse || dn(c),   // sampleCourse: the made-up examples in the settings preview
      date: () => (e ? fmtDate(e) : 'No due date'),
      weekday: () => (e ? weekday(e) : ''),
      time: () => (w.date ? fmtTime(w.date) : ''),
      due: () => (w.date && (S.mdDueMode === 'always' || shifted(w)) ? `due ${fmtDate(w.date)} ${weekday(w.date)} ${fmtTime(w.date)}` : ''),
      rec: () => { const r = recDate(w); return r ? `finish by ${fmtDate(r)} ${weekday(r)} ${fmtTime(r)}` : ''; },
      status: () => (w.complete ? 'Submitted' : w.missing ? 'Missing' : 'Not submitted') + (w.late ? ' (late)' : ''),
      points: () => (w.points != null ? `${w.points} pts` : ''),
      weight: () => (w.weightPct != null ? `${w.weightPct.toFixed(2)}% of grade` : ''),
      score: () => (w.score != null ? `${w.score}/${w.points != null ? w.points : '?'}` : ''),
      url: () => abs(w.url),
    };
    const on = (S.mdFields || []).filter((f) => f.on);
    const box = on.some((f) => f.id === 'check') ? `- [${w.complete ? 'x' : ' '}] ` : S.mdBullet === false ? '' : '- ';
    const wrap = (t, fmt) => (!t || !fmt ? t : ({ b: `**${t}**`, i: `*${t}*`, bi: `***${t}***`, c: `\`${t}\``, s: `~~${t}~~` })[fmt] || t);
    const parts = on.filter((f) => f.id !== 'check' && cell[f.id]).map((f) => wrap(cell[f.id](), f.fmt)).filter(Boolean);
    return box + parts.join(S.mdSep == null ? ' - ' : S.mdSep);
  }
  let lastMdN = 0;
  // ----- settings preview: a short real sample that shows every part of the export -----
  // made-up examples (never your real coursework): this week and next, picked to show every part of the export -
  // a moved early-morning deadline, a submitted item, different classes, weekdays and dates
  function mdSample() {
    const wk0 = wkOf(new Date()), at = (week, day, h, m) => { const d = new Date(wk0); d.setDate(d.getDate() + week * 7 + day); d.setHours(h, m, 0, 0); return d; };
    const ex = (n, title, course, date, points, weightPct, extra) => Object.assign({ key: 'example:' + n, title, courseId: 'example-' + n, sampleCourse: course,
      url: `https://canvas.example.edu/courses/10${n}/assignments/${n}`, date, points, weightPct, score: null, complete: false, missing: false, late: false }, extra);
    return [
      ex(1, 'Reading Response 3', 'Intro to Psychology', at(0, 1, 23, 59), 20, 2.5),
      ex(2, 'Lab Report 2', 'General Biology', at(0, 3, 8, 0), 50, 6, { complete: true, score: 46 }),
      ex(3, 'Problem Set 5', 'Calculus I', at(1, 0, 23, 59), 30, 3),
      ex(4, 'Essay Draft', 'English Composition', at(1, 4, 17, 0), 100, 10),
    ];
  }
  const mdPreview = () => buildMarkdown(null, mdSample()).replace(/\n+$/, '');
  function mdToHtml(md) {   // the export as Obsidian would show it (headings, rules, task boxes, links, bold, italic, code, strikethrough)
    const inline = (t) => {
      const codes = [];
      t = esc(t).replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\uE010${codes.length - 1}\uE011`; });
      t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<span class="md-a" title="$2">$1</span>')
        .replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, '$1<span class="md-a">$2</span>')
        .replace(/\*\*\*([^*]+)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>')
        .replace(/~~([^~]+)~~/g, '<s>$1</s>');
      return t.replace(/\uE010(\d+)\uE011/g, (m, i) => `<code>${codes[i]}</code>`);
    };
    return md.split('\n').map((l) => {
      let m;
      if (!l.trim()) return '';
      if (l.trim() === '---') return '<hr>';
      if ((m = l.match(/^(#{2,4}) (.*)$/))) return `<div class="md-h${m[1].length}">${inline(m[2])}</div>`;
      if ((m = l.match(/^- \[( |x)\] (.*)$/))) return `<div class="md-li"><input type="checkbox" disabled ${m[1] === 'x' ? 'checked' : ''}> <span${m[1] === 'x' ? ' class="md-done"' : ''}>${inline(m[2])}</span></div>`;
      if ((m = l.match(/^- (.*)$/))) return `<div class="md-li md-bul">${inline(m[1])}</div>`;
      return `<div class="md-p">${inline(l)}</div>`;
    }).join('');
  }
  function buildMarkdown(onlyWeek = null, sample = null) {   // sample: build from these items instead (settings preview)
    const list = sample || filteredWork().filter((w) => onlyWeek === null || String(groupKey(w)) === String(onlyWeek));
    if (!sample) lastMdN = list.length;
    const byWeek = !!(S.weekSepMd && dateSort());              // week delimiters on: weeks first, then the chosen grouping inside each week
    const inner = S.mdGroup === 'course' || S.mdGroup === 'weekday' || S.mdGroup === 'date' ? S.mdGroup : null;
    const top = byWeek ? 'week' : (S.mdGroup === 'week' || S.mdGroup === 'course' || S.mdGroup === 'weekday' || S.mdGroup === 'date' ? S.mdGroup : 'none');
    const label = (w, mode) => {
      const e = effDate(w);
      if (mode === 'week') return weekText(groupKey(w));
      if (mode === 'course') return w.sampleCourse || dn(courseById(w.courseId));
      if (mode === 'weekday') return e ? weekday(e) : 'No due date';
      return e ? `${weekday(e)} ${fmtDate(e)}` : 'No due date';
    };
    const bucket = (items, mode) => { const m = new Map(); items.forEach((w) => { const k = label(w, mode); if (!m.has(k)) m.set(k, []); m.get(k).push(w); }); return m; };   // empty groups never exist
    const head = (t) => ({ h2: `## ${t}`, h3: `### ${t}`, plain: t })[S.mdHead] || `**${t}**`;
    const subHead = (t) => ({ h2: `### ${t}`, h3: `#### ${t}`, plain: t })[S.mdHead] || `*${t}*`;
    if (top === 'none') return list.map(workLine).join('\n') + '\n';
    const lines = []; let first = true;
    bucket(list, top).forEach((items, k) => {
      if (!first) lines.push('', ...(top === 'week' ? ['---', ''] : []));
      first = false;
      lines.push(head(k), '');
      if (top === 'week' && inner) {
        let f2 = true;
        bucket(items, inner).forEach((its, k2) => { if (!f2) lines.push(''); f2 = false; lines.push(subHead(k2), '', ...its.map(workLine)); });
      } else lines.push(...items.map(workLine));
    });
    return lines.join('\n') + '\n';
  }
  async function copyMd() {
    const md = buildMarkdown();
    try { await navigator.clipboard.writeText(md); toast(`Copied ${lastMdN} items`); }
    catch (e) { downloadMd(); }
  }
  function saveFile(name, text, mime) {
    const blob = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function downloadMd() { saveFile(`coursework-${isoDate(new Date())}.md`, buildMarkdown(), 'text/markdown'); }

  // ---------- CSV export (current filters and sort; real due dates plus the recommended finish time) ----------
  function buildCsv() {
    const cell = (v) => {
      let t = v == null ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;                 // stop spreadsheets from running a title as a formula
      return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    };
    const head = ['Title', 'Course', 'Due date', 'Weekday', 'Due time', 'Recommended finish date', 'Recommended finish time', 'Status', 'Points possible', 'Score', '% of course grade', 'Link'];
    const rows = filteredWork().map((w) => {
      const r = recDate(w);
      return [w.title, dn(courseById(w.courseId)), w.date ? fmtDate(w.date) : '', w.date ? weekday(w.date) : '', w.date ? fmtTime(w.date) : '',
        r ? fmtDate(r) : '', r ? fmtTime(r) : '', w.complete ? 'Submitted' : w.missing ? 'Missing' : 'Not submitted', w.points != null ? w.points : '',
        w.score != null ? w.score : '', w.weightPct != null ? w.weightPct.toFixed(2) : '', abs(w.url)];
    });
    return [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }
  const downloadCsv = () => saveFile(`coursework-${isoDate(new Date())}.csv`, '\uFEFF' + buildCsv(), 'text/csv;charset=utf-8');

  // ---------- settings backup ----------
  function exportSettings() {
    saveFile(`data-lovers-dashboard-settings-${isoDate(new Date())}.json`, JSON.stringify({ app: 'data-lovers-dashboard', version: (chrome.runtime && chrome.runtime.getManifest ? chrome.runtime.getManifest().version : ''), exported: new Date().toISOString(), settings: S }, null, 2), 'application/json');
    toast('Settings exported');
  }
  async function importSettings(file) {
    try {
      const j = JSON.parse(await file.text());
      const incoming = j && ['data-lovers-dashboard', 'canvas-command-center'].includes(j.app) && j.settings && typeof j.settings === 'object' ? j.settings : null;
      if (!incoming) throw new Error('not a Data Lovers Dashboard settings file');
      let n = 0;
      Object.keys(DEFAULTS).forEach((k) => { if (k in incoming) { D[k] = clone(incoming[k]); n++; } });
      D.v43 = true;
      const keepS = S; S = D; try { normMd(); } finally { S = keepS; }
      refreshDrawer();
      toast(`Loaded ${n} settings. Review them, then press Apply.`);
    } catch (e) { toast(`Couldn't import: ${e.message}`); }
  }

