// Data Lovers Dashboard background worker: the "cc" address-bar search.

// ---- Address-bar search: type "cc", press Space/Tab, then your words ----
// The dashboard saves a small index of your classes, class pages, assignments and notifications
// (chrome.storage.local 'searchIndex'). Enter opens the best match straight away (the same first result
// the dashboard search would highlight). The other matches are listed below it, and the last line
// opens the dashboard with the search filled in.
const SEARCH = 'ccsearch:';   // content prefix of the "search the dashboard" line
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const DEFAULT = 'Search the dashboard for <match>%s</match>';
const line = (it) => `<dim>${xml(it.k)}</dim> ${xml(it.t)}${it.s ? ` <dim>- ${xml(it.s)}</dim>` : ''}`;

const CANVAS_URL = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.instructure\.com\//i;
const origin = async () => (await chrome.storage.local.get('canvasOrigin')).canvasOrigin || null;   // saved by the dashboard

async function matches(text, max) {
  const terms = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const { searchIndex } = await chrome.storage.local.get('searchIndex');
  const out = [], seen = new Set();   // Chrome needs each suggestion's link to be unique
  for (const it of searchIndex || []) {
    if (seen.has(it.u)) continue;
    const hay = (it.t + ' ' + (it.s || '')).toLowerCase();
    if (terms.every((t) => hay.includes(t))) { seen.add(it.u); out.push(it); if (out.length >= max) break; }
  }
  return out;
}

chrome.omnibox.setDefaultSuggestion({ description: DEFAULT });

chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
  if (!(await origin())) { chrome.omnibox.setDefaultSuggestion({ description: 'Open your Canvas dashboard once first, then search it from here' }); suggest([]); return; }
  const found = await matches(text, 8);
  if (!found.length) { chrome.omnibox.setDefaultSuggestion({ description: DEFAULT }); suggest([]); return; }
  chrome.omnibox.setDefaultSuggestion({ description: `Open ${line(found[0])}` });   // what Enter does
  suggest([
    ...found.slice(1).map((it) => ({ content: it.u, description: line(it) })),
    { content: SEARCH + text, description: `Search the dashboard for <match>${xml(text.trim())}</match>` },
  ]);
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const o = await origin();
  let url;
  if (CANVAS_URL.test(text)) url = text;                                                 // a suggestion line was picked
  else if (!o) return;                                                                   // the dashboard has never run: nothing to search yet (the suggestion line says so)
  else if (text.startsWith(SEARCH)) url = `${o}/?ccq=${encodeURIComponent(text.slice(SEARCH.length).trim())}`;
  else { const [top] = await matches(text, 1); url = top ? top.u : `${o}/?ccq=${encodeURIComponent(text.trim())}`; }
  if (disposition === 'currentTab') chrome.tabs.update({ url });
  else chrome.tabs.create({ url, active: disposition !== 'newBackgroundTab' });
});
