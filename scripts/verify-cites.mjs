// verify-cites.mjs — every legal statement on the page, checked against its PRIMARY source. For each row and each exposure
// item of every obligation set (data/regimes/), it reads the source the citation names (scripts/primary.mjs: PDFs through
// the estate's own reader, EUR-Lex through headless Chrome) and looks for the exact quoted words in its text. The result is
// data/cites.json. The engine (src/matrix.mjs) shows a row only when this record says its quotes were found: a statement
// that cannot be verified does not go on the page.
//   node scripts/verify-cites.mjs            read every source, write data/cites.json, exit 1 if any quote is not found
//   node scripts/verify-cites.mjs --only <id>   re-check one row, keep the rest of the record
//   node scripts/verify-cites.mjs --set <id>    re-check one obligation set, keep the rest of the record
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { readPrimary, holds } from './primary.mjs';
import { quotesOf } from '../src/matrix.mjs';

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const onlySet = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const index = JSON.parse(readFileSync('data/regimes/index.json', 'utf8'));
const prior = existsSync('data/cites.json') ? JSON.parse(readFileSync('data/cites.json', 'utf8')) : { items: {} };
const cache = new Map(), items = only || onlySet ? { ...prior.items } : {};

async function source(read, via) {
  if (cache.has(read)) return cache.get(read);
  let src = { ok: false, why: 'not read' };
  for (let i = 0; i < 4 && !src.ok; i++) { if (i) await sleep(30000); src = await readPrimary(read, { via }); }   // an archive that says "slow down" is asked again, slowly
  cache.set(read, src);
  console.log(`${src.ok ? 'read    ' : 'NOT READ'} ${read.slice(0, 110)}${src.ok ? `  (${src.kind}, ${src.bytes} bytes)` : `  — ${src.why}`}`);
  return src;
}

let bad = 0, n = 0;
for (const id of index.sets) {
  if (onlySet && id !== onlySet) continue;
  const set = JSON.parse(readFileSync(`data/regimes/${id}.json`, 'utf8'));
  for (const x of [...set.rows, ...(set.exposure || [])]) {
    if (only && x.id !== only) continue;
    const read = x.cite.read || x.cite.url, via = x.cite.via || 'fetch', quotes = quotesOf(x.cite);
    const src = await source(read, via);
    const missing = src.ok ? quotes.filter((q) => !holds(src.text, q)) : quotes;
    const found = src.ok && quotes.length > 0 && missing.length === 0;
    items[x.id] = { url: x.cite.url, read, via, quotes, found, ...(found ? {} : { missing, why: src.ok ? 'a quote is not in the text of the source' : src.why }),
      source: src.ok ? { kind: src.kind, bytes: src.bytes, sha256: src.sha256, ...(src.pages ? { pages: src.pages } : {}) } : null };
    n++; if (!found) { bad++; console.log(`  ✗ ${x.id}: ${missing.map((q) => `"${q.slice(0, 70)}…"`).join(' | ')}`); }
  }
}
writeFileSync('data/cites.json', JSON.stringify({ format: 'cites/1', at: new Date().toISOString().slice(0, 10),
  note: 'Each citation on the page, checked against its primary source: found is true only when every quoted phrase is in the text of the source as read on that date. sha256 is of the bytes read (a page that changes on every request has a different one each time).', items }, null, 1) + '\n');
console.log(`\n${n - bad} of ${n} citations found word for word in their primary sources${bad ? ` — ${bad} NOT found` : ''} · wrote data/cites.json`);
process.exit(bad ? 1 : 0);
