# Sovereign Law

**Live: https://sjgant80-hub.github.io/sovereign-law/**

The AI a law firm can actually use on real client files — sovereign, provable, never invents.

One **working console** over the AI-lawyer suite. A solicitor loads their own disclosure bundle
or their own matter, the gated kernel reviews it **in the browser, on their own machine**, quotes
the exact page and line or refuses, defers anything genuinely in doubt to a person, and exports
the cited result and a re-runnable defensibility receipt. **Nothing is uploaded.**

The working tool is the first screen. The commercial case — the brochure, the sovereign-versus-cloud
numbers, the branch map, the security answers and the board case — is one click below it.

## It is a console over real products, not a new model

- **Defensible** (disclosure-bundle review) is vendored into this repository **byte-for-byte** from
  the live product and runs in your tab: its docdec PDF reader, its review seam (the estate's exact
  16-part number system, where only doubt means abstain), and its re-runnable receipt chain. Every
  vendored file is hash-pinned in `kernels/defensible/VENDOR-HASHES.json` and checked identical by
  `kernels/defensible/VERIFY-VENDOR.mjs`.
- **Privilege** (the matter-reader) is embedded live from the same origin
  (https://sjgant80-hub.github.io/privilege/), on the-weave / vertex-7 in-browser runtime.
- The console imports them; it reimplements nothing.

## The five sealed claims (S1–S5)

Written down before the run in `CLAIMS.md`, frozen by `SEAL.json`, ruled on by `src/claims.mjs`
from `data/run.json`, and re-derivable in the browser. S1 the tool is real and sovereign (0
off-origin calls carry your file, measured in headless Chrome); S2 every number is sourced (0
invented); S3 the open reds are shown; S4 the contact path takes only name/firm/email; S5 the live
page passes the page law. The two open reds are on the page, in red.

## Build and verify

```
node scripts/make-page.mjs                                   # build + bake index.html
node --test test/claims.test.mjs test/page.test.mjs test/light.test.mjs
node scripts/seal.mjs --check                                # the sealed claims are unchanged
node kernels/defensible/VERIFY-VENDOR.mjs                    # the kernel is byte-for-byte the live product
node scripts/gates.mjs --witness <witness.mjs> --check       # the mutation gate is CLEAN
node scripts/serve.mjs . 8817                                # preview on 127.0.0.1
node scripts/walk.mjs --url <url> --out data/walk.json       # headless-Chrome walk of every control
node C:/Users/sjgan/.claude/claudedidy/preflight.mjs --page <live url>
```

Built by Kar. MIT licence (holder Simon Gant). Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.

DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.
