# Sovereign Law — the claims, written down before the run

Sovereign Law is one working console over the AI-lawyer suite. A solicitor loads their own
disclosure bundle or their own matter, the gated kernel reviews it **in the browser, on their
own device**, quotes the exact page and line or refuses, defers anything genuinely in doubt to
a person, and exports the cited result and a re-runnable defensibility receipt. Nothing is
uploaded.

The engine is not new. The **Defensible** disclosure kernel is vendored into this repository
**byte-for-byte** from the live product (`kernels/defensible`, every file hash-pinned in
`kernels/defensible/VENDOR-HASHES.json` and checked identical by `VERIFY-VENDOR.mjs`) and runs
in the tab. The **privilege** matter-reader is embedded live from the same origin. The console
imports them; it reimplements nothing.

The six claims and their pass marks, fixed before the run and frozen by `SEAL.json`:

| | Claim | Passes when |
| --- | --- | --- |
| **S1** | The working tool is real and sovereign | In headless Chrome the console loads, a bundle is reviewed to a cite-or-refuse result, and **zero off-origin calls carry the visitor's file** (nothing is uploaded). |
| **S2** | Every number on the page is sourced | Each number or claim on the page traces to a product's gated result or a cited public fact; **zero are invented** (no invented stats, logos or testimonials). |
| **S3** | The open reds are shown, not hidden | The products' open reds — the privilege reader's P1 near-miss and Defensible's weak key-document class — appear on the page, in red. |
| **S4** | No client data is captured | The contact path collects only name, firm and email to start a conversation; no field takes a client's file or matter detail. |
| **S5** | The page passes the page law | The live page passes `preflight --page`: both credits verbatim, no pricing, no hedging, no demo framing, the working tool is the first screen. |
| **S6** | Every compliance row is proven on the record | Every obligation shown in the compliance matrix quotes a primary source that was **verified against that source** (`data/cites.json`), and its proof resolves against a **recorded artifact** (the live walk, the gate record, the kernel hashes). No row is unbacked; none is withheld. |

Each claim is ruled on by `src/claims.mjs` from the recorded run in `data/run.json`, with the
same gated code the page runs in the browser. A claim with no run behind it reads "sealing now",
never a pass. A failed claim is kept on the page, in red.

## The compliance matrix is an engine, and its data is checked

The matrix is rendered by `src/matrix.mjs` (mutation-gated) from obligation sets that are **data**
(`data/regimes/<id>.json`): for each obligation, its regime, the quoted words of its primary source,
the console feature that answers it, and a proof. Two rules are in the code, not in the copy:

- **A statement that cannot be verified does not go on the page.** `scripts/verify-cites.mjs` reads
  every primary source (PDFs through the estate's own reader, EUR-Lex through headless Chrome) and
  looks for the exact quoted words. A row whose quotes are not on record as found is withheld.
- **A proof cell shows only what the record holds.** Its numbers are read from the artifact; a check
  the record does not meet shows the row as not proven, never as a pass.

A new regime is a new data file named in `data/regimes/index.json`. The engine is not touched.

What the matrix does not say: it does not certify a firm's compliance, and it claims no
classification under the EU AI Act. Each row states one obligation, the feature that answers it, the
scope of that answer, and where to check it. The court rules on AI output concern legal authorities
(Florida) and citations, authorities and evidence (Connecticut); the console cites the record, the
documents the solicitor loads, and outputs no legal authorities. Each of those rows says so.

## The open reds, stated plainly

- The privilege reader was right on **48 of the 58** fresh questions the matter files answer,
  against a **50** bar — a RED. The rule-based reader ships today, and it quotes the clause or
  refuses rather than guess.
- On Defensible's planted key documents, **25 of 35** reached a person but only **3 of 35** were
  named "key" — the key-document class is the weak one, shown in red while a meaning reader is
  built for it.

Everything else in the sealed runs passed: 591 of 591 citations read back word for word, 0
invented, and the receipt re-ran byte-for-byte across 1, 4 and 8 workers.

**Corrected on 22 December 2026.** The first red above read "48 of 98". Privilege's sealed set is
98 fresh questions: 58 the matter files answer and 40 they do not. The reader was right on 48 of
the 58, and the 50 bar is set on those 58 (at least 85% of them); of the other 40 it refused 37,
which passes its own bar. The numbers are privilege's own record
(`data/run-r5-verifier.json` and `src/claims.mjs` in that repository), and
`scripts/record-run.mjs` now reads them from there instead of from a typed sentence. No claim and
no pass mark of this build changed; `SEAL.json` was re-made for this one sentence.

## What this is not

One sealed run is one sealed run: it is measured on a sample bundle and on fresh questions, and
says nothing about bundles it has not seen. The solicitor makes every call; the console shows
its working so a qualified solicitor checks each citation and can overrule it, and the receipt
records who signed off.
