// claims.mjs — Sovereign Law's six claims (S1–S6), each a verdict worked out from the recorded run (data/run.json) and
// nothing else. A claim with no run behind it is PENDING (pass: null). The bars are written here BEFORE the run and the
// seal freezes this file. The run records what was MEASURED: the working console driven in headless Chrome (S1), the
// page's numbers checked against their sources (S2), the open reds read off the page (S3), the contact fields (S4), the
// live page held to the page law (S5), and the compliance matrix resolved row by row against the records (S6).
//   CLAIMS                the six claims, each with its bar in words and the test that rules on a run
//   verdicts(run)         → [{ id, name, bar, pass, result }]
//   receipts(run)         → the page's receipts: [{ was, now, label }], or [] while nothing is measured
// Pure and total: hostile input never throws, nothing is asserted that the run does not carry.
const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const isObj = (x) => x != null && typeof x === 'object' && !Array.isArray(x);
const int = (x) => Number.isInteger(x) && x >= 0;
const arr = (x) => (Array.isArray(x) ? x : []);

export const CLAIMS = [
  { id: 'S1', name: 'The working tool is real and sovereign',
    bar: 'in headless Chrome the console loads, a bundle is reviewed to a cite-or-refuse result, and zero off-origin calls carry the visitor\u2019s file',
    test: (run) => { const s = get(run, 's1'); const calls = get(s, 'offOriginDataCalls');
      const pass = get(s, 'toolLoaded') === true && get(s, 'sampleReviewed') === true && get(s, 'citeOrRefuseSeen') === true && calls === 0;
      return { pass, result: `console loaded ${get(s, 'toolLoaded') === true ? 'yes' : 'no'}, bundle reviewed ${get(s, 'sampleReviewed') === true ? 'yes' : 'no'}, cite-or-refuse seen ${get(s, 'citeOrRefuseSeen') === true ? 'yes' : 'no'}, off-origin calls carrying the file ${int(calls) ? calls : '?'}` }; } },

  { id: 'S2', name: 'Every number on the page is sourced',
    bar: 'each number or claim on the page traces to a product\u2019s gated result or a cited public fact; zero are invented',
    test: (run) => { const s = get(run, 's2'); const n = get(s, 'numbers'), src = get(s, 'sourced'), inv = get(s, 'invented');
      const pass = int(n) && int(src) && inv === 0 && src === n && n > 0;
      return { pass, result: `${int(src) ? src : '?'} of ${int(n) ? n : '?'} numbers carry a source, ${int(inv) ? inv : 0} invented` }; } },

  { id: 'S3', name: 'The open reds are shown, not hidden',
    bar: 'the products\u2019 open reds (the privilege reader\u2019s P1 miss, Defensible\u2019s key-document class) appear on the page',
    test: (run) => { const s = get(run, 's3'); const reds = arr(get(s, 'reds'));
      const pass = get(s, 'shownOnPage') === true && reds.length >= 2;
      return { pass, result: `${reds.length} open red${reds.length === 1 ? '' : 's'} on the page: ${reds.map((r) => get(r, 'id')).filter(Boolean).join(', ') || 'none recorded'}` }; } },

  { id: 'S4', name: 'No client data is captured',
    bar: 'the contact path collects only name, firm and email to start a conversation; no field takes client or matter data',
    test: (run) => { const s = get(run, 's4'); const fields = arr(get(s, 'contactFields')).map(String), client = get(s, 'clientDataFields');
      const only = fields.length > 0 && fields.every((f) => ['name', 'firm', 'email'].includes(f.toLowerCase()));
      const pass = only && client === 0;
      return { pass, result: `contact fields: ${fields.join(', ') || 'none'}; fields taking client data: ${int(client) ? client : '?'}` }; } },

  { id: 'S5', name: 'The page passes the page law',
    bar: 'the live page passes preflight --page: both credits verbatim, no pricing, no hedging, no demo framing, the working tool is the first screen',
    test: (run) => { const s = get(run, 's5'); const credits = get(s, 'credits');
      const pass = get(s, 'pageLaw') === 'pass' && credits === 2 && get(s, 'hedging') === 0 && get(s, 'pricing') === 0 && get(s, 'demo') === 0;
      return { pass, result: `page law ${get(s, 'pageLaw') || 'not run'}; credits ${credits === 2 ? 'both verbatim' : credits}, hedging ${get(s, 'hedging')}, pricing ${get(s, 'pricing')}, framing ${get(s, 'demo')}` }; } },

  { id: 'S6', name: 'Every compliance row is proven on the record',
    bar: 'every obligation shown in the compliance matrix quotes a primary source that was verified against that source, and its proof resolves against a recorded artifact; no row is unbacked and none is withheld',
    test: (run) => { const s = get(run, 's6'); const shown = get(s, 'shown'), proven = get(s, 'proven'), withheld = get(s, 'withheld');
      const pass = int(shown) && shown > 0 && proven === shown && withheld === 0;
      return { pass, result: `${int(proven) ? proven : '?'} of ${int(shown) ? shown : '?'} obligations proven on the record, each quoting a verified primary source; ${int(withheld) ? withheld : '?'} withheld` }; } },
];

const whole = (run) => isObj(run) && run.format === 'sovereign-law-run/1' && isObj(run.s1) && isObj(run.s5);

export function verdicts(run) {
  return CLAIMS.map((c) => {
    let r;
    try { r = whole(run) ? c.test(run) : { pass: null, result: 'the run has not been made' }; }
    catch { r = { pass: null, result: 'the run could not be read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass === true ? true : r.pass === false ? false : null, result: String(r.result ?? '') };
  });
}

export function receipts(run) {
  if (!whole(run)) return [];
  const s1 = get(run, 's1'), s2 = get(run, 's2'), k = get(run, 'kernel'), sm = get(run, 'sample');
  const out = [];
  const off = get(s1, 'offOriginDataCalls');
  if (int(off)) out.push({ was: 'off-origin', now: String(off), label: 'calls carrying your file, measured in headless Chrome' });
  const cites = get(sm, 'citations'), inv = get(sm, 'invented');
  if (int(cites)) out.push({ was: 'quoted or refused', now: String(cites), label: `citations in the sample review, each read back from the page and line, ${int(inv) ? inv : 0} invented` });
  const bi = get(k, 'byteIdentical'), kf = get(k, 'files');
  if (int(bi) && int(kf)) out.push({ was: 'byte-for-byte', now: `${bi}/${kf}`, label: 'Defensible kernel files identical to the live product' });
  const src = get(s2, 'sourced'), n = get(s2, 'numbers');
  if (int(src) && int(n)) out.push({ was: 'sourced', now: `${src}/${n}`, label: 'numbers on the page that trace to a gated result or cited fact' });
  const lp = get(get(run, 's6'), 'proven'), ls = get(get(run, 's6'), 'shown');
  if (int(lp) && int(ls)) out.push({ was: 'obligations', now: `${lp}/${ls}`, label: 'compliance rows proven on the record, each quoting a verified primary source' });
  return out;
}

export default { CLAIMS, verdicts, receipts };
