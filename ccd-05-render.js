// Data Lovers Dashboard - GPA and the main render.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- GPA ----------
  function gpaOf(list, mode) {
    let pts = 0, cr = 0;
    for (const c of list) {
      const g = gradeFor(mode === 'final' ? c.final : c.current, c.id), k = creditsOf(c);
      if (g && k > 0) { pts += g.pts * k; cr += k; }
    }
    return { gpa: cr ? pts / cr : null, cr };
  }
  const modes = () => (S.scoreMode === 'both' ? ['current', 'final'] : [S.scoreMode]);
  const modeLabel = { current: 'graded', final: 'final' };

  function fmtGpa(v) {   // 3 decimals; rounding as chosen in Settings > Grades
    if (v == null) return '—';
    const f = 1000, x = S.gpaRound === 'down' ? Math.floor(v * f + 1e-9) / f : S.gpaRound === 'up' ? Math.ceil(v * f - 1e-9) / f : Math.round(v * f) / f;
    return x.toFixed(3);
  }
  function gpaChip(title, list) {
    const parts = modes().map((m) => {
      const r = gpaOf(list, m);
      return `<b data-bl="gpa">${blurring('gpa') ? shield(fmtGpa(r.gpa), '0.000') : fmtGpa(r.gpa)}</b>${S.scoreMode === 'both' ? `<small>${modeLabel[m]}</small>` : ''}`;
    });
    return `<div class="ccd-gpa"><small>${title}</small>${parts.join('<span class="sep">|</span>')}<small data-bl="credits">${blurring('credits') ? shield(gpaOf(list, 'current').cr, '00') : esc(gpaOf(list, 'current').cr)} cr</small></div>`;
  }

  // ---------- render ----------
  const root = document.createElement('div');
  const stripHtml = (h) => new DOMParser().parseFromString(h || '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim();
  const daysUntil = (d) => Math.round((startOfDay(d) - startOfDay(new Date())) / 864e5);
  const dueLabel = (n) => (n === 0 ? 'due today' : n === 1 ? 'due tomorrow' : n === -1 ? '1 day overdue' : n > 0 ? `in ${n} days` : `${-n} days overdue`);

  function gradeBlock(c, label, pct, tip) {
    const g = gradeFor(pct, c.id);
    return `<div class="ccd-grade" data-bl="grades"${tip && !blurring('grades') ? ` title="${esc(tip)}"` : ''}>${label ? `<small>${label}</small>` : ''}<span class="ccd-letter">${blurring('grades') ? shield(g ? g.letter : '—', 'X') : g ? esc(g.letter) : '—'}</span><span class="ccd-pct">${blurring('grades') ? shield(pct != null ? pct.toFixed(2) + '%' : 'no grade', '00.00%') : pct != null ? pct.toFixed(2) + '%' : 'no grade'}</span></div>`;
  }

  function shownTeachers(c) { const hide = S.teacherHide[c.id] || {}; return (c.teachers || []).filter((t) => !hide[t.id]); }
  function teacherLine(c) {   // under the title(s), small like the course code
    if (!S.showTeacher) return '';
    const ts = shownTeachers(c);
    return ts.length ? `<div class="ccd-teacher" data-bl="people">${esc(ts.map((t) => mt('people', t.name)).join(', '))}</div>` : '';
  }
  function renderCard(c) {
    const shortcuts = tabsOf(c);
    const main = S.shortcuts.map((k) => shortcuts.find((t) => t.key === k)).filter(Boolean);
    const rest = shortcuts.filter((t) => !S.shortcuts.includes(t.key));
    const tipFor = (label, pct) => { const g = gradeFor(pct, c.id); return `${label}: ${pct != null ? pct.toFixed(2) + '%' : 'no grade'}${g ? ' (' + g.letter + ')' : ''}`; };
    const grades = S.scoreMode === 'both' ? gradeBlock(c, 'Graded', c.current) + gradeBlock(c, 'Final', c.final)
      : S.scoreMode === 'final' ? gradeBlock(c, '', c.final, tipFor('Graded work only', c.current))
      : gradeBlock(c, '', c.current, tipFor('Final grade (ungraded = 0)', c.final));
    const img = S.courseImages !== 'off' && c.image && /^https?:/i.test(c.image) ? c.image : null;
    return `<article class="ccd-card${img ? ' has-img' : ''}" data-cid="${esc(c.id)}" style="--c:${esc(c.color)}${img ? `;--img:url(&quot;${esc(img)}&quot;)` : ''}">
      <div class="ccd-card-top">
        <div class="ccd-titles"><a class="ccd-cname" data-bl="courses" href="/courses/${c.id}">${esc(mt('courses', dn(c)))}</a>
          ${(() => { const sub = c.nickname ? (S.titleMode === 'both' ? c.name : S.titleMode === 'original_both' ? c.nickname : null) : null; return sub ? `<div class="ccd-orig" data-bl="courses">${esc(mt('courses', sub))}</div>` : ''; })()}
          ${teacherLine(c)}
          <div class="ccd-ccode"><span data-bl="courses">${esc(mt('courses', c.code))}</span><span class="ccd-credits" data-bl="credits" title="${blurring('credits') ? 'Change in Settings' : (creditsOf(c) ? '' : 'Not counted in GPA. ') + 'Change in Settings'}">${blurring('credits') ? shield(`${creditsOf(c)} ${creditsOf(c) === 1 ? 'credit' : 'credits'}`, '0 credits') : `${esc(creditsOf(c))} ${creditsOf(c) === 1 ? 'credit' : 'credits'}`}</span></div>
          </div>
        <div class="ccd-grades">${grades}</div>
      </div>
      <div class="ccd-links">
        ${main.map((t) => `<a href="${esc(t.url)}">${esc(t.label)}</a>`).join('')}
        ${S.showMore && rest.length ? `<div class="ccd-more" tabindex="0"><span class="ccd-more-btn">More ▾</span><div class="ccd-menu">${rest.map((t) => `<a href="${esc(t.url)}">${esc(t.label)}</a>`).join('')}</div></div>` : ''}
      </div>
    </article>`;
  }


// statements that run at start-up (after settings are loaded)
function ccdInitRender() {
  root.id = 'ccd-root';

}
