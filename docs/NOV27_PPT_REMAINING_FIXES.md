# 27 November 2026: remaining PPT implementation corrections

Baseline: Bizcom-Engine-Nov27-With-Env.zip. Requirements: Bizcom-Build-Feedback-26-Nov-2026(2).pptx and Highlights v2 / verified October workbooks. This is a source-code release, not a certified production deployment.

## Implemented

| PPT slide | Correction | Evidence / qualification |
|---|---|---|
| 2, 9, 10, 22 | Keep signed-only exact-period hero; separate section candidates from capped hero; apply cap after linked-section filtering | reads.service.ts, Reporting.tsx, TblReadsStrip.tsx; fixture with five signed and one unsigned row passes. Annual text never becomes a monthly section highlight. |
| 4, 20, 42, 43 | Distinguish supplied-but-not-loaded vs not supplied for known Competition capture and gallery deliveries | Persist source file inventory with Competition snapshot; compare to known delivery dates and gallery names; unknown legacy manifests marked unverified. UI names Tech for supplied-but-not-loaded. Not a global per-file job/error tracking system; a failed import remains an atomic failure logged by the CLI. |
| 5, 23 | Published this month first, followed by posts scored, reels scored and stories | CreativeDashboardPage.tsx; figures remain source-backed. |
| 11, 12, 13 | Missing-spend explanation with responsible team; overall Rivoli scope chip always visible | MediaConsumerAlignment.tsx and OverviewCards.tsx; existing fail-closed CAC / coverage and source-register behaviour retained. |
| 7, 25 | Explain median in plain language | CreativeSlot definition. |
| 27, 28 | Views per person title and selected period dot | PreparedTrend; solid gridlines and missing-month gaps retained. |
| 29, 39 | Shared image-dominant Top 3 card for legacy UC, verified monthly UC and Souqs; disclaimer once; source links retained | ApprovedTopContent.tsx; optional approved prose and thumbnail fields in importers; source cards do not publish disputed prose. |
| 30 | Band thumbnail walls | Legacy prepared post thumbnail binding; verified monthly optional Band Gallery sheet scoped by platform, format and band, explicit Signed YES. Actual workbook only supplies aggregate band counts; no invented images. |
| 14, 27, 28 (history conventions) | Verified monthly metrics now support eight calendar periods, gaps retained, current period in ink; percentage pairs use points | VerifiedOctoberPanel.tsx, verified-october.ts. October and explicitly verified September comparator used; historical legacy per-post data not mixed with aggregate verified account metrics. |
| 33 | Citation-frequency labels beside Union Coop engine positions and raw weekly percentages | CleoMarketPanel.tsx. Provisional display classification: >=50% cited often, >0 and <50% sometimes, 0% not cited; visible definition, no thresholds in PPT. Only measured weekly Union Coop frequencies receive bands; competitor positions do not imply frequency. |
| 36 | Explicit parent-client metadata on Creative options and dashboard API; Souqs selector uses parent grouping | Legacy brand IDs retained for compatibility and data isolation. No tenant or database identity migration. |
| 37, 40 | Undated archive grouped by format/audience; one linked signed highlight per group; shares shown for additive counts and reported percentages | AccountCreativePanel; overlapping/non-additive columns are not normalized to fabricated shares. |
| 8, 21, 42 | Exact competition date, competitor and channel scope for highlights | highlight-scope.ts; known legacy linked-card mapping only; optional explicit metadata for later files. Shared Carrefour/LuLu commentary labelled market context. No inference from unknown links. |
| 44 | Existing register/timeline retained | All original gallery assets retained; no guessed ad/image matches. |

## Future monthly import conventions

- Verified monthly Union Coop workbooks use existing `UnionCoop-<Month>-<Year>-Verified-Import.xlsx` naming and required sheets. To render new approved editorial prose use `Why it worked (signed)` plus an explicit `Signed` or `Signed (YES/NO)` value of `YES`; same for prepared Top 3. The supplied October workbook's Read Me specifies Highlights v2 as the editorial source while its Top Content contains prose labelled signed, and the delivery note says signed prose is outstanding. Its prose remains withheld until explicitly approved. Existing approved Highlights remain verbatim.
- Optional `Band Gallery` sheet: `Platform`, `Format`, `Band` (Top/Core/Low), `Caption`, `Thumbnail file`, `Signed` (YES/NO). Only existing files for the corresponding approved platform/format/band are linked. Keep images in workbook-adjacent `thumbnails/<brand>/<YYYY-MM>/` or `thumbnails/` with safe filenames. This optional schema is an implementation decision, not a supplied client template.
- Future Competition highlights can use `Competitor` (stable competitor ID, pipe-separated IDs for explicitly shared context), `Capture date` (YYYY-MM-DD), and `Channel` (Meta/Google) columns. When any explicit scope field is present, require all three. The six known legacy link combinations are mapped exactly to their supplied capture dates; unfamiliar unscoped rows do not render in the competition zone.
- Reimport all data after extracting this release. Preserve the existing MongoDB database. Restart the API to activate the published snapshot.

## Verification performed

- Dependency-independent source-cell adapter: actual 27 Highlights rows (26 signed), actual October five-platform workbook, AED 89,204 paid total, 3 Top Content records, unsigned Souqs template excluded, history, approval and scope fixtures, campaign merge precedence, spend coverage and mock access controls.
- Campaign objective regression script passed.
- 144 TS/TSX source and test files passed transpilation syntax checks. This is not semantic type checking against installed dependencies.
- Updated Vitest tests added for capture scopes, status, history and disputed prose. Vitest could not run here.
- Offline npm ci failed ENOTCACHED (Zod package); both workspace builds attempted and blocked by unresolved dependencies including Express, React, Mongoose, Axios and Zod. No full browser or live MongoDB validation. Full design canvas not supplied.
- Both local .env files and all original source assets and files retained. No Docker required.

## Remaining blockers / partial requirements

- Client has not supplied complete Google + both Meta spend, October campaigns, approved campaign metadata and thumbnails, UC approved Top 3 / wall images, completed Souqs Top 3 and September full-month exports, or comment-type records. The newly supported optional gallery schema requires client data. No missing values fabricated.
- Global persistent import-job status/error management and automatic detection of arbitrary future delivery filenames remain incomplete. Current known Competition delivery statuses are grounded in source inventory collected at import time. For older snapshots, reimport is necessary.
- Shared design boards unavailable; exact visual parity, semantic production compilation and acceptance tests still not certified. The 50% citation threshold and optional future schemas need client confirmation.
- Existing wider product requirements such as automated Windsor.ai collection and fully normalized multi-tenant storage are outside the remaining PPT corrections; not newly implemented.

## Local commands

```bash
npm ci
npm run import:data --workspace server
npm run dev
```

Before deployment, run `npm run build --workspace server`, `npm run build --workspace client`, `npm test` and `npm run lint`. The optional source-cell verification script requires Python with openpyxl and TypeScript (`node scripts/verify_ppt_remaining.cjs` from the root once dependencies are installed).
