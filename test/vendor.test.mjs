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
  assert.equal(rec.commit, '2438284ce3e614d9b8819c38c59ff3fc7ce3ac63');
  assert.equal(Object.keys(rec.files).length, 7);
  for (const [f, h] of Object.entries(rec.files)) assert.equal(sha(`kernels/store/${f}`), h, `${f} is not the vendored file`);
});
