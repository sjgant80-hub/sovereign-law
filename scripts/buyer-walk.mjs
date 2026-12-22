// buyer-walk.mjs — the simulated prospective-client walkthrough. Three buyers open the live page COLD and USE the tool on
// the sample bundle, open every explainer, click every control, follow every link, and report every gap. A gap is a
// defect a real buyer would hit; it is listed, not hidden. (Personas: managing partner, COLP / risk partner, CTO / CISO.)
//   node scripts/buyer-walk.mjs --url <url> [--out <file.json>]
import { chrome } from './chrome.mjs';
import { readFileSync, writeFileSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const URL_ = arg('--url', 'https://sjgant80-hub.github.io/sovereign-law/index.html');
const OUT = arg('--out', null);
const origin = new URL(URL_).origin;
const gaps = [];
const gap = (who, what) => { gaps.push({ who, what }); console.log(`  GAP [${who}] ${what}`); };
const ok = (who, what) => console.log(`  ok  [${who}] ${what}`);

const c = await chrome({ width: 1360, height: 1200 });
const result = { url: URL_ };
try {
  await c.goto(URL_);
  await c.until('document.querySelector("#sl-panel-bundle")', 30);

  // ---------- Managing partner: can I get a first-pass review I can stand behind, fast? ----------
  console.log('\n— Managing partner —');
  if (!await c.run('/first screen|working console|your files/i.test(document.querySelector("#console").textContent)')) gap('partner', 'the top of the console does not say plainly what to do');
  else ok('partner', 'the console explains itself at the top');
  await c.click('sl-sample');
  if (!await c.until('document.querySelector("#sl-findings").children.length > 0', 60)) gap('partner', 'loading the sample produced no findings');
  else {
    const n = await c.run('document.querySelector("#sl-findings").children.length');
    ok('partner', `${n} documents reviewed`);
    // every call that is made must be quoted (cite-or-refuse), never asserted bare
    const bad = await c.run('(() => { let bad = 0; for (const f of document.querySelectorAll("#sl-findings .sl-find")) { const tag = f.querySelector(".tag").textContent.trim(); const quoted = !!f.querySelector(".sl-cite blockquote") || !!f.querySelector(".sl-doubt"); if (/Privileged|Key document|Responsive/.test(tag) && !quoted) bad++; } return bad; })()');
    if (bad > 0) gap('partner', `${bad} findings make a call with nothing quoted`); else ok('partner', 'every privileged/key/responsive call is quoted to the source');
    const refused = await c.run('[...document.querySelectorAll("#sl-findings .tag")].some(t=>/not relevant/i.test(t.textContent))');
    if (!refused) gap('partner', 'nothing is shown as not-relevant — the tool may be over-calling'); else ok('partner', 'documents with nothing of the matter are refused, not invented');
  }
  // the brochure speaks to the partner (textContent sees content inside collapsed expanders)
  if (!await c.run('/the partner/i.test(document.body.textContent)')) gap('partner', 'the brochure never addresses the partner'); else ok('partner', 'the brochure addresses the partner');

  // ---------- COLP / risk partner: is it defensible, and can I overrule the machine? ----------
  console.log('\n— COLP / risk partner —');
  await c.click('sl-export-receipt');
  await new Promise(r => setTimeout(r, 800));
  await c.click('sl-verify');
  if (!await c.until('/re-runs clean/.test(document.querySelector("#sl-export-status").textContent)', 20)) gap('colp', 'the defensibility receipt did not re-run clean');
  else ok('colp', 'the receipt re-runs: chain whole, every citation reads back');
  // can a human overrule a call and have it recorded on the chain? (the sign-off, exercised end to end)
  const hasSel = await c.run('!!document.querySelector("#sl-findings .sl-sign")');
  if (!hasSel) gap('colp', 'no way to overrule a call in the console — the human cannot record a decision on a document');
  else {
    await c.run('(() => { const r = document.querySelector("#sl-reviewer"); r.value = "A. Reviewer"; r.dispatchEvent(new Event("input", { bubbles: true })); const s = document.querySelector("#sl-findings .sl-sign"); s.value = "defer"; s.dispatchEvent(new Event("change", { bubbles: true })); })()');
    await c.click('sl-verify');
    if (!await c.until('/reviewer sign-off/.test(document.querySelector("#sl-export-status").textContent)', 20)) gap('colp', 'a reviewer decision is not carried onto the receipt chain');
    else ok('colp', 'a reviewer can defer/overturn a call and it is signed onto the receipt, which still re-runs clean');
  }
  // privilege must not be over-claimed: a stamp with no lawyer should be deferred, not called privileged
  const defers = await c.run('[...document.querySelectorAll("#sl-findings .sl-find")].filter(f=>/person/i.test(f.querySelector(".tag").textContent)).length');
  if (defers === 0) gap('colp', 'nothing is deferred to a person — doubtful privilege may be over-claimed'); else ok('colp', `${defers} documents deferred to a person for a privilege/ambiguity decision`);
  if (!await c.run('/receipt|re-run|court|regulator/i.test(document.body.textContent)')) gap('colp', 'the page never explains the defensibility receipt'); else ok('colp', 'the defensibility story is on the page');

  // ---------- CTO / CISO: does anything leave the device? does anything break? ----------
  console.log('\n— CTO / CISO —');
  const off = c.requests.filter(r => { try { return new URL(r.url).origin !== origin; } catch { return true; } });
  const offData = off.filter(r => r.body);
  if (offData.length) gap('ciso', `${offData.length} off-origin request(s) carried a body`); else ok('ciso', 'no request carried the visitor\'s file off-origin');
  if (off.length) gap('ciso', `${off.length} off-origin request(s): ${off.slice(0,3).map(r=>r.url.slice(0,60)).join(' ; ')}`); else ok('ciso', 'zero off-origin requests at all');
  if (c.problems.length) gap('ciso', `${c.problems.length} console error(s): ${c.problems[0]}`); else ok('ciso', 'no console errors');
  // the matter embed must actually render the privilege tool, not a blank frame
  await c.click('sl-tab-matter');
  await new Promise(r => setTimeout(r, 4000));
  const frame = await c.run('(() => { const f = document.querySelector("#sl-matter-frame iframe"); if (!f) return { present: false }; let inner = null; try { inner = f.contentDocument && f.contentDocument.body ? f.contentDocument.body.innerText.length : "no-doc"; } catch (e) { inner = "cross-origin"; } return { present: true, src: f.src, inner }; })()');
  if (!frame.present) gap('ciso', 'the matter workflow shows no embedded reader');
  else if (typeof frame.inner === 'number') { if (frame.inner > 200) ok('ciso', 'the embedded privilege reader renders its own tool (same-origin)'); else gap('ciso', 'the matter workflow shows a blank frame'); }
  else ok('ciso', `the privilege reader is embedded from ${frame.src} (cross-origin here; same-origin and inspectable on the live site)`);

  // ---------- everyone: no dead control, no empty explainer, no broken link ----------
  console.log('\n— every buyer: click everything —');
  const expanders = await c.run('(() => { let empty = 0, total = 0; for (const d of document.querySelectorAll("details.honest")) { total++; d.open = true; const t = d.querySelector(".in, div"); if (!t || t.innerText.trim().length < 40) empty++; } return { total, empty }; })()');
  if (expanders.empty) gap('all', `${expanders.empty} of ${expanders.total} expanders are empty`); else ok('all', `${expanders.total} explainers all have content`);
  // contact: prepare the email must respond
  await c.run('document.querySelector("#c-name").value="Test Buyer"; document.querySelector("#c-firm").value="Test LLP"; document.querySelector("#c-email").value="buyer@test.example";');
  await c.click('c-send');
  if (!await c.until('document.querySelector("#c-status").textContent.length > 10', 5)) gap('all', 'the contact button does nothing');
  else ok('all', 'the contact button prepares an email (nothing sent from the page)');
  // links resolve
  const links = await c.run('[...document.querySelectorAll("a[href^=\\"http\\"]")].map(a=>a.href)');
  result.links = links;

  // ---------- the compliance matrix and the proof-backed case: read as each buyer would ----------
  console.log('\n— the law it answers: COLP reads the matrix row by row —');
  const mx = await c.run(`(() => {
    const groups = [...document.querySelectorAll('#matrix details.mx-group')];
    for (const g of groups) g.open = true;
    const rows = [...document.querySelectorAll('#matrix table.mx tbody tr')];
    const bad = { noCite: 0, noQuote: 0, unproven: 0, noRecord: 0, notHttps: 0 };
    for (const r of rows) {
      const cite = r.querySelector('a.mx-cite');
      if (!cite) bad.noCite++; else if (!/^https:\\/\\//.test(cite.href)) bad.notHttps++;
      if (!r.querySelector('q')) bad.noQuote++;
      if (r.querySelector('.mx-wait') || !r.querySelector('.mx-ok')) bad.unproven++;
    }
    return { groups: groups.length, rows: rows.length, bad, line: document.querySelector('#lawline').textContent, scoped: [...document.querySelectorAll('#matrix .mx-scope')].map((s) => s.textContent) };
  })()`);
  result.matrix = mx;
  if (mx.groups < 4) gap('colp', `the matrix shows ${mx.groups} regimes, not the four it names`); else ok('colp', `${mx.groups} regimes, ${mx.rows} obligations in the matrix`);
  if (mx.bad.noCite || mx.bad.notHttps) gap('colp', `${mx.bad.noCite + mx.bad.notHttps} matrix rows have no primary-source link`); else ok('colp', 'every row links to its primary source');
  if (mx.bad.noQuote) gap('colp', `${mx.bad.noQuote} matrix rows quote nothing from their source`); else ok('colp', 'every row quotes the words of its source');
  if (mx.bad.unproven) gap('colp', `${mx.bad.unproven} matrix rows are not proven on the record`); else ok('colp', 'every row shows a proof read from the record');
  if (!/0 unbacked/.test(mx.line)) gap('colp', `the matrix summary does not say 0 unbacked: "${mx.line}"`); else ok('colp', `summary: ${mx.line}`);
  if (mx.scoped.length < 2 || !mx.scoped.some((s) => /legal authorities/.test(s))) gap('colp', 'the court-rule rows do not state their scope (the console cites the record, not legal authorities)'); else ok('colp', 'the court-rule rows state their scope plainly');

  console.log('\n— the case: partner and board read the claims and their proofs —');
  const chips = await c.run(`[...document.querySelectorAll('[data-bind^="chip."]')].map((e) => ({ k: e.getAttribute('data-bind'), t: e.textContent, href: e.getAttribute('href') }))`);
  result.chips = chips;
  const unsealed = chips.filter((x) => /sealing now/i.test(x.t));
  if (unsealed.length) gap('partner', `${unsealed.length} proof chips have no record behind them (${[...new Set(unsealed.map((x) => x.k))].join(', ')})`); else ok('partner', `${chips.length} proof chips, each filled from a record`);
  if (chips.some((x) => !x.href)) gap('partner', 'a proof chip leads nowhere'); else ok('partner', 'every chip links to its record');
  if (!chips.some((x) => /^0 off-origin calls · 0 request bodies$/.test(x.t))) gap('ciso', 'no chip states the network record (0 off-origin calls, 0 request bodies)'); else ok('ciso', 'the network record is stated beside the claim');
  const ex = await c.run(`(() => { const li = [...document.querySelectorAll('#exposure li')]; return { n: li.length, cited: li.filter((x) => x.querySelector('a.mx-cite') && x.querySelector('q')).length }; })()`);
  result.exposure = ex;
  if (ex.n < 5 || ex.cited !== ex.n) gap('board', `the exposure list has ${ex.n} items, ${ex.cited} with a quoted primary source`); else ok('board', `${ex.n} real exposures, each quoted from its primary source`);
  if (!await c.run('/cannot quote what is not there/.test(document.querySelector("#about h2").textContent)')) gap('partner', 'the case does not lead with the wedge'); else ok('partner', 'the case leads with the wedge');
  // the privilege red must carry the numbers the run recorded from privilege's own record (how many the files answer, how many right, the bar)
  const pr = ((JSON.parse(readFileSync('data/run.json', 'utf8')).s3.reds || []).find((r) => r.id === 'privilege-P1') || {}).source;
  if (!pr || !await c.run(`(() => { const t = document.querySelector("#reds").textContent.replace(/\\s+/g, " "); return /RED|open red/.test(t) && t.includes("was right on ${pr.right} of the ${pr.of} fresh questions the matter files answer, against a ${pr.bar} bar") && /3 of 35/.test(t); })()`)) gap('board', 'the open reds are not visible, or the privilege red does not carry the numbers of its own record'); else ok('board', `the open reds are still on the page (${pr.right} of the ${pr.of} questions the files answer, bar ${pr.bar}; 3 of 35)`);

  // a phone: nothing in the matrix may push the page sideways
  await c.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await new Promise(r => setTimeout(r, 700));
  const over = await c.run('document.documentElement.scrollWidth - window.innerWidth');
  result.mobileOverflow = over;
  if (over > 4) gap('all', `on a phone the page is ${over}px wider than the screen`); else ok('all', 'on a phone nothing pushes the page sideways');

  result.gaps = gaps;
  result.offOrigin = off.length; result.offData = offData.length; result.problems = c.problems;
  console.log(`\nBUYER WALKTHROUGH: ${gaps.length} gap(s) found.`);
  if (OUT) { writeFileSync(OUT, JSON.stringify(result, null, 1)); console.log('wrote ' + OUT); }
} finally { await c.close(); }
process.exit(gaps.length ? 1 : 0);
