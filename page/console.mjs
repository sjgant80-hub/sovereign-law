// console.mjs — the working console. It runs the live, gated Defensible kernel in this tab, on the solicitor's own files,
// and embeds the gated privilege matter-reader. Nothing is uploaded: every file is read, reviewed and exported here.
//   bundle workflow   the solicitor's own files -> readDoc -> buildBundle -> reviewBundle(bundle, brief) -> cite-or-refuse
//                     findings -> export the cited result and the re-runnable defensibility receipt (download / copy / save)
//   matter workflow   the gated privilege reader, embedded live from the same origin (sjgant80-hub.github.io/privilege/)
// The kernel here is vendored BYTE-FOR-BYTE from the live product (kernels/defensible, hash-pinned in VENDOR-HASHES.json);
// it is imported, not reimplemented. This module is loaded as its own ES module and is never part of the baked page script.
import { readDoc, buildBundle } from '../kernels/defensible/src/read.mjs';
import { reviewBundle } from '../kernels/defensible/src/review.mjs';
import { makeReceipt, verifyReceipt, verifyAgainst, sign } from '../kernels/defensible/src/receipt.mjs';
import { normalize } from '../kernels/defensible/src/protocol.mjs';
import { sha256, hex } from '../kernels/defensible/vendor/light/sha256.mjs';
import { mountRecord } from '../kernels/store/record/panel.mjs';
import { bound } from '../kernels/store/page/lock.mjs';
import { sentence } from '../src/sentence.mjs';
import { matterFor, linesOf, pagesOf, askable } from '../kernels/keep/keep.mjs';

const $ = (id) => document.getElementById(id);
const te = new TextEncoder();
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CALL = {
  privileged: { lab: 'Privileged', cls: 'rd' }, key: { lab: 'Key document', cls: 'gd' },
  responsive: { lab: 'Responsive', cls: 'cy' }, 'not-relevant': { lab: 'Not relevant', cls: 'off' },
  abstain: { lab: 'For a person', cls: 'gd' },
};
const PAGES_NOTE = 'quoted to the page and line below, or refused';

const S = { docs: [], shut: [], sample: false, sampleMatter: '', bundle: null, result: null, receipt: null, engine: null, matterLoaded: false, signoffs: {} };

// ---- engine identity: the hash of the vendored kernel, so a receipt names the exact code that ran ----
async function engineId() {
  if (S.engine) return S.engine;
  try { const r = await fetch('kernels/defensible/VENDOR-HASHES.json'); const j = await r.json(); S.engine = { kernels: hex(sha256(te.encode(JSON.stringify(j.files || j)))).slice(0, 32) }; }
  catch { S.engine = { kernels: 'defensible-vendored' }; }
  return S.engine;
}

// ---- the brief (review protocol): validate and show problems, never throw ----
function readBrief() {
  const raw = $('sl-brief') ? $('sl-brief').value : '';
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return { ok: false, why: 'the brief is not valid JSON: ' + e.message, protocol: null }; }
  const n = normalize(parsed);
  return { ok: n.ok, why: n.problems.join('; '), protocol: parsed, matter: n.protocol.matter, problems: n.problems };
}
function showBrief() {
  const b = readBrief(), out = $('sl-brief-status');
  if (!out) return b;
  if (b.ok) out.innerHTML = `<span class="pass">Brief ready</span> — ${esc(b.matter)}${b.problems && b.problems.length ? ' <span class="hint">(' + esc(b.problems.join('; ')) + ')</span>' : ''}`;
  else out.innerHTML = `<span class="fail">Brief not ready</span> — ${esc(b.why)}`;
  return b;
}

// ---- files ----
// a file held by another program, or not fully on this computer yet, cannot be opened by the page: it is named, never dropped in silence
const notOpened = (names) => (names.length ? `Not opened, so not read: ${names.join(', ')}. Close ${names.length === 1 ? 'it' : 'them'} in other programs, or finish the download, then add ${names.length === 1 ? 'it' : 'them'} again.` : '');
function renderFileList() {
  const el = $('sl-filelist'); if (!el) return;
  const not = S.shut.length ? `<p class="fail">${esc(notOpened(S.shut))}</p>` : '';
  if (!S.docs.length) { el.innerHTML = not || '<span class="hint">No files chosen yet. Drop a disclosure bundle here, choose files, or load the sample.</span>'; return; }
  const read = S.docs.filter((d) => d.state === 'read').length, part = S.docs.filter((d) => d.state === 'partial').length, un = S.docs.filter((d) => d.state === 'unread').length;
  el.innerHTML = `<b>${S.docs.length}</b> file${S.docs.length === 1 ? '' : 's'} read on this device · ${read} read, ${part} part-read, ${un} a person must open` +
    `<div class="sl-chips">${S.docs.slice(0, 40).map((d) => `<span class="sl-chip ${d.state}">${esc((d.name || '').split('/').pop())}</span>`).join('')}${S.docs.length > 40 ? `<span class="sl-chip">+${S.docs.length - 40} more</span>` : ''}</div>` + not;
}
async function addFiles(fileList) {
  const files = [...fileList].filter((f) => f && f.name);
  if (!files.length) return;
  if (S.sample) resetFiles();   // a person's own files are never read beside the made-up ones
  setBusy(`Reading ${files.length} file${files.length === 1 ? '' : 's'} on this device…`);
  for (const f of files) {
    const name = f.webkitRelativePath || f.name, was = S.shut.indexOf(name);
    try { S.docs.push(readDoc(name, new Uint8Array(await f.arrayBuffer()))); if (was >= 0) S.shut.splice(was, 1); } catch { if (was < 0) S.shut.push(name); }
  }
  S.bundle = S.docs.length ? buildBundle(S.docs) : null; S.result = null; S.receipt = null;
  renderFileList(); setBusy(''); setExportState();
}
function resetFiles() { S.docs = []; S.shut = []; S.sample = false; S.bundle = null; S.result = null; S.receipt = null; renderFileList(); if ($('sl-findings')) $('sl-findings').innerHTML = ''; if ($('sl-summary')) $('sl-summary').innerHTML = ''; setExportState();
  if (S.record) S.record.fresh();   // a name typed for the last matter's record is not kept for the next one's files
}

// ---- the review ----
function setBusy(msg) { const el = $('sl-summary'); if (el && msg) el.innerHTML = `<span class="hint">${esc(msg)}</span>`; }
function runReview() {
  const b = showBrief();
  if (!S.bundle || !S.docs.length) { if ($('sl-summary')) $('sl-summary').innerHTML = '<span class="fail">Choose some files (or load the sample) first.</span>'; return; }
  if (!b.ok) { if ($('sl-summary')) $('sl-summary').innerHTML = `<span class="fail">The brief must be ready before a review: ${esc(b.why)}</span>`; return; }
  const r = reviewBundle(S.bundle, b.protocol);
  if (!r.ok) { if ($('sl-summary')) $('sl-summary').innerHTML = `<span class="fail">${esc(r.why)}</span>`; return; }
  S.result = r; S.receipt = null; S.signoffs = {};
  renderFindings(r); setExportState(); signStatus();
}
// a quoted line can be taken to FallState, on this device, to be said to a client, a partner or anyone. A privileged document's never is
const HANDED = 'fallstate-clauses-1', SAY = 'https://sjgant80-hub.github.io/fallstate/#law';
function onSay(e) {
  const a = e.target.closest ? e.target.closest('.sl-say') : null; if (!a) return;
  try { localStorage.setItem(HANDED, JSON.stringify({ from: 'Sovereign Law', text: a.dataset.say })); } catch { /* it opens empty, and the line can be pasted */ }
}
const wholeOf = (c) => sentence((((((S.bundle.docs.find((d) => d.id === c.doc) || {}).pages || [])[c.page - 1]) || {}).lines), c.from, c.to) || c.text;   // the whole sentence the quoted line belongs to
function citeHTML(c, say) {
  return `<div class="sl-cite"><span class="sl-at">${esc(c.doc)} · p${c.page} · line ${c.from}${c.to !== c.from ? '–' + c.to : ''}</span><blockquote>${esc(c.text)}</blockquote><span class="hint">stands on: ${esc(c.rule)}${c.term ? ' — “' + esc(c.term) + '”' : ''}</span>${say === true ? ` <a class="sl-say" data-say="${esc(wholeOf(c))}" href="${SAY}" target="_blank" rel="noopener">Say it three ways →</a>` : ''}</div>`;
}
function findingHTML(f) {
  const call = CALL[f.call] || { lab: f.call, cls: '' };
  const basis = (f.basis || []).map((c) => citeHTML(c, f.call === 'key' || f.call === 'responsive')).join('');
  const doubt = (f.doubt || []).map((d) => `<div class="sl-doubt"><b>For a person:</b> ${esc(d.reason)}${(d.cites || []).map((c) => citeHTML(c)).join('')}</div>`).join('');
  const refused = f.call === 'not-relevant' ? `<p class="hint">A whole read of this document found nothing of the brief — it is not quoted because there is nothing to quote.</p>` : '';
  const signoff = `<div class="sl-sign-wrap"><span class="hint">Your decision:</span> <select class="sl-sign" data-doc="${esc(f.doc)}" aria-label="Your decision on ${esc(f.doc)}"><option value="">— rely on the machine's call</option><option value="agree">Agree with it</option><option value="defer">Send to a person</option><option value="overturn:privileged">Overturn → privileged</option><option value="overturn:key">Overturn → key document</option><option value="overturn:responsive">Overturn → responsive</option><option value="overturn:not-relevant">Overturn → not relevant</option></select></div>`;
  return `<div class="sl-find ${call.cls}"><div class="sl-find-head"><span class="tag ${call.cls}">${esc(call.lab)}</span><b>${esc((f.name || f.doc).split('/').pop())}</b><span class="hint">${f.pages || 0} page${f.pages === 1 ? '' : 's'}${f.issues && f.issues.length ? ' · issues ' + esc(f.issues.join(', ')) : ''}</span></div>${basis}${doubt}${refused}${signoff}</div>`;
}
function renderFindings(r) {
  const by = r.summary.by || {};
  const order = ['privileged', 'key', 'responsive', 'abstain', 'not-relevant'];
  if ($('sl-summary')) $('sl-summary').innerHTML = `<b>${r.findings.length}</b> document${r.findings.length === 1 ? '' : 's'} reviewed · ` +
    order.filter((k) => by[k]).map((k) => `${by[k]} ${esc((CALL[k] || { lab: k }).lab.toLowerCase())}`).join(' · ') +
    (r.summary.unreadPages || r.summary.unreadFiles ? ` · <span class="fail">${(r.summary.unreadFiles || 0)} file${r.summary.unreadFiles === 1 ? '' : 's'} and ${(r.summary.unreadPages || 0)} page${r.summary.unreadPages === 1 ? '' : 's'} a person must open</span>` : '') +
    ` — every call ${PAGES_NOTE}.`;
  const show = r.findings.slice().sort((a, bb) => order.indexOf(a.call) - order.indexOf(bb.call));
  if ($('sl-findings')) $('sl-findings').innerHTML = show.map(findingHTML).join('');
}

// ---- the reviewer's sign-off: a human agrees, overturns or defers each call, recorded on the receipt's chain ----
function onSign(e) {
  const sel = e.target.closest ? e.target.closest('.sl-sign') : null; if (!sel) return;
  const doc = sel.getAttribute('data-doc'), v = sel.value;
  if (!v) delete S.signoffs[doc];
  else { const [action, call] = v.split(':'); S.signoffs[doc] = { action, call: call || null }; }
  signStatus();
  if (S.record) S.record.refresh();
}
function signoffList() { return Object.entries(S.signoffs).filter(([, v]) => v && v.action); }
function signStatus() {
  const el = $('sl-sign-status'); if (!el) return;
  const n = signoffList().length, total = S.result ? S.result.findings.length : 0;
  const reviewer = $('sl-reviewer') && $('sl-reviewer').value.trim();
  el.innerHTML = n === 0 ? `<span class="hint">Optional: record your own decision on any document above; it is chained onto the receipt.</span>`
    : reviewer ? `<span class="pass">${n} of ${total} documents have your decision — they will be signed by ${esc(reviewer)} on the receipt.</span>`
    : `<span class="fail">${n} decision${n === 1 ? '' : 's'} recorded — add your name below to sign them onto the receipt.</span>`;
}
// applySignoffs(r) → { receipt, n }: each recorded decision chained on as a reviewer sign-off (needs a reviewer name)
function applySignoffs(r) {
  const reviewer = $('sl-reviewer') ? $('sl-reviewer').value.trim() : '';
  const list = signoffList();
  if (!list.length || !reviewer) return { receipt: r, n: 0 };
  let cur = r, n = 0;
  for (const [doc, v] of list) { const res = sign(cur, { doc, action: v.action, call: v.call, reviewer, at: new Date().toISOString().slice(0, 10) }); if (res.ok) { cur = res.receipt; n++; } }
  return { receipt: cur, n };
}

// ---- export: the cited result and the re-runnable receipt; nothing leaves the device unless the solicitor saves it ----
function download(name, text, type) {
  try { const blob = new Blob([text], { type: type || 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); return true; } catch { return false; }
}
function setExportState() {
  const on = !!(S.result && S.result.ok);
  for (const id of ['sl-export-results', 'sl-export-receipt', 'sl-copy', 'sl-verify', 'sl-save']) { const el = $(id); if (el) el.disabled = !on; }
  if (S.record) S.record.refresh();
}
async function buildReceipt() {
  if (S.receipt) return S.receipt;
  const b = readBrief(); if (!b.ok || !S.result) return null;
  S.receipt = makeReceipt({ bundle: S.bundle, protocol: b.protocol, findings: S.result.findings, engine: await engineId() });
  return S.receipt;
}
function exportStatus(msg, bad) { const el = $('sl-export-status'); if (el) el.innerHTML = bad ? `<span class="fail">${esc(msg)}</span>` : `<span class="pass">${esc(msg)}</span>`; }
async function exportResults() {
  if (!S.result) return;
  const b = readBrief();
  const out = { format: 'sovereign-law-result/1', matter: b.matter, bundleHash: S.bundle.hash, summary: S.result.summary, findings: S.result.findings };
  download('defensible-result.json', JSON.stringify(out, null, 1)) ? exportStatus('Saved defensible-result.json to your device.') : exportStatus('Your browser blocked the download.', true);
}
async function exportReceipt() {
  const base = await buildReceipt(); if (!base) return;
  const { receipt, n } = applySignoffs(base);
  const msg = `Saved the re-runnable defensibility receipt${n ? ` with ${n} reviewer sign-off${n === 1 ? '' : 's'}` : ''} to your device.`;
  download('defensibility-receipt.json', JSON.stringify(receipt, null, 1)) ? exportStatus(msg) : exportStatus('Your browser blocked the download.', true);
}
async function copySummary() {
  if (!S.result) return; const s = S.result.summary;
  const text = `Defensible review — ${readBrief().matter}\n${S.result.findings.length} documents reviewed.\n` + Object.entries(s.by).filter(([, n]) => n).map(([k, n]) => `  ${k}: ${n}`).join('\n') + `\nPages a person must still read: ${s.toRead}. Nothing was uploaded.`;
  try { await navigator.clipboard.writeText(text); exportStatus('Summary copied to the clipboard.'); } catch { exportStatus('Copy is blocked here — use the downloads instead.', true); }
}
async function verifyHere() {
  const base = await buildReceipt(); if (!base) return;
  const { receipt: r, n } = applySignoffs(base);
  const whole = verifyReceipt(r), against = verifyAgainst(r, S.bundle);
  exportStatus(whole.ok && against.ok ? `Receipt re-runs clean on this device: the hash chain is whole${n ? ` (with ${n} reviewer sign-off${n === 1 ? '' : 's'})` : ''} and all ${against.checked} citations read back word for word from your bundle.` : `Receipt check failed: ${esc((whole.ok ? against.bad[0] && against.bad[0].why : whole.why) || 'unknown')}`, !(whole.ok && against.ok));
}
function saveLocal() {
  if (!S.result) return;
  try { localStorage.setItem('sovereign-law:last', JSON.stringify({ at: Date.now(), matter: readBrief().matter, summary: S.result.summary })); exportStatus('Saved a record of this review in this browser only.'); } catch { exportStatus('This browser would not save locally.', true); }
}

// ---- the shared record: the lines a key or responsive call stands on, unless the solicitor overturned it or sent it to a person. A privileged
// document is never put in it: a record can be downloaded and passed on ----
// (kernels/keep/keep.mjs holds the rules). The matter is the one the brief names; a brief with no matter in it, or the sample's brief over a
// person's own files, opens nobody's record until they type a name.
const matterOnBrief = () => matterFor((readBrief().protocol || {}).matter, S.sampleMatter, S.sample);
const provedLines = () => (S.result && S.result.ok ? linesOf({ product: 'Sovereign Law', matter: matterOnBrief(), findings: S.result.findings, actions: S.signoffs, bundle: S.bundle }) : []);

// ---- the sample: one click, the real kernel on a real (synthetic) bundle, so a cold visitor sees it work ----
async function loadSample() {
  try {
    setBusy('Loading the sample disclosure bundle on this device…');
    const man = await (await fetch('sample/manifest.json')).json();
    const brief = await (await fetch('sample/protocol.json')).text();
    if ($('sl-brief')) $('sl-brief').value = brief;
    resetFiles();
    for (const rel of man.files) {
      try { const bytes = new Uint8Array(await (await fetch('sample/bundle/' + rel)).arrayBuffer()); S.docs.push(readDoc(rel, bytes)); } catch { /* skip */ }
    }
    S.sample = true; S.sampleMatter = JSON.parse(brief).matter;
    S.bundle = buildBundle(S.docs); renderFileList(); showBrief();
    runReview();
  } catch (e) { if ($('sl-summary')) $('sl-summary').innerHTML = `<span class="fail">The sample could not be loaded: ${esc(e.message)}</span>`; }
}

// ---- workflow switch + the embedded gated privilege reader ----
function showTab(which) {
  for (const t of ['bundle', 'matter']) {
    const tab = $('sl-tab-' + t), panel = $('sl-panel-' + t);
    if (tab) tab.setAttribute('aria-selected', String(t === which));
    if (panel) panel.hidden = t !== which;
  }
  if (which === 'matter' && !S.matterLoaded) {
    const holder = $('sl-matter-frame');
    if (holder) { const f = document.createElement('iframe'); f.src = 'https://sjgant80-hub.github.io/privilege/'; f.title = 'The gated privilege matter-reader, embedded live from the same origin'; f.loading = 'lazy'; f.setAttribute('referrerpolicy', 'no-referrer'); holder.appendChild(f); S.matterLoaded = true; }
  }
}

// ---- contact: opens the solicitor's own email app with name, firm and email filled in; nothing is sent from this page ----
function prepareEmail() {
  const v = (id) => ($(id) && $(id).value ? $(id).value.replace(/[\r\n]+/g, ' ').trim() : '');
  const name = v('c-name'), firm = v('c-firm'), email = v('c-email'), st = $('c-status');
  if (!name || !firm || !email) { if (st) st.innerHTML = '<span class="fail">Please add your name, firm and email.</span>'; return; }
  const subject = encodeURIComponent('Sovereign Law — pilot enquiry');
  const body = encodeURIComponent(`Name: ${name}\nFirm: ${firm}\nEmail: ${email}\n\nWe would like to talk about a Sovereign Law pilot.\n\n(No client or matter detail here — that stays on our own machine.)`);
  try { window.location.href = `mailto:hello@ai-nativesolutions.com?subject=${subject}&body=${body}`; if (st) st.innerHTML = '<span class="pass">Your email app is opening with the message ready — nothing was sent from this page.</span>'; }
  catch { if (st) st.innerHTML = '<span class="fail">Could not open an email app — write to hello@ai-nativesolutions.com.</span>'; }
}

// ---- wire it up ----
function init() {
  const drop = $('sl-drop');
  if (drop) {
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files); });
  }
  if ($('sl-files')) $('sl-files').addEventListener('change', (e) => addFiles(e.target.files));
  if ($('sl-folder')) $('sl-folder').addEventListener('change', (e) => addFiles(e.target.files));
  if ($('sl-review')) $('sl-review').addEventListener('click', runReview);
  if ($('sl-reset')) $('sl-reset').addEventListener('click', resetFiles);
  if ($('sl-sample')) $('sl-sample').addEventListener('click', loadSample);
  if ($('sl-brief')) $('sl-brief').addEventListener('input', () => { clearTimeout(S.t); S.t = setTimeout(() => { showBrief(); if (S.record) S.record.refresh(); }, 300); });   // the matter named here is the record's
  if ($('sl-export-results')) $('sl-export-results').addEventListener('click', exportResults);
  if ($('sl-export-receipt')) $('sl-export-receipt').addEventListener('click', exportReceipt);
  if ($('sl-copy')) $('sl-copy').addEventListener('click', copySummary);
  if ($('sl-verify')) $('sl-verify').addEventListener('click', verifyHere);
  if ($('sl-save')) $('sl-save').addEventListener('click', saveLocal);
  if ($('sl-tab-bundle')) $('sl-tab-bundle').addEventListener('click', () => showTab('bundle'));
  if ($('sl-tab-matter')) $('sl-tab-matter').addEventListener('click', () => showTab('matter'));
  if ($('c-send')) $('c-send').addEventListener('click', prepareEmail);
  if ($('sl-contact')) $('sl-contact').addEventListener('submit', (e) => e.preventDefault());
  if ($('sl-findings')) $('sl-findings').addEventListener('change', onSign);
  if ($('sl-findings')) $('sl-findings').addEventListener('click', onSay);
  if ($('sl-reviewer')) $('sl-reviewer').addEventListener('input', signStatus);
  renderFileList(); setExportState(); showBrief();
  // a question goes only to documents that are clear of privilege, as the calls and the solicitor's own decisions stand now
  const askNow = () => askable({ bundle: S.bundle, findings: S.result && S.result.ok ? S.result.findings : [], actions: S.signoffs }), reviewed = () => !!(S.result && S.result.ok);
  const apart = () => { if (S.bundle && !reviewed()) return 'Run the review first: a question goes only to documents it has found clear of privilege.'; const n = askNow().apart; return n ? `${n} document${n === 1 ? ' is' : 's are'} left out: called privileged, in doubt, or sent up. No question reads ${n === 1 ? 'it' : 'them'}.` : ''; };
  S.record = mountRecord({ el: $('sl-record'), product: 'Sovereign Law', lines: provedLines, pages: () => pagesOf(S.bundle), readers: { start: () => bound(new URL('../kernels/store/coordinator/readers.js', import.meta.url)), pages: () => askNow().pages, apart }, owner: matterOnBrief });
  window.__console = { S, runReview, loadSample, showTab, readBrief };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
