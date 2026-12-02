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

## R27.3 — Mobile level of detail

After importing the full models, run `node generate-fankit-lod.mjs FULL_GLB_DIR NEW_LOD_DIR` with the pinned npm dependencies. The generator verifies source hashes, keeps original positions and available normals, removes zero-area triangles, tries 60,000 triangles, and retries with a 120,000 target if the geometric quality gate fails. It refuses to certify a candidate if projected silhouette IoU on any of three axes is below 0.97, dimension bounds drift exceeds 1%, relative simplifier error exceeds 0.00501, or bytes exceed 80% of source. Targets are advisory, not unconditional geometry limits. The output folder must be new.

Run `node stage-fankit-models.mjs FULL_GLB_DIR NEW_STATIC_STAGE_DIR LOD_GLB_DIR`. The stage verifies all 28 GLBs and references the original hashes. Set `PRIMARIS_STATIC_ROOT` to the new stage and run `node browser-smoke.mjs --fankit-only` and `node browser-smoke.mjs --fankit-lod-only`. The default lightweight variant is selected for widths up to 600px or the browser Save-Data flag; desktop starts full unless data saving is enabled. Both variants are available via explicit controls. No model preload, API change, new service, or redistribution in public Git.

Verified: 14/14 LOD variants, 127415012 -> 31994384 bytes, 442/442 local checks. See `FANKIT-LOD-QUALIFICATION.json`. The orthographic occupancy metric does not establish full visual fidelity or performance on physical mobile hardware. Retain the previous full-only stage for rollback. Deployment remains gated by the declared fansite URL and authorized existing Pages delivery path.

## R27.4 — Extension inventory and private qualification

Run `node holoviewer-inventory.mjs` to regenerate the complete inventory and deferred candidate index from the 2026-05-24 community reference list and exact catalog. A source match is **not** release approval. There are 232 matches out of 251 catalog entries, 215 distinct reported link groups, 14 existing Fankit models, 218 additional candidates, 6 explicitly missing links and 13 unlisted entries. A repeated link does not prove that different versions have identical geometry.

For an individually obtained, permitted CTM, compute SHA256 locally and run `node convert-holoviewer.mjs LOCAL_CTM CATALOG_ID SOURCE_SHA256 NEW_PRIVATE_DIRECTORY`. The output directory must be new, outside the repository and input directory. The decoder verifies its own exact vendored Git blobs, input digest, CTM version and bounded geometry, string and dictionary sizes, and the final GLB policy. The manifest marks the result local-only, not release-authorized. The existing viewer can open the resulting GLB via its local-file input without uploading it. No external model request is initiated by the candidate index. For additional local testing, the private Carrack and priority manifests are referenced in `HOLOVIEWER-QUALIFICATION.json`; exact source and output hashes and rejected entries are recorded there. Set `PRIMARIS_LOCAL_CARRACK_GLB` and optionally `PRIMARIS_LOCAL_HOLOVIEWER_PACK` to the corresponding private files/folder, then run `node browser-smoke.mjs --holoviewer-local-only`.

Seven new models were converted and rendered locally; the Hammerhead, Javelin, Reclaimer and Kraken failed existing size/geometry budgets. Do not loosen the browser limits to force acceptance. For future release, obtain explicit permission covering additional assets, confirm the declared fansite URL, qualify larger source meshes through an offline bounded LOD pipeline, and extend the existing release manifest contract with verified provenance. The original 14-model release gate remains unchanged. Do not include CIG binary assets in public Git. No extra production deployment or infrastructure in this increment.

## R27.5 — Oversized CTM recovery before GLB export

The existing strict converter remains unchanged in delivery constraints. For a privately obtained, permitted CTM, use the new offline module `qualifyCtmLod(raw, expectedSha256)` exported by `holoviewer-lod.mjs`; the raw input must be a Node Buffer. The shared decoder checks the same source hash, pinned decoder blobs, CTM header, allocation and dictionary bounds before geometry-only simplification. It preserves the original, tries advisory targets 60000, 120000, 240000 triangles and requires three projected silhouette IoUs >= 0.97, bounds drift <= 1%, relative error <= 0.00501, and at least 20% reduction relative to decoded geometry bytes. A candidate still must pass the existing GLB policy and reparse. The output buffer and metrics are returned; the caller must save to a new private path and record the input/output SHA256. Reject rather than bypass any limit.

Reconstruction example from the repository directory (replace the arguments with individually permitted local inputs and a new output file):

```sh
node --input-type=module -e 'import fs from "node:fs/promises"; import {qualifyCtmLod} from "./holoviewer-lod.mjs"; const [src,sha,dst]=process.argv.slice(1);const r=await qualifyCtmLod(await fs.readFile(src),sha);await fs.writeFile(dst,Buffer.from(r.buffer),{flag:"wx"});console.log(JSON.stringify({triangles:r.triangles,silhouette:r.silhouette,boundsDrift:r.boundsDrift}));' LOCAL_CTM EXPECTED_SHA256 NEW_PRIVATE_GLB
```

The 11-model private pack is recorded in `HOLOVIEWER-LOD-QUALIFICATION.json`. Seven prior CTMs were reused by exact hash, four rejected sources were recovered from previously recorded public URLs. Eleven GLBs pass local WebGL; four recovered models are Hammerhead, Javelin, Reclaimer and Kraken. The previous seven full GLBs are byte-identical after the decoder refactor. The private local manifest uses the existing `--holoviewer-local-only` test contract. Retain the prior full GLBs and all source CTMs for rollback. Neither this workflow nor a source hash conveys authorization to redistribute the assets. The release gate remains unchanged.

## R27.7 — bounded offline CTM triangle cap

The shared decoder defaults to the existing strict 1,000,000-triangle cap. Only `qualifyCtmLod` requests the explicit offline allowance of 1,500,000 triangles; all other source, vertex, decoded allocation, dictionary and output GLB limits remain unchanged. The new synthetic test proves 1,077,512 triangles can be reduced offline while strict export rejects the same input; a complete synthetic source above 1,500,000 triangles is rejected. Nautilus and Vulcan were recovered from original retained CTMs with recorded source SHA256, without additional network requests. The recovered 13-model private pack passes WebGL and source/output digest readback. See `HOLOVIEWER-AEGIS-ANVIL-QUALIFICATION.json`. These local results do not authorize redistribution, do not change the Fankit release manifest, and do not deploy the site.
