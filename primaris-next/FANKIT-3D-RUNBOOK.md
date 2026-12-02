# Primaris — Fankit 3D release preparation

Source: RSI Fankit 2025-11-19, supplied by owner, download agreement acceptance confirmed 2026-12-02. Archive SHA256 `ad32115e3501e8db1f04de46a12e7aee51c122be89a367ce922e562924f094c2`. The accompanying agreement requires non-commercial use, a prominent CIG notice, no false affiliation, retention of attribution, and declared/updated fansite URLs. The viewer carries the exact required notice. Verify the actual declared production URL before deployment. This is not a blanket grant to republish the models separately.

## Reproduce the local release stage

1. Verify the archive SHA256 and extract only the 14 named `.ctm` files from `02_HOLOVIEWERS` to an isolated local directory. Do not copy CIG files into the public Git repository.
2. Run `npm ci --ignore-scripts` and `npm run build:ship3d` from `primaris-next`. The shipped renderer is bundled locally; license notices are preserved.
3. Run `node import-fankit-models.mjs EXTRACTED_CTM_DIR NEW_GLB_DIR`. The importer verifies each source CTM hash and the vendored decoder Git object hashes; the target must not exist. Source geometry, indices and available normals are preserved; UV maps/textures are not included. Material is neutral; these are Holoviewers, not interior/game-ready models.
4. Run `node stage-fankit-models.mjs NEW_GLB_DIR NEW_STATIC_STAGE_DIR`. The stage validates all 14 catalog identities, file SHA256, size and triangle count and produces a private local copy of the static site plus GLBs and generated index. The checked-in index stays empty by design. No new API or Cloudflare resource is needed to serve the static files.
5. Set `PRIMARIS_STATIC_ROOT` to the new stage and run `node browser-smoke.mjs --fankit-only` with `CHROME_BIN` configured. Run all standard regression modes separately against tracked public source.
6. Only deploy the verified stage through the existing authorized Pages project after confirming its delivery method, fan-site URL and non-commercial use. Keep Functions and Access unchanged. Do not publish raw model assets to GitHub. If deployment is not authorized, retain the stage privately.

Decoder: js-openctm, Juan Mellado, OpenCTM / js-lzma licenses retained in `vendor/openctm/LICENSE.txt`; exact source blobs ctm.js fa6527f2aaa70c150d54677429707dec42dda5f0 and lzma.js 33db535edfd85fea714d3320ad8876d8e82400aa. The decoder is only used offline.

## Current qualification

14/14 converted (127415012 bytes), 16/16 Chromium official model checks. Stage held on paired PC outside repository. No production deployment. No real device screenshot/visual art review, GPU performance benchmark, mobile touch qualification or fleet-scale scene completed. The per-model geometry remains relatively heavy (up to 17.2 MB); a separate LOD qualification is recommended before multi-ship scenes.
