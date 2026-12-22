import { test } from 'node:test';
import assert from 'node:assert/strict';
import K from '../src/claims.mjs';

// a fully-passing run: every one of S1–S5 meets its bar
const PASS = () => ({
  format: 'sovereign-law-run/1',
  s1: { toolLoaded: true, sampleReviewed: true, citeOrRefuseSeen: true, offOriginDataCalls: 0 },
  s2: { numbers: 12, sourced: 12, invented: 0 },
  s3: { shownOnPage: true, reds: [{ id: 'privilege-P1' }, { id: 'defensible-key' }] },
  s4: { contactFields: ['name', 'firm', 'email'], clientDataFields: 0 },
  s5: { pageLaw: 'pass', credits: 2, hedging: 0, pricing: 0, demo: 0 },
  s6: { rows: 16, shown: 16, proven: 16, unbacked: 0, withheld: 0 },
  kernel: { files: 26, byteIdentical: 26 },
  sample: { docs: 54, citations: 70, invented: 0 },
});
const with_ = (sec, patch) => { const r = PASS(); r[sec] = { ...r[sec], ...patch }; return r; };
const V = (run) => Object.fromEntries(K.verdicts(run).map((v) => [v.id, v]));
const idPass = (run) => Object.fromEntries(K.verdicts(run).map((v) => [v.id, v.pass]));

test('with no run every claim is pending and there are no receipts', () => {
  for (const bad of [null, undefined, 7, 'x', {}, [], { s1: {}, s5: {} }, { format: 'x', s1: {}, s5: {} }, { format: 'sovereign-law-run/1', s5: {} }, { format: 'sovereign-law-run/1', s1: {} }, { format: 'sovereign-law-run/1', s1: [], s5: {} }, { format: 'sovereign-law-run/1', s1: 7, s5: {} }]) {
    const v = K.verdicts(bad);
    assert.deepEqual(v.map((x) => x.pass), [null, null, null, null, null, null], JSON.stringify(bad));
    for (const x of v) assert.equal(x.result, 'the run has not been made');
    assert.deepEqual(K.receipts(bad), [], JSON.stringify(bad));
  }
  assert.deepEqual(K.verdicts(null).map((v) => [v.id, v.name, v.bar]), K.CLAIMS.map((c) => [c.id, c.name, c.bar]));
  assert.deepEqual(K.verdicts(null).map((v) => v.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
});

test('a fully-passing run passes all six', () => {
  assert.deepEqual(idPass(PASS()), { S1: true, S2: true, S3: true, S4: true, S5: true, S6: true });
});

test('S1 the working tool is real and sovereign', () => {
  assert.equal(idPass(with_('s1', { offOriginDataCalls: 1 })).S1, false, 'any off-origin data call fails');
  assert.equal(idPass(with_('s1', { offOriginDataCalls: 2 })).S1, false);
  assert.equal(idPass(with_('s1', { toolLoaded: false })).S1, false);
  assert.equal(idPass(with_('s1', { sampleReviewed: false })).S1, false);
  assert.equal(idPass(with_('s1', { citeOrRefuseSeen: false })).S1, false);
  assert.equal(idPass(with_('s1', { toolLoaded: 'yes' })).S1, false, 'only true counts');
  assert.equal(V(PASS()).S1.result, 'console loaded yes, bundle reviewed yes, cite-or-refuse seen yes, off-origin calls carrying the file 0');
  assert.equal(V(with_('s1', { offOriginDataCalls: 3 })).S1.result, 'console loaded yes, bundle reviewed yes, cite-or-refuse seen yes, off-origin calls carrying the file 3');
  assert.equal(V(with_('s1', { offOriginDataCalls: 'x' })).S1.result.endsWith('carrying the file ?'), true, 'a non-number reads ?');
  assert.equal(V(with_('s1', { toolLoaded: false })).S1.result.startsWith('console loaded no,'), true);
});

test('S2 every number is sourced', () => {
  assert.equal(idPass(with_('s2', { invented: 1 })).S2, false, 'an invented number fails');
  assert.equal(idPass(with_('s2', { sourced: 11 })).S2, false, 'an unsourced number fails');
  assert.equal(idPass(with_('s2', { numbers: 0, sourced: 0 })).S2, false, 'zero numbers is not a pass');
  assert.equal(idPass(with_('s2', { numbers: 2.5, sourced: 2.5 })).S2, false, 'a non-integer count is not a pass');
  assert.equal(V(PASS()).S2.result, '12 of 12 numbers carry a source, 0 invented');
  assert.equal(V(with_('s2', { invented: 5 })).S2.result, '12 of 12 numbers carry a source, 5 invented');
  assert.equal(V(with_('s2', { numbers: 'x' })).S2.result, '12 of ? numbers carry a source, 0 invented');
});

test('S3 the open reds are shown', () => {
  assert.equal(idPass(with_('s3', { reds: [{ id: 'one' }] })).S3, false, 'fewer than two reds fails');
  assert.equal(idPass(with_('s3', { shownOnPage: false })).S3, false, 'reds not on the page fails');
  assert.equal(idPass(with_('s3', { reds: [] })).S3, false);
  assert.equal(V(PASS()).S3.result, '2 open reds on the page: privilege-P1, defensible-key');
  assert.equal(V(with_('s3', { reds: [{ id: 'only-one' }] })).S3.result, '1 open red on the page: only-one', 'singular');
  assert.equal(V(with_('s3', { reds: [] })).S3.result, '0 open reds on the page: none recorded');
});

test('S4 no client data is captured', () => {
  assert.equal(idPass(with_('s4', { contactFields: ['name', 'firm', 'email', 'matter'] })).S4, false, 'a matter field fails');
  assert.equal(idPass(with_('s4', { clientDataFields: 1 })).S4, false);
  assert.equal(idPass(with_('s4', { contactFields: [] })).S4, false, 'no fields is not a pass');
  assert.equal(idPass(with_('s4', { contactFields: ['NAME', 'Firm', 'Email'] })).S4, true, 'case does not matter');
  assert.equal(V(PASS()).S4.result, 'contact fields: name, firm, email; fields taking client data: 0');
  assert.equal(V(with_('s4', { clientDataFields: 3 })).S4.result, 'contact fields: name, firm, email; fields taking client data: 3');
  assert.equal(V(with_('s4', { clientDataFields: 'x' })).S4.result.endsWith('client data: ?'), true);
  assert.equal(V(with_('s4', { contactFields: [] })).S4.result.startsWith('contact fields: none;'), true);
});

test('S5 the page passes the page law', () => {
  assert.equal(idPass(with_('s5', { pageLaw: 'fail' })).S5, false);
  assert.equal(idPass(with_('s5', { credits: 1 })).S5, false, 'one credit is not both');
  assert.equal(idPass(with_('s5', { hedging: 1 })).S5, false);
  assert.equal(idPass(with_('s5', { pricing: 1 })).S5, false);
  assert.equal(idPass(with_('s5', { demo: 1 })).S5, false);
  assert.equal(V(PASS()).S5.result, 'page law pass; credits both verbatim, hedging 0, pricing 0, framing 0');
  assert.equal(V(with_('s5', { credits: 1 })).S5.result, 'page law pass; credits 1, hedging 0, pricing 0, framing 0');
  assert.equal(V(with_('s5', { pageLaw: 'x' })).S5.result.startsWith('page law x;'), true);
});

test('S6 every compliance row is proven on the record', () => {
  assert.equal(idPass(with_('s6', { proven: 15 })).S6, false, 'one unproven row fails');
  assert.equal(idPass(with_('s6', { withheld: 1 })).S6, false, 'a withheld row fails');
  assert.equal(idPass(with_('s6', { shown: 0, proven: 0 })).S6, false, 'an empty matrix is not a pass');
  assert.equal(idPass(with_('s6', { shown: 2.5, proven: 2.5 })).S6, false, 'a count is a whole number');
  assert.equal(idPass(with_('s6', { shown: 17, proven: 16 })).S6, false);
  const noS6 = PASS(); delete noS6.s6;
  assert.equal(idPass(noS6).S6, false, 'a run that never measured the matrix does not pass it');
  assert.equal(V(PASS()).S6.result, '16 of 16 obligations proven on the record, each quoting a verified primary source; 0 withheld');
  assert.equal(V(with_('s6', { proven: 15, withheld: 2 })).S6.result, '15 of 16 obligations proven on the record, each quoting a verified primary source; 2 withheld');
  assert.equal(V(noS6).S6.result, '? of ? obligations proven on the record, each quoting a verified primary source; ? withheld');
});

test('receipts are the page\'s headline numbers, each from the run', () => {
  assert.deepEqual(K.receipts(PASS()), [
    { was: 'off-origin', now: '0', label: 'calls carrying your file, measured in headless Chrome' },
    { was: 'quoted or refused', now: '70', label: 'citations in the sample review, each read back from the page and line, 0 invented' },
    { was: 'byte-for-byte', now: '26/26', label: 'Defensible kernel files identical to the live product' },
    { was: 'sourced', now: '12/12', label: 'numbers on the page that trace to a gated result or cited fact' },
    { was: 'obligations', now: '16/16', label: 'compliance rows proven on the record, each quoting a verified primary source' },
  ]);
  assert.equal(K.receipts(with_('s6', { proven: undefined })).some((r) => r.was === 'obligations'), false, 'the matrix row needs both proven and shown');
  assert.equal(K.receipts(with_('s6', { shown: undefined })).some((r) => r.was === 'obligations'), false);
  assert.equal(K.receipts(with_('sample', { invented: 2 }))[1].label.endsWith(', 2 invented'), true);
  // every receipt row is guarded: a missing half of a pair drops that row (no "26/undefined")
  assert.equal(K.receipts(with_('kernel', { files: undefined })).some((r) => r.was === 'byte-for-byte'), false, 'kernel needs both files and byteIdentical');
  assert.equal(K.receipts(with_('kernel', { byteIdentical: undefined })).some((r) => r.was === 'byte-for-byte'), false);
  assert.equal(K.receipts(with_('s2', { sourced: undefined })).some((r) => r.was === 'sourced'), false, 's2 row needs both sourced and numbers');
  assert.equal(K.receipts(with_('s2', { numbers: undefined })).some((r) => r.was === 'sourced'), false);
  assert.equal(K.receipts(with_('sample', { citations: undefined })).some((r) => r.was === 'quoted or refused'), false);
  assert.equal(K.receipts(with_('s1', { offOriginDataCalls: 'x' })).some((r) => r.was === 'off-origin'), false, 'a non-number off-origin drops the row');
  assert.equal(K.receipts(with_('s1', { offOriginDataCalls: 0 }))[0].now, '0', 'zero off-origin still shows');
  assert.doesNotThrow(() => K.receipts({ format: 'sovereign-law-run/1', s1: {}, s5: {} }));
});

test('nothing throws on hostile runs', () => {
  for (const bad of [{ format: 'sovereign-law-run/1', s1: { offOriginDataCalls: 'x' }, s5: null, s2: 7, s3: 'y', s4: [] }, { format: 'sovereign-law-run/1', s1: 7, s5: 'z' }]) assert.doesNotThrow(() => { K.verdicts(bad); K.receipts(bad); });
});
