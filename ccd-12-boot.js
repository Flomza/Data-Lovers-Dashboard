// Data Lovers Dashboard - Mounting and start-up.
// (Plain script; all ccd-*.js files share one scope and load in the order listed in manifest.json.)
'use strict';

  // ---------- mount ----------
  function mount() {
    const content = document.getElementById('content');
    if (!content || !content.parentNode) return false;
    if (root.parentNode !== content.parentNode) content.parentNode.insertBefore(root, content);
    return true;
  }
  function ensure() {
    const de = document.documentElement;
    if (!de.classList.contains('ccd-active')) de.classList.add('ccd-active');
    if (!root.isConnected) mount();
  }

// the start-up sequence
async function ccdRun() {
  document.documentElement.classList.add('ccd-active');
  stored = await chrome.storage.local.get(['settings', 'tabsCache', 'scoreHistory', 'auditOff', 'snap']);
  S = Object.assign({}, DEFAULTS, stored.settings || {});
  tabsCache = stored.tabsCache || {};
  scoreHistory = stored.scoreHistory || {};   // 'courseId:assignmentId' -> [{score, at}] seen over time (detects regrades)
  auditOff = !!(stored.auditOff && Date.now() - stored.auditOff < 864e5);   // students are usually not allowed; skip for a day after a refusal
  ccdInitCore();
  ccdInitPrivacy();
  ccdInitRender();
  ccdInitNotifications();
  ccdInitSearch();
  ccdInitEvents();
  observer = new MutationObserver(ensure);
  observer.observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['class'],
  });
  if (!mount()) {
    await new Promise((res, rej) => {
      const iv = setInterval(() => {
        if (mount()) { clearInterval(iv); res(); }
        else if (document.readyState !== 'loading') { clearInterval(iv); rej(NOT_CANVAS); }   // page finished parsing and has no Canvas #content
      }, 50);
    });
  }
  root.innerHTML = '<div class="ccd-empty">Loading your courses…</div>';
  warm = loadSnap();
  try {   // arrived from the address bar ("cc <words>"): open the dashboard search with those words
    const u = new URL(location.href), q = u.searchParams.get('ccq');
    if (q) { searchQ = q; searchOpen = true; srActive = 0; focusSearchOnce = true; }   // ?ccq= stays in the address, so reloading brings the search back
  } catch (e) { /* ignore */ }
  await reload();
  if (!S.setupDone && !drawerOpen) openWizard();   // first time on the dashboard after installing: guided setup
  try { sessionStorage.removeItem('ccd_retry'); } catch (e) { /* ignore */ }
}

let observer = null;
const NOT_CANVAS = new Error('not a Canvas dashboard');
(async () => {
  if (location.pathname !== '/') return;
  if (new URLSearchParams(location.search).get('classic') === '1') return;
  try {
    await ccdRun();
  } catch (e) {
    // Never leave a blank page: on any startup failure, fall back to the classic Canvas dashboard.
    if (e !== NOT_CANVAS) console.error('[Data Lovers Dashboard] failed to start:', e);
    if (observer) observer.disconnect();
    document.documentElement.classList.remove('ccd-active', 'ccd-dark');
    const msg = String((e && e.message) || e);
    try {
      if (/context invalidated|Extension context/i.test(msg) && !sessionStorage.getItem('ccd_retry')) {
        sessionStorage.setItem('ccd_retry', '1');
        setTimeout(() => location.reload(), 1500);   // extension was mid-reload: try once more
      }
    } catch (e2) { /* ignore */ }
  }
})();
