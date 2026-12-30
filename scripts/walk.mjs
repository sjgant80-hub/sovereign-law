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
  await step('a quoted line can be taken to be said three ways, and a privileged one cannot', () => c.run('(() => { const all = [...document.querySelectorAll("#sl-findings .sl-say")]; if (!all.length || all.some((a) => /privileged/i.test(a.closest(".sl-find").querySelector(".tag").textContent))) return false; const a = all[0]; a.addEventListener("click", (e) => e.preventDefault(), { once: true }); a.click(); const h = JSON.parse(localStorage.getItem("fallstate-clauses-1")); localStorage.removeItem("fallstate-clauses-1"); return h.from === "Sovereign Law" && h.text === a.closest(".sl-cite").querySelector("blockquote").textContent && h.text.length > 5; })()'));
  await step('a document is sent to a person (the ambiguous case is deferred)', () => c.run('[...document.querySelectorAll("#sl-findings .tag")].some(t => /person/i.test(t.textContent)) || !!document.querySelector("#sl-findings .sl-doubt")'));
  await step('a not-relevant document is refused, not invented', () => c.run('[...document.querySelectorAll("#sl-findings .tag")].some(t => /not relevant/i.test(t.textContent))'));
  result.byCall = await c.run('(() => { const o = {}; for (const t of document.querySelectorAll("#sl-findings .sl-find-head .tag")) { const k = t.textContent.trim(); o[k] = (o[k]||0)+1; } return o; })()');
  // the firewall, traced on real content: a document stamped privileged, with no lawyer named, is refused the call
  result.abstainTrace = await c.run('(() => { for (const f of document.querySelectorAll("#sl-findings .sl-find")) { const d = f.querySelector(".sl-doubt"); const m = d && d.textContent.match(/it is marked privileged, but no lawyer is named in its address lines/); if (m) return { doc: f.querySelector(".sl-find-head b").textContent, call: f.querySelector(".sl-find-head .tag").textContent.trim(), reason: m[0] }; } return null; })()');
  await step('a document stamped privileged with no lawyer named is refused the call and sent to a person', () => !!result.abstainTrace && result.abstainTrace.call === 'For a person');
  // how long the review itself takes on this machine (the kernel alone, files already read)
  result.reviewMs = await c.run('(() => { const t = performance.now(); window.__console.runReview(); return Math.max(1, Math.round(performance.now() - t)); })()');

  // --- export: cited result + re-runnable receipt, all on the device ---
  // capture what each export writes (a blob the browser downloads), so the exported CONTENT is checked, not just that a file appeared
  await c.run('window.__caps=[]; (() => { const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { try { b.text().then((t) => window.__caps.push(t)); } catch (e) {} return o(b); }; })()');
  await step('export the cited result (a real defensible-result file)', async () => { await c.click('sl-export-results'); if (!await c.until('window.__caps.length > 0', 10)) return false; try { const j = JSON.parse(await c.run('window.__caps[window.__caps.length-1]')); result.resultExport = { format: j.format, matter: j.matter, findings: Array.isArray(j.findings) ? j.findings.length : 0, hasBundleHash: !!j.bundleHash }; return j.format === 'sovereign-law-result/1' && j.findings.length > 0 && !!j.bundleHash; } catch (e) { return false; } });
  await step('export the re-runnable defensibility receipt (a real receipt file)', async () => { await c.click('sl-export-receipt'); if (!await c.until('window.__caps.length > 1', 10)) return false; try { const j = JSON.parse(await c.run('window.__caps[window.__caps.length-1]')); result.receiptExport = { format: j.format, entries: Array.isArray(j.entries) ? j.entries.length : 0, head: !!j.head, bundleHash: !!(j.bundle && j.bundle.hash) }; return j.format === 'defensible-receipt/1' && j.entries.length > 0 && !!j.head; } catch (e) { return false; } });
  await step('re-run the receipt in the tab: the chain is whole and every citation reads back', async () => { await c.click('sl-verify'); return await c.until('/re-runs clean/.test(document.querySelector("#sl-export-status").textContent)', 20); });
  result.exportStatus = await c.run('document.querySelector("#sl-export-status").textContent');
  result.downloads = readdirSync(c.downloads);
  // what the page's own re-run said: how many citations it read back from the bundle, and that none failed
  { const m = /all (\d+) citations read back word for word/.exec(result.exportStatus || ''); result.receiptCheck = { citations: m ? Number(m[1]) : 0, clean: /re-runs clean/.test(result.exportStatus || '') }; }
  // the human decides: a reviewer overturns one call; it is chained onto the receipt under their name, and the receipt still re-runs
  await step('a reviewer overturns a call and it is signed onto the receipt chain', async () => {
    await c.run('(() => { const r = document.querySelector("#sl-reviewer"); r.value = "A. Reviewer"; r.dispatchEvent(new Event("input", { bubbles: true })); const s = document.querySelector("#sl-findings .sl-sign"); s.value = "overturn:responsive"; s.dispatchEvent(new Event("change", { bubbles: true })); })()');
    await c.click('sl-verify');
    if (!await c.until('/with 1 reviewer sign-off/.test(document.querySelector("#sl-export-status").textContent) && /re-runs clean/.test(document.querySelector("#sl-export-status").textContent)', 20)) return false;
    const n0 = await c.run('window.__caps.length');
    await c.click('sl-export-receipt');
    if (!await c.until(`window.__caps.length > ${n0}`, 10)) return false;
    try { const j = JSON.parse(await c.run('window.__caps[window.__caps.length-1]')); const s = (j.signoffs || [])[0] || {}; result.signoff = { signoffs: (j.signoffs || []).length, action: s.action, call: s.call, reviewer: s.reviewer, chained: s.prev === j.machine.head }; return result.signoff.signoffs === 1 && s.action === 'overturn' && s.call === 'responsive' && s.reviewer === 'A. Reviewer' && result.signoff.chained === true; } catch (e) { return false; }
  });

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
  result.passed = steps.filter(s => s.ok).length; result.total = steps.length;
  result.pass = steps.every(s => s.ok);
  console.log(`\nWALK ${result.pass ? 'PASS' : 'FAIL'}  ${steps.filter(s => s.ok).length}/${steps.length} steps  ·  off-origin(bundle) ${result.offOrigin.length}  ·  body calls ${result.bodyCalls.length}  ·  problems ${c.problems.length}`);
  if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 1)); console.log('wrote ' + OUT); }
} finally { await c.close(); }
process.exit(result.pass ? 0 : 1);
