# Bizcom Engine | 27 November follow-up verification

## Release status: 27 November follow-up

This follow-up starts with the exact `Bizcom-Engine-Nov26-Implementation.zip` release. The requested contrast and filter layout fixes were implemented and browser-tested using representative markup, with the actual application CSS. Additional slide requirements were implemented in the shared market view, GA4 channel table, account archive and competition timeline/register. This remains a partially verified application, not a certified production build. No live MongoDB import or React/API interaction test was completed here.

### Changes in this follow-up

- Split the header's light badge colour from the light-content badges. Uploaded/Imported Data now has a dark foreground and pale background; Proof of Concept remains readable on the dark header.
- Explicit local text/surface tokens for the dark competition zone, its white cards, Highlights strip, source labels, modal/register and controls. The selected channel has a distinct readable state.
- Responsive Creative reporting filter grid with sufficient Month width, independent Compare-against control, wrapping and mobile layout. Partial coverage data is unchanged.
- GA4 revenue share bands use absolute channel amounts as denominator, explicitly labelled; negative refunds retain their signed values. This is an implementation choice to avoid presenting negative widths or misleading net-revenue proportions.
- CLEO KPI groups now use their actual source windows. Citation and recommendation windows remain separate; state counts, factual question grouping, category percentage bands and own-brand column emphasis are implemented.
- Account archive share bands are restricted to nonnegative additive count columns with no total row; no percentage/average columns are summed.
- LaunchTimeline component scales x by actual date and y by source count, with exact-date disclosure. Applied to Media and Creative. Register thumbnail association requires a verified source Library ID; the UC gallery index has no Library IDs and cannot be joined by guesswork.
- No database schema or import procedure changes. Previous data files, import scripts, and gallery assets are retained.

### Checks executed in this follow-up

- Chromium fixture checks: 320, 390, 600, 768, 1024, 1440px; minimum contrast 6.19:1 across 14 selected surface elements, no control overlap, text clipping or viewport overflow. Additional Media/Consumer colour checks and long no-verified-data label check passed. This is not an end-to-end React test.
- Actual workbook/gallery source checks passed again (see `NOV27_SOURCE_CHECKS.txt`).
- 138 TS/TSX files transpiled, no syntax errors (not semantic compilation).
- `npm ci` timed out after 30 seconds. Both actual workspace build commands attempted and failed due to missing installed dependency type definitions (TS2688, including whatwg-url). Tests and lint not re-run; live API/database and application browser integration unverified.
- Commands: `python tools/verify_nov27_styles.py`, `python tools/verify_nov26_sources.py`, `node tools/check_nov27_syntax.cjs` (after dependency installation). Raw outputs are in docs.


## Source ingestion and persistence

The explicit `npm run import:data --workspace server` command collects parsed datasets from Media, GA4, Union Coop Media, Creative, Competition, Consumer, comments, CLEO, Highlights v2, Union Coop October and Souqs Top3. It writes content-addressed JSON chunks to `DashboardImportChunk` and immutable revision/current manifests to `DashboardImportManifest`. Startup requires a MongoDB connection and loads the current manifest into memory. Normal dashboard requests use this MongoDB-backed snapshot rather than parse workbooks. Existing Media uploaded data continues to use its existing MongoDB repositories. Explicit imports and test-mode parsers may read source workbooks. This approach is a snapshot migration, not a fully normalized MongoDB collection per business entity; live API responses come from the in-memory snapshot until restart. Old revisions are retained, but the current capture selector requires historical files to be retained in each subsequent import. Concurrent import/restart behavior and DB indexes have not been integration tested. Source validation here is not proof that every parser accepted its rows or that DB records exist.

| New source | Target / handling |
|---|---|
| Highlights v2 / Highlights | Explicit YES, exact client/section/period, verbatim, max 3 ordered rows; annual and archive separate. Old Reads fallback removed. |
| UC October / Channel Monthly | Five-platform October summary, supplied September comparisons, account stocks and channel-specific measures. |
| UC October / Bands | Imported platform/format Top/Core/Low counts, no synthetic posts. |
| UC October / Top Content | Three supplied records, factors and source month/date. Approval prose withheld: the workbook column says signed, while Read Me and delivery notes reserve editorial copy/approval for separate delivery. |
| UC October / Paid October | Four spend line items and source delivery notes, total row not counted twice. Combined Meta/TikTok kept together. |
| UC October / Contest Split | Supplied four-channel aggregate and contest/everyday measures. |
| Souqs Top3 / Top3 | Signed completed rows only; blank template does not create content. Future approved image association is not finished. |
| EDIT baseline and Capture 2 | Historical captures retained, legacy and Capture 2 parser paths, 15 approved November images. |
| EDIT Google 18 Nov | Sample register and reported population parser; channel-specific capture. |
| UC 18 Nov | Carrefour and LuLu registers, themes, delta and indexed gallery. |
| UC gallery index.csv | Match approved assets to competitor/date by index, not guessed Library IDs. Ten each. |

## Source checks actually executed

See `NOV26_SOURCE_CHECKS.txt` and `tools/verify_nov26_sources.py` (requires Python openpyxl). Counts below are source rows or packaged images, NOT inserted MongoDB records.

- Highlights: 27 rows, 26 signed YES, 1 NO. The workbook Read Me says two NO rows; actual row flags are authoritative.
- UC October: five platforms, 27 channel/aggregate rows; three Top Content records; four paid entries total AED 89,204. IG reach 158,072 to 241,487. Contest split: 13,646 interactions, 65.4% contest share, 4,728 everyday interactions.
- Carrefour 57 and LuLu 54 register rows on 18 Nov; EDIT Google 30 sample records; EDIT Meta 68 ID-bearing records on 3 Nov. 10+10 UC and 15 EDIT November images are physically present and nonempty.
- Souqs Top3: six blank template rows, zero approved completed rows.
- Database inserted row/chunk counts: not available; import command not executed against MongoDB.

## Feedback slide checklist

Status refers to source implementation only, not browser acceptance. `Implemented` indicates code was changed or matching existing code retained; `Partial` indicates a known incomplete requirement. The 44 slides are included in `docs/feedback` for review.

| Slide | Topic | Status and remaining issue |
|---:|---|---|
| 1 | Scope | Existing project retained; full runtime acceptance pending. |
| 2 | Highlights gate | Implemented strict signed-only exact month display, no old fallback. |
| 3 | Windows/wording | Implemented campaign register opt-in and date formatting; theme surface contrast and responsive filter layout checked in a Chromium fixture; exact canvas parity unverified. |
| 4 | Delivered/pending | Delivered files packaged; global five-state import-status UI not fully implemented. |
| 5 | Output labels | Labels updated; verified October has its own monthly output view. |
| 6 | Attention labels | Human-readable labels updated; source scope preserved. |
| 7 | Engagement/actions | Labels and action bars changed; browser verification pending. |
| 8 | Competition zone | End zone, dark styling and sticky strip implemented; rendering unverified. |
| 9 | Media header | Existing filter fix retained; hero gate replaced. |
| 10 | Highlight text | Signed text and separate annual block implemented. |
| 11 | Spend and return | Period label changed; spend dependency still missing, full-account coverage validation unverified. |
| 12 | Spend/first purchasers | Scope chip and solid hairlines; no fabricated gaps. |
| 13 | Acquisition | Consolidated awaiting state; complete spend export still missing. |
| 14 | Channels KPI | Typography and history display updated; all KPI spark coverage not certified. |
| 15 | Channel table | Sessions share bars and AI Search link chip; revenue share bands added with explicit absolute-amount denominator and signed refunds. |
| 16 | GA4 sessions | Compact chart/title changed. |
| 17 | GA4 revenue | Chart/title changed; underlying net-vs-channel distinction retained. |
| 18 | Campaigns header | No automatic yearly fallback; source register opt-in. |
| 19 | Campaigns missing mapping | Warning consolidated; approved metadata and images still pending. |
| 20 | Competition idle | End-zone idle state and import path fixes. |
| 21 | EDIT selection | Capture requests no longer depend on reporting month; visible selection/scroll behavior added. |
| 22 | UC Creative hero | Strict signed Highlights gate. |
| 23 | Output | Human labels and separate published/scored semantics. |
| 24 | Attention | Human-readable metric names and notes. |
| 25 | Engagement | Requested labels; median-based existing calculations retained. |
| 26 | Action mix | Horizontal bars using supplied values. |
| 27 | Typical engagement trend | Chart style changes; October aggregate is not substituted into legacy post-level history. |
| 28 | Views per person | Retitled and hairline changes; full chart parity unverified. |
| 29 | Top Content | October records loaded in parser/UI; images missing and disputed signed prose withheld. |
| 30 | Bands/cuts | Imported bands and existing collapsed detail; image band walls pending approved assets. |
| 31 | Market KPI windows | Citation label updated; grouped KPI cards by actual source window. |
| 32 | Questions | Factual states replace editorial result language; state counts and grouped rows added; source question details retained. |
| 33 | AI engines | Raw positions retained; approved frequency-band thresholds not available. |
| 34 | Visibility/citations | Existing source windows retained; visible window chips added; mixed-window caveat retained. |
| 35 | Voice by category | Quiet percentage bands and highlighted Union Coop column added. |
| 36 | Souqs header | Heading hierarchy updated; complete selector/navigation consolidation remains incomplete. Partial month preserved. |
| 37 | Output/Attention | Undated data moved to archive; clean names partially applied. |
| 38 | Account signals | Compact Level 1 layout; no inferred post rates. |
| 39 | Top Content | Schema supported; blank template excluded; future gallery binding incomplete. |
| 40 | Archive | Closed drawer with archive Highlights; archive share bands added only for additive count columns without total rows; other non-additive tables intentionally have no bands. |
| 41 | Souqs small counts | Configured 100-count relative badge suppression for account-level deltas; full UI regression pending. |
| 42 | Competition display | Dark end zone and independent capture controls; production visual parity pending. |
| 43 | Themes and wall | Indexed UC gallery and EDIT assets, imported theme bars; exact register association only when source supplies IDs. |
| 44 | Launches/register | Full-register controls retained; time-scaled timeline shared across competitors; register thumbnails linked only by verified source IDs. UC gallery index has no IDs, so its images remain in the gallery rather than guessed row associations. |

## Known incomplete requirements / risks

- Global import state registry (not supplied / supplied not loaded / failed / approval pending) and operator-facing audit UI are incomplete; logs and report provide partial coverage.
- No production MongoDB integration, API endpoint smoke test, browser interaction, responsive layout, or full TypeScript typecheck completed. Test code has been added, not successfully executed.
- October Creative uses a separate verified aggregate panel rather than merging unlike aggregate and post-level history. All historical spark bars and delta formatting are not fully redesigned in that panel. Some source facts are shown as text notes rather than separate KPI cards.
- Source values/labels in the supplied presentation and workbook supersede prior requests; where the latest workbook is silent, data is not invented. Existing GA4 item-level discrepancies remain subject to prior audit.
- Actual monthly Rivoli Google/both Meta account spend, October ad performance, campaign metadata/short names/thumbnails, UC approved Top 3 thumbnails and outstanding prose, completed Souqs Top3/full September, UC comments still await delivery. Other existing missing dependencies remain as before.
- Shared design canvas not supplied, so exact design tokens and pixel parity cannot be certified.
- Future gallery assets must be deployed with the server; build filesystem should retain the asset directory. A persistent asset store is needed for uploads that must survive separate instances/deployments.
- The existing API for manual Media uploads uses MongoDB transactions, which require a replica set (Atlas works). The manifest import uses immutable chunks and a pointer rather than multi-document transactions.

## Build and tests attempted in the original 26 November release (historical)

| Command / check | Actual result |
|---|---|
| npm ci --offline | Failed: dependency not cached (zod 4.6.5). |
| npm ci | Failed: npm exit handler never called; incomplete node_modules. |
| npm run build --workspace server | Blocked: missing dependency type definitions, TS2688. |
| npm run build --workspace client | Blocked: missing dependency type definitions, TS2688. |
| npm test | Blocked: vitest not installed. |
| npm run lint | Blocked: eslint not installed. |
| TypeScript transpileModule syntax | 137 files, zero syntax errors (not semantic typecheck). |
| Python source check | Passed; see output in this directory. |
| MongoDB import/restart | Not run; no verified database connection. |
| Browser/Render | Not run. |

New regression tests: `server/tests/nov26-imports.test.ts`; updated `consumer-reads-api.test.ts` to reflect backfilled months. Older static verification scripts have not been certified against this revision and may still assert superseded behavior.

## Deploy / run

From repository root, with Node 22 and valid network/dependency access:

1. `npm ci`
2. Configure `server/.env` from `server/.env.example` with actual `MONGODB_URI` and `CLIENT_ORIGIN`. Configure frontend API URL as before.
3. `npm run build --workspace server` and `npm run build --workspace client`.
4. `npm run import:data --workspace server` (must successfully publish a manifest before API startup).
5. `npm test` and `npm run lint`; resolve any failures before deploying.
6. `npm run dev` locally or `npm run start --workspace server` for production.

Render backend root directory: repository root. Build command: `npm ci && npm run build --workspace server`. Run the explicit import with the same MongoDB URI from a trusted machine or a Render pre-deploy command before starting the new API; the packaged gallery assets should exist on the service filesystem. Start command: `npm run start --workspace server`. Frontend build: `npm ci && npm run build --workspace client`; publish directory `client/dist`. Do not deploy the build before the full compilation succeeds. For a new source delivery, retain existing historical workbooks, run the importer and restart the API. No Docker required.
