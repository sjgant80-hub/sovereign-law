// sources.mjs — S2: every number on the page traces to a source. It reads the built index.html and accounts for every
// number in the visible text, in two parts:
//   1 what the ENGINE rendered — the compliance matrix, the exposure list, the matrix summary and the proof chips. Each of
//     those numbers is sourced by construction: it sits in a row whose citation was verified against its primary source
//     (data/cites.json), or it was read from a recorded artifact (the live walk, the gate record, the kernel hashes). The
//     script recomputes that output with the same gated engine and requires the page to contain it exactly.
//   2 what was AUTHORED — every other number. Each must be a statistic listed in data/sources.json with its provenance, a
//     number the recorded run measured (data/run.json), or a structural number on the allow-list. Anything else is an
//     INVENTED number and fails.
// It also checks there are no image logos and no testimonial blocks.
//   node scripts/sources.mjs            print the S2 record
//   node scripts/sources.mjs --write    also write the s2 block into data/run.json (when a run exists)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import M from '../src/matrix.mjs';
import { measure } from './matrix-check.mjs';

const html = readFileSync('index.html', 'utf8');
const src = JSON.parse(readFileSync('data/sources.json', 'utf8'));
const run = existsSync('data/run.json') ? JSON.parse(readFileSync('data/run.json', 'utf8')) : null;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const textOf = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
const nums = (t) => [...new Set(t.match(/\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?/g) || [])];   // 5,000 is one number

// visible body, footer removed (the credit lines carry names, not statistics)
let body = html.slice(html.search(/<body[\s>]/i)).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<footer[\s\S]*?<\/footer>/gi, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ');

// 1 the engine's output, recomputed: the page must contain exactly this
const { sets, artifacts, cites, R } = measure();
const chips = JSON.parse(readFileSync('data/chips.json', 'utf8')).chips;
const engine = [M.render(R), M.renderExposure(sets, cites), esc(M.summaryLine(R.summary))];
const missing = engine.filter((e) => e && !body.includes(e));
if (missing.length) { console.log('the page does not contain the engine\'s output for the records on file: run node scripts/make-page.mjs'); process.exit(1); }
for (const e of engine) body = body.split(e).join(' ');
const chipText = Object.values(M.fillAll(chips, { ...artifacts, law: R.summary })).filter((t) => t !== null);
body = body.replace(/<([a-z0-9]+)\b[^>]*\sdata-bind="chip\.[^"]+"[^>]*>[^<]*<\/\1>/g, ' ');
const engineNums = nums(textOf(engine.join(' ')) + ' ' + chipText.join(' '));

// 2 the authored text
const tokens = nums(textOf(body));
const structural = new Set(src.structural.allow), sourced = new Set(Object.keys(src.sourced));
const runNums = new Set(run ? JSON.stringify(run).match(/\d+(?:\.\d+)?/g) || [] : []);
const ran = (t) => runNums.has(t.replaceAll(',', ''));
const invented = tokens.filter((t) => !(structural.has(t) || sourced.has(t) || ran(t)));
const substantive = tokens.filter((t) => sourced.has(t) || ran(t));

// no invented logos or testimonials
const imgs = [...body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1]).filter((s) => !/icon\.svg/.test(s));
const testimonials = (body.match(/class="[^"]*\b(testimonial|quote-card|review)\b/gi) || []).length;

const total = new Set([...substantive, ...engineNums]).size;
console.log(`S2 numbers: authored ${tokens.length} (sourced ${substantive.length}, structural ${tokens.length - substantive.length - invented.length}, invented ${invented.length}) · rendered by the engine from verified citations and records: ${engineNums.length} · logos ${imgs.length} · testimonials ${testimonials}`);
if (invented.length) console.log('  UNSOURCED:', invented.join(', '));
const ok = invented.length === 0 && imgs.length === 0 && testimonials === 0;
console.log('S2 verdict:', ok ? 'PASS' : 'FAIL');

if (process.argv.includes('--write') && run) {
  run.s2 = { numbers: total + invented.length, sourced: total, invented: invented.length };
  writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
  console.log('wrote s2 into data/run.json');
}
process.exit(ok ? 0 : 1);
