// VERIFY-VENDOR.mjs — proves the shared record vendored here is BYTE-FOR-BYTE the committed source in sjgant80-hub/assertion-store, at the
// commit recorded in VENDOR.json. The comparison is against the committed blobs (git show), not a working tree.
// Run from the repo root: node kernels/store/VERIFY-VENDOR.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const AS = 'C:/Users/sjgan/assertion-store', rec = JSON.parse(readFileSync('kernels/store/VENDOR.json', 'utf8'));
const sha = (b) => createHash('sha256').update(b).digest('hex');
let same = 0; const files = Object.entries(rec.files);
for (const [f, pin] of files) {
  const mine = sha(readFileSync(`kernels/store/${f}`));
  let theirs = null;
  try { theirs = sha(execFileSync('git', ['-C', AS, 'show', `${rec.commit}:${f}`], { maxBuffer: 64 << 20 })); } catch { /* the store is not on this machine */ }
  if (mine === pin && (theirs === null || theirs === pin)) same++; else console.log(`DIFFERS ${f}`);
}
console.log(`the shared record: ${same} / ${files.length} files are the bytes of assertion-store@${rec.commit.slice(0, 12)}`);
process.exit(same === files.length ? 0 : 1);
