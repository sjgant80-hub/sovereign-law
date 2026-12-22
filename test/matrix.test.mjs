import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import M from '../src/matrix.mjs';

// a small obligation set: two regimes that show rows, one that never does
const SET = () => ({
  format: 'compliance-regime/1', id: 'fixture', title: 'Fixture',
  regimes: [{ id: 'a', name: 'Regime A' }, { id: 'b', name: 'Regime B & Co' }, { id: 'empty', name: 'Never shown' }],
  rows: [
    { id: 'r1', regime: 'a', obligation: 'Keep it <safe>', feature: 'It stays here', scope: 'the review',
      cite: { label: 'Art 1', url: 'https://example.org/a', quote: 'shall be safe', mirror: 'https://example.org/mirror' },
      proof: { text: '{walk.off} calls', href: 'data/walk.json', checks: [{ artifact: 'walk', path: 'off', expect: 0 }] } },
    { id: 'r2', regime: 'b', obligation: 'Log it', feature: 'A receipt',
      cite: { label: 'Art 2', url: 'https://example.org/b', quote: ['logs', 'lifetime'] },
      proof: { text: '{walk.entries} entries', checks: [{ artifact: 'walk', path: 'entries', min: 1 }, { artifact: 'walk', step: 'rerun' }] } },
    { id: 'r3', regime: 'a', obligation: 'Scope line', feature: 'Quoted',
      cite: { label: 'Annex', url: 'https://example.org/c', quote: 'by a judicial authority' },
      proof: { text: 'the words of the source', checks: [{ cite: true }] } },
  ],
  exposure: [{ id: 'x1', claim: 'It cost "a lot"', cite: { label: 'Case', url: 'https://example.org/x', quote: 'A penalty' } }],
});
const ART = () => ({ walk: { off: 0, entries: 55, steps: [{ name: 'rerun', ok: true }] } });
const CITES = (set) => ({ items: Object.fromEntries([...set.rows, ...(set.exposure || [])].map((x) => [x.id, { found: true, quotes: [x.cite.quote].flat() }])) });

const HEAD = '<thead><tr><th>Obligation</th><th>How the console answers it</th><th>Proof you can check</th></tr></thead>';
const group = (name, count, rows) => `<details class="mx-group"><summary><b>${name}</b><span class="mx-count">${count} proven on the record</span></summary><table class="mx">${HEAD}<tbody>${rows}</tbody></table></details>`;
const R1 = '<tr><td data-h="Obligation"><p>Keep it &lt;safe&gt;</p><q>shall be safe</q> <a class="mx-cite" href="https://example.org/a" target="_blank" rel="noopener">Art 1 ↗</a> <a class="mx-cite" href="https://example.org/mirror" target="_blank" rel="noopener">archived copy ↗</a></td><td data-h="How the console answers it"><p>It stays here</p><span class="mx-scope">Scope: the review</span></td><td data-h="Proof you can check"><span class="mx-ok">0 calls</span> <a class="mx-src" href="data/walk.json">the record ↗</a></td></tr>';
const R2 = '<tr><td data-h="Obligation"><p>Log it</p><q>logs</q> <q>lifetime</q> <a class="mx-cite" href="https://example.org/b" target="_blank" rel="noopener">Art 2 ↗</a></td><td data-h="How the console answers it"><p>A receipt</p></td><td data-h="Proof you can check"><span class="mx-ok">55 entries</span></td></tr>';
const R3 = '<tr><td data-h="Obligation"><p>Scope line</p><q>by a judicial authority</q> <a class="mx-cite" href="https://example.org/c" target="_blank" rel="noopener">Annex ↗</a></td><td data-h="How the console answers it"><p>Quoted</p></td><td data-h="Proof you can check"><span class="mx-ok">the words of the source</span></td></tr>';
const WAIT = '<span class="mx-wait">not proven on the record: sealing now</span>';
const run = (set = SET(), art = ART(), cites = CITES(set)) => M.resolve([set], art, cites);

test('at: the value at a path, undefined when the path runs out', () => {
  assert.equal(M.at({ a: { b: [1, 2, 3] } }, 'a.b.length'), 3);
  assert.equal(M.at({ a: { b: 0 } }, 'a.b'), 0);
  assert.equal(M.at({ a: null }, 'a.b.c'), undefined);
  assert.equal(M.at(undefined, 'a'), undefined);
  assert.equal(M.at({ a: 1 }, 7), undefined, 'a path that is not text reads nothing');
  assert.equal(M.at({ '': 9 }, ''), 9);
});

test('fill: a template takes only what the record holds', () => {
  assert.equal(M.fill('{walk.off} calls, {walk.who}', { walk: { off: 0, who: 'x' } }), '0 calls, x');
  assert.equal(M.fill('{walk.missing} calls', { walk: {} }), null, 'a missing value is not filled with a guess');
  assert.equal(M.fill('{walk.obj}', { walk: { obj: { a: 1 } } }), null, 'an object is not a value');
  assert.equal(M.fill('{walk.flag}', { walk: { flag: true } }), null, 'only numbers and text are written');
  assert.equal(M.fill('{nowhere.x}', {}), null);
  assert.equal(M.fill('plain words', null), 'plain words');
  assert.equal(M.fill(42, {}), '', 'a template that is not text is empty');
  assert.deepEqual(M.fillAll({ a: '{w.n} of {w.n}', b: '{w.gone}' }, { w: { n: 7 } }), { a: '7 of 7', b: null });
  assert.deepEqual(M.fillAll(null, {}), {});
});

test('check: a value check holds only when the record holds exactly that', () => {
  const a = { walk: { off: 0, n: 5, s: '5', flag: true, steps: [{ name: 'rerun', ok: true }, { name: 'broken', ok: false }] } };
  assert.equal(M.check({ artifact: 'walk', path: 'off', expect: 0 }, a, false), true);
  assert.equal(M.check({ artifact: 'walk', path: 'off', expect: 1 }, a, true), false, 'a different value is not met, whatever else is true');
  assert.equal(M.check({ artifact: 'walk', path: 'flag', expect: true }, a, false), true);
  assert.equal(M.check({ artifact: 'walk', path: 'gone', expect: undefined }, a, false), true, 'expect may name absence');
  assert.equal(M.check({ artifact: 'walk', path: 'gone' }, a, true), false, 'a check that expects nothing proves nothing');
  assert.equal(M.check({ artifact: 'nowhere', path: 'off', expect: 0 }, a, true), false);
  // min: a number at or above the bar
  assert.equal(M.check({ artifact: 'walk', path: 'n', min: 5 }, a, false), true, 'at the bar is met');
  assert.equal(M.check({ artifact: 'walk', path: 'n', min: 1 }, a, false), true);
  assert.equal(M.check({ artifact: 'walk', path: 'n', min: 6 }, a, true), false);
  assert.equal(M.check({ artifact: 'walk', path: 's', min: 1 }, a, true), false, 'text is not a number, even when it looks like one');
  assert.equal(M.check({ artifact: 'walk', path: 'gone', min: 0 }, a, true), false);
  // step: a named step of the walk that passed
  assert.equal(M.check({ artifact: 'walk', step: 'rerun' }, a, false), true);
  assert.equal(M.check({ artifact: 'walk', step: 'broken' }, a, true), false, 'a step that failed is not met');
  assert.equal(M.check({ artifact: 'walk', step: 'never ran' }, a, true), false, 'another step passing does not count');
  assert.equal(M.check({ artifact: 'nowhere', step: 'rerun' }, a, true), false);
  // cite: stands on the verified citation alone
  assert.equal(M.check({ cite: true }, a, true), true);
  assert.equal(M.check({ cite: true }, a, false), false);
  assert.equal(M.check({ cite: 'yes', artifact: 'walk', path: 'off', expect: 0 }, a, false), true, 'only cite:true is a cite check');
  for (const bad of [null, undefined, 7, 'x', [], {}]) assert.equal(M.check(bad, a, true), false, JSON.stringify(bad));
});

test('problems: what a row lacks; verified: the citation is on record for these exact words', () => {
  const good = SET().rows[0], ids = ['a', 'b'];
  assert.deepEqual(M.problems(good, ids), []);
  assert.deepEqual(M.problems({ ...good, id: '' }, ids), ['no id']);
  assert.deepEqual(M.problems({ ...good, obligation: undefined }, ids), ['no obligation']);
  assert.deepEqual(M.problems({ ...good, feature: 7 }, ids), ['no feature']);
  assert.deepEqual(M.problems({ ...good, regime: 'zz' }, ids), ['no such regime in this set']);
  assert.deepEqual(M.problems(good, null), ['no such regime in this set']);
  assert.deepEqual(M.problems({ ...good, cite: { ...good.cite, label: '' } }, ids), ['no cite label']);
  assert.deepEqual(M.problems({ ...good, cite: { ...good.cite, url: 'http://example.org/a' } }, ids), ['the cite url is not https']);
  assert.deepEqual(M.problems({ ...good, cite: { ...good.cite, url: 'https://exa mple.org' } }, ids), ['the cite url is not https']);
  assert.deepEqual(M.problems({ ...good, cite: { ...good.cite, quote: '' } }, ids), ['no quote from the primary source']);
  assert.deepEqual(M.problems({ ...good, cite: { ...good.cite, quote: ['', 5] } }, ids), ['no quote from the primary source']);
  assert.deepEqual(M.problems({ ...good, proof: { ...good.proof, text: '' } }, ids), ['no proof text']);
  assert.deepEqual(M.problems({ ...good, proof: { ...good.proof, checks: [] } }, ids), ['no proof check']);
  assert.deepEqual(M.problems(null, ids), ['no id', 'no obligation', 'no feature', 'no such regime in this set', 'no cite label', 'the cite url is not https', 'no quote from the primary source', 'no proof text', 'no proof check']);
  assert.deepEqual(M.quotesOf({ quote: ['one', '', 'two', 5] }), ['one', 'two']);
  assert.deepEqual(M.quotesOf({ quote: 'one' }), ['one']);
  assert.deepEqual(M.quotesOf(null), []);

  const rec = (found, quotes) => ({ items: { r1: { found, quotes } } });
  assert.equal(M.verified(good, rec(true, ['shall be safe'])), true);
  assert.equal(M.verified(good, rec(false, ['shall be safe'])), false, 'looked for and not found');
  assert.equal(M.verified(good, rec('true', ['shall be safe'])), false, 'only true is found');
  assert.equal(M.verified(good, rec(true, ['shall be safe.'])), false, 'a record for other words does not cover these');
  assert.equal(M.verified(good, rec(false, ['other words'])), false);
  assert.equal(M.verified(good, { items: {} }), false);
  assert.equal(M.verified(good, null), false);
});

test('resolve: every row shown is verified, every proof is read from the record', () => {
  const R = run();
  assert.deepEqual(R.summary, { rows: 3, shown: 3, withheld: 0, proven: 3, unbacked: 0, regimes: 2 });
  assert.deepEqual(R.sets[0].rows.map((r) => [r.row.id, r.shown, r.proven, r.text, r.bad]), [['r1', true, true, '0 calls', []], ['r2', true, true, '55 entries', []], ['r3', true, true, 'the words of the source', []]]);

  // a citation that is not on record withholds the row: it is not shown and proves nothing
  const s1 = SET(), c1 = CITES(s1); delete c1.items.r1;
  const R1x = M.resolve([s1], ART(), c1);
  assert.deepEqual(R1x.summary, { rows: 3, shown: 2, withheld: 1, proven: 2, unbacked: 0, regimes: 2 });
  assert.deepEqual([R1x.sets[0].rows[0].shown, R1x.sets[0].rows[0].proven, R1x.sets[0].rows[0].text], [false, false, null]);

  // a row that lacks a part is withheld even when a citation record exists for it
  const s2 = SET(); s2.rows[1].feature = '';
  const R2x = M.resolve([s2], ART(), CITES(s2));
  assert.deepEqual([R2x.sets[0].rows[1].shown, R2x.sets[0].rows[1].proven, R2x.sets[0].rows[1].bad], [false, false, ['no feature']]);
  assert.equal(R2x.summary.withheld, 1);
  const s2b = SET(); delete s2b.rows[1].proof;
  assert.deepEqual(M.resolve([s2b], ART(), CITES(s2b)).sets[0].rows[1].proven, false, 'a withheld row with no proof at all is not proven');

  // the record does not hold what the row claims: the row is shown as NOT proven
  const R3x = run(SET(), { walk: { off: 2, entries: 55, steps: [{ name: 'rerun', ok: true }] } });
  assert.deepEqual([R3x.sets[0].rows[0].shown, R3x.sets[0].rows[0].proven, R3x.sets[0].rows[0].text], [true, false, '2 calls']);
  assert.deepEqual(R3x.summary, { rows: 3, shown: 3, withheld: 0, proven: 2, unbacked: 1, regimes: 2 });
  // one failed check of several is enough
  assert.equal(run(SET(), { walk: { off: 0, entries: 55, steps: [{ name: 'rerun', ok: false }] } }).sets[0].rows[1].proven, false);
  // the checks hold but the proof text names a value the record lacks: not proven
  const s4 = SET(); s4.rows[0].proof.text = '{walk.off} calls on {walk.day}';
  assert.deepEqual([M.resolve([s4], ART(), CITES(s4)).sets[0].rows[0].proven, M.resolve([s4], ART(), CITES(s4)).sets[0].rows[0].text], [false, null]);
  // with no artifacts at all nothing is proven but the citation rows
  assert.deepEqual(run(SET(), {}).summary, { rows: 3, shown: 3, withheld: 0, proven: 1, unbacked: 2, regimes: 2 });
});

test('render: the matrix is the data, group by group, and a withheld row never appears', () => {
  assert.equal(M.render(run()), group('Regime A', '2 of 2', R1 + R3) + group('Regime B &amp; Co', '1 of 1', R2));

  // withheld (no citation on record): gone from its group; a group left empty is not drawn
  const s = SET(), c = CITES(s); delete c.items.r2;
  assert.equal(M.render(M.resolve([s], ART(), c)), group('Regime A', '2 of 2', R1 + R3));
  const s0 = SET(), c0 = CITES(s0); delete c0.items.r1;
  assert.equal(M.render(M.resolve([s0], ART(), c0)), group('Regime A', '1 of 1', R3) + group('Regime B &amp; Co', '1 of 1', R2));

  // not proven: the row stays, says so, and offers no record to click
  const unproven = R1.replace('<span class="mx-ok">0 calls</span> <a class="mx-src" href="data/walk.json">the record ↗</a>', WAIT);
  assert.equal(M.render(run(SET(), { walk: { off: 3, entries: 55, steps: [{ name: 'rerun', ok: true }] } })), group('Regime A', '1 of 2', unproven + R3) + group('Regime B &amp; Co', '1 of 1', R2));

  // optional parts: no mirror, no scope, no record link
  const p = SET(); delete p.rows[0].cite.mirror; delete p.rows[0].scope; delete p.rows[0].proof.href;
  const plain = '<tr><td data-h="Obligation"><p>Keep it &lt;safe&gt;</p><q>shall be safe</q> <a class="mx-cite" href="https://example.org/a" target="_blank" rel="noopener">Art 1 ↗</a></td><td data-h="How the console answers it"><p>It stays here</p></td><td data-h="Proof you can check"><span class="mx-ok">0 calls</span></td></tr>';
  assert.equal(M.render(M.resolve([p], ART(), CITES(p))), group('Regime A', '2 of 2', plain + R3) + group('Regime B &amp; Co', '1 of 1', R2));
  assert.equal(M.render(null), '');
  assert.equal(M.render({ sets: [{ set: {}, rows: null }] }), '');
});

test('a new regime is a new data file: a second set renders on the same engine, nothing rebuilt', () => {
  const iso = { format: 'compliance-regime/1', id: 'second', regimes: [{ id: 'iso', name: 'Another standard' }],
    rows: [{ id: 'i1', regime: 'iso', obligation: 'Keep records', feature: 'It keeps them', cite: { label: 'Clause 9', url: 'https://example.org/iso', quote: 'documented information' }, proof: { text: '{gates.killed} of {gates.total}', checks: [{ artifact: 'gates', path: 'clean', expect: true }] } }] };
  const legal = SET(), cites = { items: { ...CITES(legal).items, ...CITES(iso).items } }, art = { ...ART(), gates: { clean: true, killed: 9, total: 9 } };
  const R = M.resolve([legal, iso], art, cites);
  assert.deepEqual(R.summary, { rows: 4, shown: 4, withheld: 0, proven: 4, unbacked: 0, regimes: 3 });
  const I1 = '<tr><td data-h="Obligation"><p>Keep records</p><q>documented information</q> <a class="mx-cite" href="https://example.org/iso" target="_blank" rel="noopener">Clause 9 ↗</a></td><td data-h="How the console answers it"><p>It keeps them</p></td><td data-h="Proof you can check"><span class="mx-ok">9 of 9</span></td></tr>';
  assert.equal(M.render(R), group('Regime A', '2 of 2', R1 + R3) + group('Regime B &amp; Co', '1 of 1', R2) + group('Another standard', '1 of 1', I1));
});

test('renderExposure: only a verified item is said; summaryLine: the counts, as they are', () => {
  const s = SET(), c = CITES(s);
  const X1 = '<li><p>It cost &quot;a lot&quot;</p><q>A penalty</q> <a class="mx-cite" href="https://example.org/x" target="_blank" rel="noopener">Case ↗</a></li>';
  assert.equal(M.renderExposure([s], c), `<ul class="mx-exposure">${X1}</ul>`);
  const more = SET();
  more.exposure.push({ id: 'x2', claim: '', cite: { label: 'No claim', url: 'https://example.org/y', quote: 'words' } });
  more.exposure.push({ id: 'x3', claim: 'Bad link', cite: { label: 'Http', url: 'http://example.org/z', quote: 'words' } });
  more.exposure.push({ id: 'x4', claim: 'Never checked', cite: { label: 'Unverified', url: 'https://example.org/w', quote: 'words' } });
  const cm = CITES(more); delete cm.items.x4;
  assert.equal(M.renderExposure([more], cm), `<ul class="mx-exposure">${X1}</ul>`, 'no claim, a bad link or no record: not said');
  const none = CITES(s); delete none.items.x1;
  assert.equal(M.renderExposure([s], none), '<p class="mx-wait">sealing now</p>');
  assert.equal(M.renderExposure(null, null), '<p class="mx-wait">sealing now</p>');

  assert.equal(M.summaryLine({ shown: 16, regimes: 4, proven: 16, unbacked: 0, withheld: 0 }), '16 obligations · 4 regimes · 16 proven on the record · 0 unbacked');
  assert.equal(M.summaryLine({ shown: 15, regimes: 4, proven: 14, unbacked: 1, withheld: 2 }), '15 obligations · 4 regimes · 14 proven on the record · 1 unbacked · 2 withheld until verified');
  assert.equal(M.summaryLine(null), '0 obligations · 0 regimes · 0 proven on the record · 0 unbacked');
});

test('the shipped obligation sets are whole: every row and every exposure item has what it needs', () => {
  const index = JSON.parse(readFileSync(new URL('../data/regimes/index.json', import.meta.url), 'utf8'));
  assert.ok(index.sets.length >= 1);
  for (const id of index.sets) {
    const set = JSON.parse(readFileSync(new URL(`../data/regimes/${id}.json`, import.meta.url), 'utf8')), ids = set.regimes.map((g) => g.id);
    assert.equal(set.format, M.FORMAT); assert.equal(set.id, id);
    for (const row of set.rows) assert.deepEqual(M.problems(row, ids), [], `${id}/${row.id}`);
    assert.equal(new Set([...set.rows, ...set.exposure].map((x) => x.id)).size, set.rows.length + set.exposure.length, 'every id is used once');
    // every citation shipped is on record as found in its primary source, for exactly the words quoted here:
    // change a quote without running scripts/verify-cites.mjs again and this fails
    const cites = JSON.parse(readFileSync(new URL('../data/cites.json', import.meta.url), 'utf8'));
    for (const x of [...set.rows, ...set.exposure]) assert.equal(M.verified(x, cites), true, `${id}/${x.id} is not verified against its primary source`);
    assert.equal(M.resolve([set], {}, cites).summary.withheld, 0, 'no shipped row is withheld');
  }
  assert.ok(readdirSync(new URL('../data/regimes/', import.meta.url)).includes('index.json'));
});

test('nothing throws on hostile input', () => {
  for (const bad of [null, undefined, 7, 'x', [], [null], [{ rows: [null, 7, {}], regimes: [null], exposure: [null, 7] }], { sets: 5 }]) {
    assert.doesNotThrow(() => { const R = M.resolve(bad, bad, bad); M.render(R); M.render(bad); M.renderExposure(bad, bad); M.summaryLine(bad); M.fillAll(bad, bad); M.problems(bad, bad); M.verified(bad, bad); });
  }
});
