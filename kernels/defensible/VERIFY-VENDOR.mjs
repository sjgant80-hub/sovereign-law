// VERIFY-VENDOR.mjs — proves every file of the Defensible kernel vendored here is BYTE-FOR-BYTE identical to the live
// product's committed source (sjgant80-hub/defensible-review, at the commit recorded in VENDOR-HASHES.json), and writes
// VENDOR-HASHES.json. The comparison is against the committed blob (git show HEAD:<path>), not a working tree, so a
// sibling session's uncommitted edits cannot move it. Run from the repo root: node kernels/defensible/VERIFY-VENDOR.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';

const SL = 'kernels/defensible';
const DR = 'C:/Users/sjgan/defensible-review';
// PINNED commit: the exact version of Defensible that was vendored, sealed and gated here, and whose sealed-run numbers
// this page cites. defensible-review keeps advancing; this pin does not move, so byte-identity is stable and checkable.
const PIN = '9363786180d3c87b5dc65571576d800737606cef';
const sha = (b) => createHash('sha256').update(b).digest('hex');
const walk = (d, out = []) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); } return out; };

const vfiles = walk(SL).filter((p) => !/VERIFY-VENDOR|VENDOR-HASHES/.test(p));
let ok = 0; const bad = []; const hashes = {}; let head = PIN;
for (const vp of vfiles) {
  const rel = relative(SL, vp).split('\\').join('/');          // e.g. src/review.mjs, vendor/light/sha256.mjs
  const vb = readFileSync(vp); hashes[rel] = sha(vb);
  let sb; try { sb = execFileSync('git', ['-C', DR, 'show', `${PIN}:${rel}`], { maxBuffer: 64 << 20 }); }
  catch { bad.push(rel + ' (not in the pinned product)'); continue; }
  if (sha(vb) === sha(sb)) ok++; else bad.push(rel + ' (DIFFERS from the pinned product)');
}
writeFileSync(join(SL, 'VENDOR-HASHES.json'), JSON.stringify({
  note: 'sha256 of each Defensible kernel file, vendored byte-for-byte from the committed live product',
  source: 'sjgant80-hub/defensible-review', commit: head, count: ok, files: hashes,
}, null, 1) + '\n');
console.log(`byte-identical to defensible-review@${head.slice(0, 12)}: ${ok} / ${vfiles.length}`);
if (bad.length) { console.log('NOT IDENTICAL:'); bad.forEach((b) => console.log('  - ' + b)); }
process.exit(bad.length ? 1 : 0);
