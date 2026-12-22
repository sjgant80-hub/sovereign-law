// record-run.mjs — write data/run.json from what was MEASURED, never from what was typed:
//   S1  from data/walk.json (the headless-Chrome walk of the live page: scripts/walk.mjs)
//   S3  from the live page itself: the two open reds are in its text
//   S4  from the live page itself: the fields of the contact form
//   S5  from the page law, run here on the live URL (the estate's page-law kernel: credits, hedging, pricing, framing, house standard)
//   kernel, sample   from the vendored-kernel hash record and the walk
// S2 and S6 are then written by scripts/sources.mjs --write and scripts/matrix-check.mjs --write.
//   node scripts/record-run.mjs --live https://sjgant80-hub.github.io/sovereign-law/
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const LIVE = arg('--live', 'https://sjgant80-hub.github.io/sovereign-law/');
const DIDY = arg('--claudedidy', 'C:/Users/sjgan/.claude/claudedidy');
const J = (p) => JSON.parse(readFileSync(p, 'utf8'));
const walk = J('data/walk.json'), vendor = J('kernels/defensible/VENDOR-HASHES.json');
const stepOk = (name) => (walk.steps || []).some((s) => s.name === name && s.ok === true);

// the live page, fetched and held to the page law by the estate's own kernel
const { pageLaw, tally } = await import(pathToFileURL(`${DIDY}/page-law.mjs`).href);
const { loadPage } = await import(pathToFileURL(`${DIDY}/page-io.mjs`).href);
const pg = await loadPage(LIVE);
if (!pg.ok) { console.log(`the live page could not be fetched: ${pg.error}`); process.exit(1); }
const L = pageLaw(pg.html, { assets: pg.assets, design: true }), t = tally(L);
const s5 = { pageLaw: L.pass ? 'pass' : 'fail', credits: (L.credits.konomi === 'verbatim' ? 1 : 0) + (L.credits.gary === 'verbatim' ? 1 : 0), hedging: t['no-hedging'], pricing: t['no-pricing'], demo: t['no-demo'], design: t.design, creditFaults: t.credits, measuredOn: pg.url };

// S3: the open reds, read off the live page
const text = pg.html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const reds = [
  { id: 'privilege-P1', on: /answered 48 of 98 fresh questions correctly against a 50 bar/.test(text), text: 'the privilege reader answered 48 of 98 fresh questions correctly against a 50 bar' },
  { id: 'defensible-key', on: /25 of 35 reached a person but only 3 of 35 were named/.test(text), text: '25 of 35 planted key documents reached a person, only 3 of 35 were called key' },
].filter((r) => r.on).map(({ id, text: tx }) => ({ id, text: tx }));

// S4: the contact form's fields, read off the live page
const form = (pg.html.match(/<form\b[^>]*id="sl-contact"[\s\S]*?<\/form>/i) || [''])[0];
const fields = [...form.matchAll(/<(input|textarea|select)\b[^>]*>/gi)].map((m) => ({ tag: m[1].toLowerCase(), name: (m[0].match(/\sname="([^"]+)"/) || [, ''])[1], type: (m[0].match(/\stype="([^"]+)"/) || [, ''])[1] }));
const contactFields = fields.map((f) => f.name).filter(Boolean);
const clientDataFields = fields.filter((f) => !['name', 'firm', 'email'].includes(f.name) || f.type === 'file' || f.tag === 'textarea').length;

const prior = (() => { try { return J('data/run.json'); } catch { return {}; } })();
const run = {
  format: 'sovereign-law-run/1',
  at: new Date().toISOString().slice(0, 10),
  live: LIVE,
  s1: {
    toolLoaded: stepOk('the page loads with no script error'),
    sampleReviewed: stepOk('load the sample disclosure bundle') && walk.findings > 0,
    citeOrRefuseSeen: stepOk('a finding quotes the exact page and line (cite-or-refuse: the cite)') && stepOk('a not-relevant document is refused, not invented'),
    offOriginDataCalls: walk.offOrigin.length + walk.bodyCalls.length,
    measuredIn: 'headless Chrome, scripts/walk.mjs (record in data/walk.json)',
    walkSteps: `${walk.passed}/${walk.total}`,
  },
  s2: prior.s2 || { numbers: 0, sourced: 0, invented: 0 },
  s3: { shownOnPage: reds.length >= 2, reds },
  s4: { contactFields, clientDataFields },
  s5,
  s6: prior.s6 || { rows: 0, shown: 0, proven: 0, unbacked: 0, withheld: 0, regimes: 0 },
  kernel: { files: Object.keys(vendor.files).length, byteIdentical: vendor.count, source: `defensible-review@${String(vendor.commit).slice(0, 7)}` },
  sample: { docs: walk.findings, reviewed: walk.findings, citations: walk.receiptCheck.citations, invented: walk.receiptCheck.clean ? 0 : null, reviewMs: walk.reviewMs, by: walk.byCall },
};
writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
console.log(`S1 walk ${run.s1.walkSteps}, off-origin + body calls ${run.s1.offOriginDataCalls} · S3 reds on the page ${reds.length} · S4 fields ${contactFields.join('/')} (+${clientDataFields} others) · S5 page law ${s5.pageLaw} (credits ${s5.credits}, hedging ${s5.hedging}, pricing ${s5.pricing}, framing ${s5.demo}, design ${s5.design})`);
console.log('wrote data/run.json — now: node scripts/matrix-check.mjs --write && node scripts/sources.mjs --write');
