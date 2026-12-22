// walk.mjs — drive the live working console in a real headless Chrome (scripts/chrome.mjs) and write down what it did and
// every request it made. It is the witness for S1 (the tool is real and sovereign) and the buyer walkthrough: it USES the
// tool on the sample bundle, reads the cited findings, exports, re-runs the receipt, and opens the embedded matter reader.
//   node scripts/walk.mjs --url <url> [--out <file.json>] [--shots <dir>]
// A step passes only on an explicit true. Off-origin requests are recorded; the page's origin is read from the URL.
import { chrome } from './chrome.mjs';
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg('--url', 'http://127.0.0.1:8817/index.html');
const OUT = arg('--out', null), SHOTS = arg('--shots', null);
const origin = new URL(URL_).origin;

const steps = [];
const step = async (name, fn) => { try { const ok = await fn(); steps.push({ name, ok: ok === true }); console.log((ok === true ? 'OK  ' : 'FAIL') + '  ' + name + (ok === true || ok === false ? '' : '  -> ' + JSON.stringify(ok))); return ok === true; } catch (e) { steps.push({ name, ok: false, why: e.message }); console.log('FAIL  ' + name + '  -> ' + e.message); return false; } };

const c = await chrome({ width: 1360, height: 1000 });
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const result = { url: URL_, origin, at: new Date().toISOString().slice(0, 10) };
try {
  await c.goto(URL_);
  await c.until('document.querySelector("#sl-panel-bundle")', 30);

  await step('the page loads with no script error', () => c.problems.length === 0 || c.problems);
  await step('the working console is the first interactive section (#console before #about)', () => c.run('(() => { const b = document.body.innerHTML; return b.indexOf("id=\\"console\\"") > 0 && b.indexOf("id=\\"console\\"") < b.indexOf("id=\\"about\\""); })()'));
  await step('the bundle workflow is shown by default', () => c.run('!document.querySelector("#sl-panel-bundle").hidden'));

  // --- the sovereign review on the sample bundle ---
  const before = c.requests.length;
  await step('load the sample disclosure bundle', async () => { await c.click('sl-sample'); return await c.until('document.querySelector("#sl-findings").children.length > 0', 60); });
  await step('the brief filled itself from the sample', () => c.run('document.querySelector("#sl-brief").value.length > 200'));
  result.findings = await c.run('document.querySelector("#sl-findings").children.length');
  result.summary = await c.run('document.querySelector("#sl-summary").textContent');
  await step('findings are shown (one card per document)', () => result.findings > 0);
  await step('a finding quotes the exact page and line (cite-or-refuse: the cite)', () => c.run('!!document.querySelector("#sl-findings .sl-cite blockquote") && document.querySelector("#sl-findings .sl-cite .sl-at").textContent.indexOf("line") >= 0'));
  await step('a document is sent to a person (the ambiguous case is deferred)', () => c.run('[...document.querySelectorAll("#sl-findings .tag")].some(t => /person/i.test(t.textContent)) || !!document.querySelector("#sl-findings .sl-doubt")'));
  await step('a not-relevant document is refused, not invented', () => c.run('[...document.querySelectorAll("#sl-findings .tag")].some(t => /not relevant/i.test(t.textContent))'));
  result.byCall = await c.run('(() => { const o = {}; for (const t of document.querySelectorAll("#sl-findings .sl-find-head .tag")) { const k = t.textContent.trim(); o[k] = (o[k]||0)+1; } return o; })()');

  // --- export: cited result + re-runnable receipt, all on the device ---
  // capture what each export writes (a blob the browser downloads), so the exported CONTENT is checked, not just that a file appeared
  await c.run('window.__caps=[]; (() => { const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { try { b.text().then((t) => window.__caps.push(t)); } catch (e) {} return o(b); }; })()');
  await step('export the cited result (a real defensible-result file)', async () => { await c.click('sl-export-results'); if (!await c.until('window.__caps.length > 0', 10)) return false; try { const j = JSON.parse(await c.run('window.__caps[window.__caps.length-1]')); result.resultExport = { format: j.format, matter: j.matter, findings: Array.isArray(j.findings) ? j.findings.length : 0, hasBundleHash: !!j.bundleHash }; return j.format === 'sovereign-law-result/1' && j.findings.length > 0 && !!j.bundleHash; } catch (e) { return false; } });
  await step('export the re-runnable defensibility receipt (a real receipt file)', async () => { await c.click('sl-export-receipt'); if (!await c.until('window.__caps.length > 1', 10)) return false; try { const j = JSON.parse(await c.run('window.__caps[window.__caps.length-1]')); result.receiptExport = { format: j.format, entries: Array.isArray(j.entries) ? j.entries.length : 0, head: !!j.head, bundleHash: !!(j.bundle && j.bundle.hash) }; return j.format === 'defensible-receipt/1' && j.entries.length > 0 && !!j.head; } catch (e) { return false; } });
  await step('re-run the receipt in the tab: the chain is whole and every citation reads back', async () => { await c.click('sl-verify'); return await c.until('/re-runs clean/.test(document.querySelector("#sl-export-status").textContent)', 20); });
  result.exportStatus = await c.run('document.querySelector("#sl-export-status").textContent');
  result.downloads = readdirSync(c.downloads);

  // --- the sovereign witness: during load + review + export, what did the page send? ---
  const bundleReqs = c.requests.slice(before);
  result.bundleRequests = bundleReqs.length;
  result.offOrigin = bundleReqs.filter(r => { try { return new URL(r.url).origin !== origin; } catch { return true; } }).map(r => ({ url: r.url.slice(0, 120), by: r.by, body: r.body }));
  result.bodyCalls = bundleReqs.filter(r => r.body).map(r => r.url.slice(0, 120));
  await step('S1 · zero off-origin calls during load, review and export', () => result.offOrigin.length === 0 || result.offOrigin);
  await step('S1 · zero requests carried a body (nothing was uploaded)', () => result.bodyCalls.length === 0 || result.bodyCalls);
  if (SHOTS) await c.shot(`${SHOTS}/bundle.png`, true);

  // --- the embedded matter reader (privilege), live from the same origin on the deployed site ---
  await step('open the matter workflow (the embedded privilege reader)', async () => { await c.click('sl-tab-matter'); return await c.until('!document.querySelector("#sl-panel-matter").hidden', 10); });
  await step('the privilege reader is embedded (an iframe is present)', async () => { await new Promise(r => setTimeout(r, 2500)); return await c.run('!!document.querySelector("#sl-matter-frame iframe")'); });
  result.matterIframeSrc = await c.run('(document.querySelector("#sl-matter-frame iframe")||{}).src || null');
  result.offOriginAll = c.requests.filter(r => { try { return new URL(r.url).origin !== origin; } catch { return true; } }).map(r => ({ url: r.url.slice(0, 90), by: r.by, body: r.body }));
  if (SHOTS) await c.shot(`${SHOTS}/matter.png`, false);

  result.problems = c.problems;
  result.steps = steps;
  result.pass = steps.every(s => s.ok);
  console.log(`\nWALK ${result.pass ? 'PASS' : 'FAIL'}  ${steps.filter(s => s.ok).length}/${steps.length} steps  ·  off-origin(bundle) ${result.offOrigin.length}  ·  body calls ${result.bodyCalls.length}  ·  problems ${c.problems.length}`);
  if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 1)); console.log('wrote ' + OUT); }
} finally { await c.close(); }
process.exit(result.pass ? 0 : 1);
