import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// CI has no other repository to compare against, so this holds each vendored file to its hash; kernels/store/VERIFY-VENDOR.mjs holds the
// hash to the committed assertion-store, on a machine that has it.
const sha = (p) => createHash('sha256').update(readFileSync(new URL(`../${p}`, import.meta.url))).digest('hex');
test('the shared record is the bytes its record pins', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/store/VENDOR.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/assertion-store');
  assert.equal(rec.commit, 'a95fefbd6dfce69233db14f6f8999733b2795ce3');
  assert.equal(Object.keys(rec.files).length, 16);
  for (const [f, h] of Object.entries(rec.files)) assert.equal(sha(`kernels/store/${f}`), h, `${f} is not the vendored file`);
});
test('the rules of the record are the bytes their pin names', () => {
  const rec = JSON.parse(readFileSync(new URL('../kernels/keep/VENDOR.json', import.meta.url), 'utf8'));
  assert.equal(rec.source, 'sjgant80-hub/defensible-review');
  assert.equal(rec.commit, 'f2949ad97284f1f0085b7f4083a187c2930e6e85');
  assert.equal(sha('kernels/keep/keep.mjs'), rec.sha256);
});
