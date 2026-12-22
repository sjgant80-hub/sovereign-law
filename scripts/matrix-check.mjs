// matrix-check.mjs — S6, measured: resolve every obligation set (data/regimes/) against the records on file — the live walk
// (data/walk.json), the gate record, the vendored-kernel hashes and the citation record (data/cites.json) — with the same
// gated engine the page runs (src/matrix.mjs), and say row by row whether it is proven, unproven or withheld.
//   node scripts/matrix-check.mjs            print the rows and the summary; exit 1 unless every row shown is proven and none is withheld
//   node scripts/matrix-check.mjs --write    also write the summary into data/run.json as s6
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import M from '../src/matrix.mjs';

const J = (p) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
export function measure() {
  const sets = ((J('data/regimes/index.json') || {}).sets || []).map((id) => J(`data/regimes/${id}.json`)).filter(Boolean);
  const artifacts = { walk: J('data/walk.json'), gates: J('data/gates.json'), vendor: J('kernels/defensible/VENDOR-HASHES.json') }, cites = J('data/cites.json');
  return { sets, artifacts, cites, R: M.resolve(sets, artifacts, cites) };
}

if (process.argv[1] && process.argv[1].endsWith('matrix-check.mjs')) {
  const { R } = measure();
  for (const s of R.sets) for (const r of s.rows) console.log(`${r.shown ? (r.proven ? 'PROVEN  ' : 'UNPROVEN') : 'WITHHELD'} ${r.row.id}${r.shown ? `  — ${r.text ?? 'the record does not hold what the proof names'}` : `  — ${r.bad.join('; ') || 'its citation is not verified against the primary source'}`}`);
  console.log(`\n${M.summaryLine(R.summary)}`);
  const ok = R.summary.shown > 0 && R.summary.proven === R.summary.shown && R.summary.withheld === 0;
  if (process.argv.includes('--write')) {
    const run = J('data/run.json');
    if (!run) { console.log('no data/run.json to write into'); process.exit(1); }
    run.s6 = R.summary;
    writeFileSync('data/run.json', JSON.stringify(run, null, 1) + '\n');
    console.log('wrote s6 into data/run.json');
  }
  console.log(`S6 verdict: ${ok ? 'PASS' : 'FAIL'}`);
  process.exit(ok ? 0 : 1);
}
