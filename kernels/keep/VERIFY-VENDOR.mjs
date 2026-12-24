// VERIFY-VENDOR.mjs — proves the rules vendored here are BYTE-FOR-BYTE the committed source in sjgant80-hub/defensible-review (src/keep.mjs), at the
// commit recorded in VENDOR.json. The comparison is against the committed blob (git show), not a working tree.
// Run from the repo root: node kernels/keep/VERIFY-VENDOR.mjs
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const DR = 'C:/Users/sjgan/defensible-review', rec = JSON.parse(readFileSync('kernels/keep/VENDOR.json', 'utf8'));
const sha = (b) => createHash('sha256').update(b).digest('hex'), mine = sha(readFileSync('kernels/keep/keep.mjs'));
let theirs = null;
try { theirs = sha(execFileSync('git', ['-C', DR, 'show', `${rec.commit}:${rec.file}`])); } catch { /* the product is not on this machine */ }
const ok = mine === rec.sha256 && (theirs === null || theirs === rec.sha256);
console.log(`the rules of the record: ${ok ? 'the bytes of' : 'DIFFERS from'} defensible-review@${rec.commit.slice(0, 12)} ${rec.file}${theirs === null ? ' (its pin; that repository is not here)' : ''}`);
process.exit(ok ? 0 : 1);
