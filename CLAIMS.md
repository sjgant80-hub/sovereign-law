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

The five claims and their pass marks, fixed before the run and frozen by `SEAL.json`:

| | Claim | Passes when |
| --- | --- | --- |
| **S1** | The working tool is real and sovereign | In headless Chrome the console loads, a bundle is reviewed to a cite-or-refuse result, and **zero off-origin calls carry the visitor's file** (nothing is uploaded). |
| **S2** | Every number on the page is sourced | Each number or claim on the page traces to a product's gated result or a cited public fact; **zero are invented** (no invented stats, logos or testimonials). |
| **S3** | The open reds are shown, not hidden | The products' open reds — the privilege reader's P1 near-miss and Defensible's weak key-document class — appear on the page, in red. |
| **S4** | No client data is captured | The contact path collects only name, firm and email to start a conversation; no field takes a client's file or matter detail. |
| **S5** | The page passes the page law | The live page passes `preflight --page`: both credits verbatim, no pricing, no hedging, no demo framing, the working tool is the first screen. |

Each claim is ruled on by `src/claims.mjs` from the recorded run in `data/run.json`, with the
same gated code the page runs in the browser. A claim with no run behind it reads "sealing now",
never a pass. A failed claim is kept on the page, in red.

## The open reds, stated plainly

- The privilege reader answered **48 of 98** fresh questions correctly against a **50** bar — a
  RED. The rule-based reader ships today, and it quotes the clause or refuses rather than guess.
- On Defensible's planted key documents, **25 of 35** reached a person but only **3 of 35** were
  named "key" — the key-document class is the weak one, shown in red while a meaning reader is
  built for it.

Everything else in the sealed runs passed: 591 of 591 citations read back word for word, 0
invented, and the receipt re-ran byte-for-byte across 1, 4 and 8 workers.

## What this is not

One sealed run is one sealed run: it is measured on a sample bundle and on fresh questions, and
says nothing about bundles it has not seen. The solicitor makes every call; the console shows
its working so a qualified solicitor checks each citation and can overrule it, and the receipt
records who signed off.
