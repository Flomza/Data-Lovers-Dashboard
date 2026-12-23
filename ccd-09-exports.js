// Data Lovers Dashboard - Markdown, CSV and settings backup.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- markdown export ----------
  function workLine(w) {
    const c = courseById(w.courseId), e = effDate(w);
    const cell = {
      title: () => (S.mdLink === false ? w.title : `[${w.title.replace(/([\[\]])/g, '\\$1')}](${abs(w.url)})`),
      course: () => dn(c),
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
  function buildMarkdown(onlyWeek = null) {
    const list = filteredWork().filter((w) => onlyWeek === null || String(groupKey(w)) === String(onlyWeek));
    lastMdN = list.length;
    const byWeek = !!(S.weekSepMd && dateSort());              // week delimiters on: weeks first, then the chosen grouping inside each week
    const inner = S.mdGroup === 'course' || S.mdGroup === 'weekday' || S.mdGroup === 'date' ? S.mdGroup : null;
    const top = byWeek ? 'week' : (S.mdGroup === 'week' || S.mdGroup === 'course' || S.mdGroup === 'weekday' || S.mdGroup === 'date' ? S.mdGroup : 'none');
    const label = (w, mode) => {
      const e = effDate(w);
      if (mode === 'week') return weekText(groupKey(w));
      if (mode === 'course') return dn(courseById(w.courseId));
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

