# Bizcom Engine | 1 December 2026 | Actionable PPT fixes

Baseline: user-uploaded `Bizcom-Engine-27-11-2026.zip` (413 files). Scope: six items from the 69-item requirement count audit of the 44-slide 26 Nov feedback deck. No original source workbook, CSV, gallery, or environment file was modified.

## Implementation disposition

| Audit ID | PPT slide | Change | Result |
|---|---|---|---|
| 7 | 4 | Delivery-status distinction | Shared status/owner logic; MongoDB snapshot inventory; Media, Creative, CLEO, Consumer and Competition integration. Scope limited to recognized import contracts; persistent job monitoring and arbitrary future-file detection not implemented. |
| 18 | 16–17 | GA4 eight-period charts | Rolling latest eight calendar periods; compact chart for two periods, larger chart for longer series. Missing periods are gaps, not zero; selected month is ink; summary net revenue remains separate from channel sums. |
| 20 | 19 | Quiet campaign table | One missing-metadata strip, counts for unmapped objectives, short names and images; original names used with full-name title/focus, dash for unknown objective, no repetitive empty image blocks. Objective ranking unchanged. |
| 29 | 7,26 | October action mix | Three bars using explicit source counts for shares/comments/saves. Reactions excluded from denominator; no chart if comparable three-action counts absent. |
| 52 | 40 | Archive share bars | Explicit column semantics for the ten supplied Souqs archive tables; additive format counts use shares of source rows, audience percentages stay source-reported (no normalization of incomplete top lists). Unsupported columns have no share bars. |
| 69 | 44 | Register images | All 20 approved UC gallery images kept; 17 exact Library-ID links (10 Carrefour, 7 LuLu). Three LuLu images lack readable IDs and remain gallery-only. No guessed associations. |

## Source and interpretation decisions

- Action mix (Instagram, October): shares 1,976 (45.0%), comments 2,241 (51.1%), saves 171 (3.9%); denominator 4,388. The separately recorded 2,401 reactions are not included in these percentages. Source: `UnionCoop-October-2026-Verified-Import.xlsx`, Channel Monthly.
- Register matches use `spreadsheets data/competition/union-coop/UnionCoop-Competitor-Gallery-18Nov2026.library-ids.csv`, a derived evidence sidecar. IDs were transcribed from the supplied images, matched to the correct workbook register and capture, and bound to exact SHA-256 image bytes. Future imports may also use explicit IDs in the supplied gallery index. No original gallery contents were edited. Unmatched: LULU-01-GetFit-Carousel.png, LULU-03-inMinutes.png, LULU-05-Savers-AlAin.png.
- Source status describes the last successfully published import snapshot, not a filesystem watch or external delivery inbox. `GET /api/v1/import-status` exposes known contract presence, not private source paths. A supplied file lacking usable rows is distinguished from a missing file; a filter mismatch is not an import failure. Missing/unknown metadata remains unverified rather than blaming the data owner. Failed imports that do not publish a manifest do not replace the active source inventory. The import-job monitoring gap remains.
- The PPT does not specify a new AI frequency classification threshold. Existing provisional threshold and design decisions unchanged.

## Verification (current turn)

- `scripts/verify_actionable_ppt.cjs`: 6/6 targeted groups pass using actual workbook cells, CSVs and gallery ZIP bytes with dependency adapters and JSX fixtures. Gallery test confirms 57 Carrefour observations, 54 LuLu observations, 10 images per gallery, 17 verified row links, no cross-capture reuse. Archive test checks all ten supplied tables.
- `scripts/verify_ppt_remaining.cjs`: 9/9 groups pass.
- `scripts/verify_verified_creative_layout.cjs`: 5/5 platform render fixtures pass (including October action mix); publishing, missing vs zero and confirmed paid spend regression retained.
- `scripts/verify_campaign_objectives.cjs`: passes.
- TypeScript transpile/syntax check: 150/150 files, no syntax errors. This is not full semantic compilation.
- Offline npm installation failed (ENOTCACHED, zod package); online installation did not finish within the allowed execution window. Server and client production build attempts failed with missing dependency type definitions (TS2688). Live MongoDB reimport, semantic compilation and full browser acceptance remain unverified. No compiler settings were weakened.

## Completion count (same 69-work-package convention)

Previous 49 source-implemented; 4 newly completed source tasks; 2 addressed partially (global status scope and register links); 14 blocked by earlier new-source/approval/reference dependencies. This gives 53/69 source-complete under a conservative count, not a runtime-certified percentage. The six actionable work packages have been addressed to the extent supported by the present implementation and source evidence. Outstanding: 3 gallery bindings, broader import-job visibility, earlier 12 data/approval dependencies, 2 design/threshold decisions, and runtime validation.

## Run after extracting

Stop the running backend. Both `.env` files remain included unchanged; use the configured local MongoDB or your own Atlas URI. From the project root:

```bash
npm ci
npm run import:data --workspace server
npm run dev
```

Reimport is required because the persisted import snapshot now contains source inventory and gallery associations. Do not delete existing MongoDB data. Restart the server after import. Before deployment run both workspace builds, `npm test` and `npm run lint` with installed dependencies.
