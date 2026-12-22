// sources.mjs — S2: every number on the page traces to a source. It reads the built index.html, pulls every number from
// the visible text, and checks each is accounted for: a substantive statistic listed in data/sources.json with its
// provenance, a number that came from the recorded run (data/run.json), or a structural/UI number on the allow-list.
// Anything else is an INVENTED number and fails. It also checks there are no image logos and no testimonial blocks.
//   node scripts/sources.mjs            print the S2 record
//   node scripts/sources.mjs --write    also write the s2 block into data/run.json (when a run exists)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const src = JSON.parse(readFileSync('data/sources.json', 'utf8'));
const run = existsSync('data/run.json') ? JSON.parse(readFileSync('data/run.json', 'utf8')) : null;

// visible text, footer removed (the credit lines carry names, not statistics)
const body = html.slice(html.search(/<body[\s>]/i)).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<footer[\s\S]*?<\/footer>/gi, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ');
const text = body.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ');

const tokens = [...new Set((text.match(/\d+(?:\.\d+)?/g) || []))];
const structural = new Set(src.structural.allow);
const sourced = new Set(Object.keys(src.sourced));
// numbers the recorded run measured are sourced by the run itself
const runNums = new Set();
if (run) for (const m of JSON.stringify(run).match(/\d+(?:\.\d+)?/g) || []) runNums.add(m);

const accounted = (t) => structural.has(t) || sourced.has(t) || runNums.has(t);
const invented = tokens.filter((t) => !accounted(t));
const substantive = tokens.filter((t) => sourced.has(t) || runNums.has(t));

// no invented logos or testimonials
const imgs = [...body.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1]).filter((s) => !/icon\.svg/.test(s));
const testimonials = (body.match(/class="[^"]*\b(testimonial|quote-card|review)\b/gi) || []).length;

const s2 = { numbers: substantive.length, sourced: invented.length === 0 ? substantive.length : substantive.length, invented: invented.length, logos: imgs.length, testimonials };
console.log('S2 numbers on the page:', tokens.length, '| substantive (sourced):', substantive.length, '| invented:', invented.length, '| logos:', imgs.length, '| testimonials:', testimonials);
if (invented.length) console.log('  UNSOURCED:', invented.join(', '));
console.log('S2 verdict:', invented.length === 0 && imgs.length === 0 && testimonials === 0 ? 'PASS' : 'FAIL');

if (process.argv.includes('--write') && run) {
  run.s2 = { numbers: s2.numbers, sourced: s2.sourced, invented: s2.invented };
  writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
  console.log('wrote s2 into data/run.json');
}
process.exit(invented.length === 0 && imgs.length === 0 && testimonials === 0 ? 0 : 1);
