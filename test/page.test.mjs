import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scriptsOf, seal } from '../kernels/store/page/lock.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { LIMIT } from '../kernels/store/record/record.mjs';
import { fileURLToPath } from 'node:url';
import { page, KERNELS, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { judge, inLane } from '../genome/cell.mjs';
import CLAIMS_KERNEL from '../src/claims.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), seed = JSON.parse(read('seed.json'));

test('index.html is exactly the build of page/ and the kernels, baked from the recorded run', async () => {
  assert.equal(html, await page(ROOT), 'run node scripts/make-page.mjs');
});

test('every kernel is inlined byte for byte', () => {
  for (const [ns, file] of KERNELS) assert.ok(html.includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is not inlined as built`);
});

test('the page meets the house standard: the ship gate', () => {
  const r = STANDARD.check(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | '));
});

test('the privilege red is counted on the questions the matter files answer, with the numbers of privilege\'s own record', () => {
  const reds = (html.match(/<section[^>]*\sid="reds"[\s\S]*?<\/section>/) || [''])[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(reds.includes('fresh questions the matter files answer'), 'the red does not say which questions it is counted on');
  assert.ok(!/\bof 98\b/.test(reds), 'the red is counted on all 98 questions, 40 of which the files do not answer');
  // once a run has read privilege's own record, the sentence must carry exactly its numbers
  const src = ((((JSON.parse(read('data/run.json')).s3 || {}).reds || []).find((r) => r.id === 'privilege-P1')) || {}).source;
  if (src) assert.ok(reds.includes(`was right on ${src.right} of the ${src.of} fresh questions the matter files answer, against a ${src.bar} bar`), 'the red does not carry the numbers the run read from privilege\'s record');
});

test('the page states as many claims as the kernel rules on', () => {
  const W = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], n = W[CLAIMS_KERNEL.CLAIMS.length], cap = n[0].toUpperCase() + n.slice(1);
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(text.includes(`${cap} claims, their pass marks fixed before the run.`), `the heading over the claims does not say ${n}`);
  assert.ok(text.includes(`rules on every one of the ${n} claims`), `the glass does not say ${n} claims`);
  for (const w of W) if (w !== n) assert.ok(!new RegExp(`\\b${w} claims\\b`, 'i').test(text), `the page says "${w} claims"; the kernel rules on ${n}`);
});

test('nothing on the page is dead: every button is wired, every link on the page has somewhere to go', () => {
  // every button is wired in the baked page script (app.js) or in the working console's own module (console.mjs)
  const template = read('page/template.html'), app = read('page/app.js'), consoleJs = read('page/console.mjs'), wired = `${app}\n${consoleJs}`, ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(wired.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  for (const m of visible.matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1])) assert.ok(existsSync(new URL(m[1], root)), `a link goes to ${m[1]}, which is not in the repository`);
});

test('the genome cell tells the seed\'s good run from its bad one', async () => {
  assert.equal(await judge(seed.judge.cases.good), 'verified'); assert.equal(await judge(seed.judge.cases.bad), 'unverified');
  assert.equal(await judge(null), 'refused'); assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
});

test('the page carries its lock: no outside address, no script but its own, and readers that start inside it', () => {
  const rule = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)[1], own = scriptsOf(html), code = read('page/console.mjs');
  assert.equal(html.split('Content-Security-Policy').length, 2); assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<script')); assert.equal(own.length, 2); for (const s of own) assert.ok(rule.includes(seal(s)));
  assert.match(rule, /connect-src 'self' blob:;/); assert.match(rule, /form-action 'none'/); assert.doesNotMatch(rule.match(/script-src [^;]*/)[0], /unsafe-inline|unsafe-eval' 'unsafe|https?:/); assert.doesNotMatch(html, /<[a-z]+\b[^>]*\son[a-z]+=/i);
  assert.match(code, /start: \(\) => bound\(/); assert.doesNotMatch(code, /new Worker\(/);
});

test('every number on the page has its source, checked on every push, and the record’s two are what the code says', () => {
  const run = (f) => execFileSync(process.execPath, [f], { cwd: ROOT, encoding: 'utf8' });
  assert.match(run('scripts/sources.mjs'), /invented 0\)[\s\S]*verdict: PASS/); assert.match(run('scripts/matrix-check.mjs'), /0 unbacked[\s\S]*verdict: PASS/);
  const files = [...read('kernels/store/coordinator/readers.js').matchAll(/"url":"([^"]+)","bytes":(\d+)/g)].filter(([, url]) => !url.endsWith('reader_int8.onnx')), bytes = files.reduce((n, [, , b]) => n + Number(b), 0);
  assert.equal(files.length, 8); assert.ok(html.includes(`The readers are downloaded once from this site, ${Math.round(bytes / 1e6)} MB, and run on this computer`)); assert.ok(html.includes(`It holds ${LIMIT.entries.toLocaleString('en-GB')} lines`));
});
