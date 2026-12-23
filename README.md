# Sovereign Law

**Live: https://sjgant80-hub.github.io/sovereign-law/**

The AI a law firm can actually use on real client files — sovereign, provable, never invents.

One **working console** over the AI-lawyer suite. A solicitor loads their own disclosure bundle
or their own matter, the gated kernel reviews it **in the browser, on their own machine**, quotes
the exact page and line or refuses, defers anything genuinely in doubt to a person, the solicitor
signs off each call, and the cited result and a re-runnable defensibility receipt export to their
own machine. **Nothing is uploaded.**

The working tool is the first screen. Below it, one click away: the **compliance matrix**
(obligation → the feature that answers it → the proof you can check) and the **proof-backed case**
(every claim with its record beside it).

**Keep what you proved.** Save the proved lines to one record per client or company, shared by Sovereign Compliance and Sovereign Law in your own browser. Look a line up later, check it against the files again, download it or delete it. The record is `kernels/store/`, byte for byte from [assertion-store](https://github.com/sjgant80-hub/assertion-store).

## It is a console over real products, not a new model

- **Defensible** (disclosure-bundle review) is vendored into this repository **byte-for-byte** from
  the live product and runs in your tab: its docdec PDF reader, its review seam (the estate's exact
  16-part number system, where only doubt means abstain), and its re-runnable receipt chain. Every
  vendored file is hash-pinned in `kernels/defensible/VENDOR-HASHES.json` and checked identical by
  `kernels/defensible/VERIFY-VENDOR.mjs`.
- **Privilege** (the matter-reader) is embedded live from the same origin
  (https://sjgant80-hub.github.io/privilege/), on the-weave / vertex-7 in-browser runtime.
- The console imports them; it reimplements nothing.

## The compliance matrix is an engine; a regime is a data file

`src/matrix.mjs` (mutation-gated) renders **obligation sets that are data** — `data/regimes/<id>.json`,
each row `{ regime, obligation, cite (the quoted words of the primary source), feature, scope, proof }`.
Two rules are in the code:

- **A statement that cannot be verified does not go on the page.** `scripts/verify-cites.mjs` reads
  every primary source (PDFs through the estate's own reader; EUR-Lex through headless Chrome) and
  looks for the exact quoted words; the result is `data/cites.json`. A row whose quotes are not on
  record as found is **withheld**.
- **A proof cell shows only what the record holds.** Its numbers are read from `data/walk.json`
  (the live headless-Chrome walk), `data/gates.json` or the kernel hashes. A check the record does
  not meet shows the row as not proven.

Shipped now, five obligation sets:

- `legal` — GDPR, the EU AI Act, the Connecticut and Florida court rules on AI-produced citations
  and evidence, and the SRA / legal professional privilege (16 obligations).
- `uk-data-protection` — the UK GDPR as it stands after the Data (Use and Access) Act 2025 (Article
  44A replaced Article 44 on 5 February 2026) and the ICO's guidance (11 obligations). **Added as a
  data file only: `src/matrix.mjs` was not touched.**

- `soc2` — the AICPA trust services criteria (10 rows). **No SOC 2 report is claimed**: the rows show
  how the console answers criteria a report would test. The criteria are the AICPA's copyrighted
  text, so each row quotes only a short identifying fragment. Also added as a data file only.

- `iso-42001` — ISO/IEC 42001:2023, the AI management system standard (11 rows). **No certificate is
  claimed**: the rows show the record the console gives a firm for each clause. ISO sells the
  standard, so each row quotes only a clause number and title, read back from the publisher's
  public preview, and states the duty in our own words, paraphrased from that public clause
  structure pending the licensed standard. Annex A is cited by its heading only: its individual
  control titles are not in the public preview. Added as a data file only.
- `iso-27001` — ISO/IEC 27001:2022, the information security management system standard (13 rows).
  **No certificate is claimed.** Control rows are labelled as ISO/IEC 27002:2022 controls, where ISO
  publishes their titles; one row carries the statement, from the journal of the committee that
  writes both standards, that those controls are included as Annex A of ISO/IEC 27001. Added as a
  data file only.

**A new regime is a new data file named in `data/regimes/index.json`: the engine is not touched.**

## The six sealed claims (S1–S6)

Written down before the run in `CLAIMS.md`, frozen by `SEAL.json`, ruled on by `src/claims.mjs`
from `data/run.json`, and re-derivable in the browser. S1 the tool is real and sovereign (0
off-origin calls carry your file, measured in headless Chrome); S2 every number is sourced (0
invented); S3 the open reds are shown; S4 the contact path takes only name/firm/email; S5 the live
page passes the page law; S6 every compliance row is proven on the record. The two open reds are
on the page, in red.

## Build and verify

```
node scripts/make-page.mjs                                   # build + bake index.html
node --test test/claims.test.mjs test/matrix.test.mjs test/page.test.mjs test/light.test.mjs
node scripts/seal.mjs --check                                # the sealed claims and kernels are unchanged
node kernels/defensible/VERIFY-VENDOR.mjs                    # the kernel is byte-for-byte the live product
node scripts/gates.mjs --witness <witness.mjs> --check       # the mutation gate is CLEAN
node scripts/verify-cites.mjs                                # every legal quote, read back from its primary source
node scripts/matrix-check.mjs                                # S6: every row proven, none withheld
node scripts/sources.mjs                                     # S2: no invented number
node scripts/serve.mjs . 8817                                # preview on 127.0.0.1
node scripts/walk.mjs --url <url> --out data/walk.json       # headless-Chrome walk of every control
node scripts/buyer-walk.mjs --url <url>                      # partner / COLP / CISO / board walkthrough
node C:/Users/sjgan/.claude/claudedidy/preflight.mjs --page <live url>
```

Built by Kar. MIT licence (holder Simon Gant). Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.

DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.
