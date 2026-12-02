# 27 November 2026 audit-fix release candidate (latest instructions)

This update changes the persisted import format. **Reimport is required even if the November 26 database is already populated.** Do not delete your MongoDB database. Stop the server, configure `server/.env`, and run from the repository root:

```bash
npm ci
npm run import:data --workspace server
npm run build --workspace server
npm run build --workspace client
npm test
npm run lint
npm run dev
```

Use a MongoDB replica set or Atlas for transactional Media uploads. Production uploads require a separate `MEDIA_IMPORT_KEY` (at least 16 characters; use a random 32+ character secret). To enable the shared dashboard login set `DASHBOARD_PASSWORD` (12+ characters) and `DASHBOARD_SESSION_SECRET` (random 32+ characters) on the server. Configure HTTPS and the exact frontend origin. This is a shared POC gate, not per-client access control. Never embed secrets in client environment variables or commit `.env`.

For verified Media coverage, the parser recognizes explicit Account and Full month verified columns. Google, Rivoli Group and Hour Choice must all have verified complete-month rows. The pending client export format still needs reconciliation; no existing partial spend is promoted to complete.

See [audit-fix report](docs/NOV27_AUDIT_FIXES_REPORT.md) for implemented fixes, source-level checks and remaining gaps. Full dependency installation, semantic compilation and runtime acceptance are **not verified**. Older historical instructions below are preserved as documentation, not the current deployment procedure.

---

# 26 November 2026 implementation update

Important: this revision requires MongoDB and an explicit initial import. The old instructions below describing automatic spreadsheet fallback are superseded. Import/build/browser integration is not certified; see [implementation report](docs/NOV26_IMPLEMENTATION_REPORT.md).

From the repo root: `npm ci`, configure `server/.env` using `.env.example`, then `npm run import:data --workspace server`, then `npm run dev`. Use a MongoDB replica set for the existing upload transaction path. For production, run both workspace builds and tests before deploying, publish the manifest with the production URI, then start the backend. Do not commit credentials. Re-import and restart after new workbook deliveries. Approved gallery assets are bundled in server/data/competition-assets.

---

> **Spreadsheet folder reorganization (24 Nov 2026):** All 19 Excel workbooks and 61 CSV data files are now grouped by dashboard category under `spreadsheets data/`. See [`spreadsheets data/README.md`](spreadsheets%20data/README.md) for the new paths, archived copies, and missing source destinations. Existing Node/Express/npm workspace structure is unchanged.

# November 23, 2026 source update

This project now includes the approved EDIT Google Ads Transparency Center capture in `spreadsheets data/competition/rivoli/`. Select Rivoli > Competition > EDIT > Google to view the **30 logged creatives**, four sample format groups, verified payer distribution and **approximately 200 Google-reported ads** as a separate population figure. The new capture does not include ad Library IDs, exact starts, or signed Highlights.

The latest changes also correct Media objective inference, mislabeled new-customer CAC, selected-client header text, missing-period spark bars, duplicated pending Highlights and selected KPI animations. See `docs/BIZCOM_NOV23_IMPLEMENTATION_AND_ACCURACY.md`, `docs/BIZCOM_NOV23_REQUIREMENT_STATUS.md` and `docs/BIZCOM_NOV23_TEST_RESULTS.md`.

**Compilation and browser runtime are not certified:** npm dependencies could not be installed in the execution environment. Run `npm ci`, `npm test`, `npm run lint`, and `npm run build` locally before deployment.

---

# BizCom Engine Analytics

BizCom Engine Media Analytics is a source-backed monthly media reporting application for Rivoli. It imports the agreed Excel or ZIP package, validates and normalizes the data, reconciles important totals, stores imported history in MongoDB, calculates supported analytics on the server, and presents them through a responsive React dashboard.

This repository implements the **Creative, Competition, and Media tabs**. The supplied `GP-BizCom-Dashboard.html` controls the Creative and Media visual direction, while the supplied workbooks, CSV exports, and business briefs control the data definitions and analytical limits.

The application calculates paid impressions, Blended CTR, and directional platform, campaign, Segment, and Brand ROAS from the available sheet data. Brand ROAS uses exact Brand data, then mapped Segment, then overall-period fallback; Segment ROAS uses exact Segment then overall-period fallback. ROAS is not presented as verified paid attribution. The application does not fabricate new-customer CAC, traffic quality, plan adherence, or an official Media score when the required inputs are absent.


## Creative brand selection and source availability (24 November 2026)

The Creative brand dropdown now includes the **source-labelled** Souq Al Bahar and Souq Al Jubair accounts, with their available daily account metrics. Pocari Sweat automatically selects **All months** and opens **Paid Meta**, because its five supplied detail records cover a whole export rather than a monthly organic feed. Souq Al Haraj and Souq Al Jubail are awaiting exact-brand exports; existing files labelled Bahar/Jubair are not reassigned without approved identity confirmation. Run `npm run verify:creative-brands` to validate the selection contract. See [Creative source fix](docs/CREATIVE_BRAND_DATA_REPAIR_2026-11-24.md).

## GEO (Generative Engine Optimization)

The application now has a standalone [GEO dashboard](docs/GEO_DASHBOARD_IMPLEMENTATION.md) at `/geo`, populated at runtime from the approved Union Coop CLEO workbook in `spreadsheets data/search/union-coop/`. This unscored page shows AI voice, topic shares, citation positions, visibility funnel, tracked market questions and search language. Start the server with `npm run dev` and open `http://localhost:5173/geo`. Only Union Coop is available until further approved brand imports arrive.

## Documentation

- [Creative, Competition, and Media implementation guide](BIZCOM_TABS_IMPLEMENTATION.md)
- [Implementation and data flow](docs/documentation/MEDIA_IMPLEMENTATION_FLOW.md)
- [Formulas, spreadsheet sources, and accuracy](docs/documentation/MEDIA_FORMULAS_AND_SOURCES.md)
- [Media UI labels, data sources, and formulas](docs/documentation/MEDIA_UI_LABELS_DATA_SOURCES.md)
- [Creative UI labels, data sources, and formulas](docs/documentation/CREATIVE_UI_LABELS_DATA_AND_FORMULAS.md)
- [Creative tab implementation and monthly workflow](docs/documentation/CREATIVE_TAB_IMPLEMENTATION.md)
- [Monthly data update and import](docs/documentation/MEDIA_MONTHLY_IMPORT.md)
- [API list and request flow](docs/documentation/MEDIA_API.md)
- [Detailed technical reference](docs/documentation/MEDIA_IMPLEMENTATION.md)
- [Client application guide](client/README.md)
- [Server and API guide](server/README.md)
- [Original implementation specification](docs/prompt.md)

## What the Media page shows

The selected year, month, Segment, and Brand control every section on the page. `All Segments` and `All Brands` are the defaults. Selecting a Segment limits the Brand list to values available inside that Segment. Each Segment and Brand option shows its calculated ROAS and labels Segment or Overall fallback when exact paid-spend coverage is unavailable.

- Overview cards show Blended ROAS, Blended CAC, Blended CTR, and platform conversions.
- The platform table compares Google Ads and Meta Ads.
- Campaign ROAS shows campaigns with spend above AED 300.
- Campaign Detail provides separate Meta and Google tabs.
- The score table explains the three reference benchmark scores.
- Attribution notes explain why platform claims and site purchases can be different.
- Additional APIs provide brand, segment, funnel, reconciliation, and organic results.

Every displayed number comes from a spreadsheet field or a server formula documented in [Formulas, spreadsheet sources, and accuracy](docs/documentation/MEDIA_FORMULAS_AND_SOURCES.md).

## What the Creative page shows

The selected Year, Month, and Brand control the Creative page. Union Coop has post-level Instagram data; Souq Al Bahar and Souq Al Jubair currently show an informative unavailable state because their exports contain account totals rather than individual posts.

- Organic and Paid subtabs preserve the reference layout.
- Eligible Posts and Reels are ranked by active engagement rate.
- Organic metrics use reach, views, shares, saves, comments, and available watch time from the selected canonical CSV export.
- Pocari Sweat has five paid Meta detail records for the whole 1 January to 1 October 2026 export. Paid CTR, reach, impressions, spend rankings, and partial detail are available under `All months`; missing earned-action, ThruPlay, and Google Shopping inputs remain `N/A`.
- September is labelled as a partial source period.
- Reference scoring uses the unchanged HTML formulas by default and can be hidden with `CREATIVE_SCORING_MODE=disabled`.

The full source mapping, duplicate rule, formulas, APIs, and monthly update process are documented in [Creative tab implementation and monthly workflow](docs/documentation/CREATIVE_TAB_IMPLEMENTATION.md).

## Architecture

```text
Monthly Excel or ZIP package
            |
            v
Express upload API and Multer
            |
            v
Workbook detection and SheetJS parsing
            |
            v
Schema validation and period normalization
            |
            v
Source reconciliation and duplicate checks
            |
            v
MongoDB normalized records and import batches
            |
            v
Server calculation and aggregation services
            |
            v
Versioned REST APIs
            |
            v
React, TanStack Query, Recharts dashboard
```

The client and server are separate applications managed from one npm workspace.

## Technology stack

### Client

- React and TypeScript
- Vite
- Tailwind CSS plus application CSS
- React Router
- TanStack Query
- Axios
- Recharts

### Server

- Node.js, Express, and TypeScript
- MongoDB and Mongoose
- Zod
- Multer
- SheetJS
- ADM-ZIP
- Vitest and Supertest

## Project structure

```text
.
|-- client/
|   |-- src/
|   |   |-- api/
|   |   |-- features/media/
|   |   |-- layouts/
|   |   |-- pages/
|   |   |-- styles/
|   |   `-- types/
|   |-- .env.example
|   |-- package.json
|   `-- README.md
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |-- data/
|   |   |-- middleware/
|   |   |-- modules/media/
|   |   `-- utils/
|   |-- tests/
|   |-- .env.example
|   |-- package.json
|   `-- README.md
|-- docs/
|   |-- documentation/
|   |   |-- CREATIVE_UI_LABELS_DATA_AND_FORMULAS.md
|   |   |-- MEDIA_API.md
|   |   |-- MEDIA_FORMULAS_AND_SOURCES.md
|   |   |-- MEDIA_IMPLEMENTATION.md
|   |   |-- MEDIA_IMPLEMENTATION_FLOW.md
|   |   `-- MEDIA_MONTHLY_IMPORT.md
|   `-- prompt.md
|-- package.json
`-- README.md
```

## Prerequisites

- Node.js 20 or later
- npm 10 or later
- MongoDB 7 or later for persisted imports

MongoDB is required to complete uploads. The API can still start in source-backed read mode when MongoDB is unavailable; in that mode it reads the supplied files in `spreadsheets data/creative`, `spreadsheets data/competition/rivoli`, and `spreadsheets data/media/rivoli` so the dashboards remain inspectable.

## Installation

From the repository root:

```cmd
npm.cmd install
```

Create environment files:

```cmd
copy server\.env.example server\.env
copy client\.env.example client\.env
```

Default server configuration:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/bizcom-engine
CLIENT_ORIGIN=http://localhost:5173
MAX_UPLOAD_SIZE_MB=50
```

Default client configuration:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

## MongoDB setup

Start a local MongoDB instance and keep the default connection string, or set `MONGODB_URI` in `server/.env` to the intended database.

Do not commit real credentials. For a hosted database, restrict network access and use a database user with only the permissions required by this application.

## Development

Start client and server together:

```cmd
npm.cmd run dev
```

Or start them independently:

```cmd
npm.cmd run dev --workspace server
npm.cmd run dev --workspace client
```

Local URLs:

- Dashboard: `http://localhost:5173/media`
- Import screen: `http://localhost:5173/media/import`
- API health: `http://localhost:5000/api/v1/health`

## Build

```cmd
npm.cmd run build
```

This compiles the TypeScript server and creates the client production bundle.

## Testing and linting

```cmd
npm.cmd test
npm.cmd run lint
```

Run one workspace only when diagnosing a specific layer:

```cmd
npm.cmd test --workspace server
npm.cmd run build --workspace client
```

## Main API routes

All Media routes use the base path `http://localhost:5000/api/v1/media`.

| Route | Use |
| --- | --- |
| `GET /periods` | Dropdown years and months |
| `GET /overview` | Main cards and reference score |
| `GET /platforms` | Google and Meta comparison |
| `GET /campaigns` | Campaign table and ROAS chart |
| `GET /brands` | Brand performance |
| `GET /segments` | Segment performance |
| `GET /reconciliation` | Platform claims compared with site purchases |
| `GET /funnel` | Site funnel |
| `GET /organic-demand` | Organic demand |
| `POST /import` | Monthly XLSX or ZIP import |

See [API list and request flow](docs/documentation/MEDIA_API.md) for parameters, response fields, import history, and errors.

## Monthly import workflow

1. Receive the agreed monthly Excel workbooks or ZIP package.
2. Open `http://localhost:5173/media/import`.
3. Choose the `.xlsx` workbook or `.zip` package.
4. The server detects the contained workbooks and sheets.
5. Required columns, periods, numeric fields, and supported structures are validated.
6. Rows are normalized while retaining source business labels and lineage.
7. Site totals are compared with the workbook reconciliation controls.
8. Existing periods are rejected unless deliberate replacement is enabled.
9. Valid data is written in a MongoDB transaction.
10. The new period appears automatically in the dashboard filters.

## Correcting an imported month

Use **Replace existing period** only after the corrected package has been prepared. The server validates and reconciles the new data before opening the replacement transaction. It then removes the old period and inserts the replacement atomically. A failure rolls the transaction back so the database is not left half-replaced.

## Reporting behavior

- Year and month options are derived from successfully available data.
- Segment options come from the selected period. Brand options come from the selected period or selected Segment. Each option includes its directional ROAS and fallback basis.
- `All Segments` and `All Brands` are selected by default.
- Specific Segment and Brand selections are stored in the URL, for example `/media?year=2026&month=8&segment=Fashion&brand=Rivoli`. Selecting an All choice omits that dimension parameter.
- September 1-10, 2026 is stored and displayed as a partial period.
- Full-year ratios are recalculated from aggregated numerators and denominators. Monthly ratios are never averaged.
- Server code owns all authoritative business calculations.
- Zero denominators produce `null`; the client displays `N/A` instead of `NaN` or infinity.

## Important limitations

The current files support advertising spend, platform claims, reconciled site funnel and revenue, campaign classification and spend, brand and segment reporting, and organic demand.

They do not support verified paid attribution or the full approved six-component Media score. See [Unsupported metrics](docs/documentation/MEDIA_IMPLEMENTATION.md#unsupported-metrics) for the complete list and required future inputs.

## Data handling

- Source business labels are retained.
- Every normalized analytical row records its batch, source file, source sheet, source row, and normalized period where practical.
- Raw workbooks are not sent to the browser.
- The server returns aggregated dashboard data.
- Import logs contain operational events, not complete source datasets or credentials.


## Creative colour matching (5 Nov 2026)

The Creative route now uses the November 2 visual-refresh palette: graphite `#2a332f`, paper `#f4f5f3`, white cards, neutral borders, status green/red and amber for AWAITING. Styles are in `client/src/styles/creative-palette.css`, imported after the global light theme. The Creative page, embedded Meta Ad Library panel and Union Coop CLEO block use the same palette. Media and Consumer remain on their original colour scheme.

This follow-up only changes Creative presentation; it does not address the outstanding verified import dependencies or the prior incomplete npm build.

## Creative + Media + EDIT competition capture 2 (November 2026)

See [`docs/CREATIVE_MEDIA_CAPTURE2_IMPLEMENTATION.md`](docs/CREATIVE_MEDIA_CAPTURE2_IMPLEMENTATION.md) for all 41 marker statuses, source mapping, API examples, missing approved inputs and actual validation results.

The Media tab now uses five CEO slots with a November EDIT 68-ad register, historical comparison, and a real 15-image, four-row competition wall. The new workbook is in `spreadsheets data/competition/rivoli/` and the PNG assets are under `server/data/competition-assets/edit-by-ahmed-seddiqi/2026-11-03/`. Original October assets, Creative, Consumer and GEO are preserved.

Run `python tools/validate_edit_capture2.py` for a dependency-free audit, then in a machine with npm registry access run `npm ci`, `npm test`, `npm run lint`, `npm run build`, and `npm run dev`. Missing GA4 v4 and Souqs v2 imports are shown as unavailable rather than filled with estimated data.

## 12 November 2026: Media color alignment and source-accuracy review

The Media dashboard now uses the Creative/GEO graphite and paper-grey palette, with color changes scoped to `/media`. The `Net site revenue` card was corrected to **Reported site item revenue** because the current source is the reconciled Media workbook, not the missing GA4 v4 net-revenue import. The Media heading now reports **PARTIAL SOURCE COVERAGE**.

See `docs/MEDIA_CREATIVE_COLOR_AND_ACCURACY_AUDIT_2026-11-12.md` for independently checked Capture 2 figures, outstanding data dependencies and tests that could not run. This archive is **not** fully validated for deployment.

## V2 November 18 source update

The current source supports `/search?panel=ai` with the original GEO/CLEO dashboard; `/geo` redirects to AI search. Search Classic currently awaits approved source data. Media contains the November section labels and objective-aware campaign register, while `/media?client=union-coop` gives a truthful awaiting-data reference layout. Consumer has an explicit Union Coop comment-data awaiting view. Competition accepts Meta or Google channel parameters and includes a version-aware import adapter for new per-competitor register workbooks.

**Status:** Source-only candidate. Complete npm installation, build, tests, and browser validation remain pending. Read `docs/BIZCOM_ENGINE_V2_IMPLEMENTATION.md`, `docs/BIZCOM_ENGINE_V2_SOURCE_AUDIT.md`, and `docs/BIZCOM_ENGINE_V2_TEST_RESULTS.md` before deployment.

To verify the included original approved images and workbook structure without Node modules: `python scripts/verify_bizcom_sources.py`.

### November 19, 2026 Creative repair and four-document audit

The Organic Creative crash caused by unbound `client`, `year`, and `month` variables in `CreativeSlot` has been fixed. The Creative API error path and month-scoped prepared trend rendering were corrected; a route-level error boundary was added. Run `npm run verify:creative` after `npm ci` to execute the lightweight runtime contract regression. Full browser/runtime verification requires an installed node_modules tree.

A detailed gap audit of all four November 18 PDFs is available in `docs/BIZCOM_FOUR_PDF_REQUIREMENTS_AUDIT_2026-11-19.md`. Missing approved imports remain in awaiting states and are **not** treated as completed features.

## 24 Nov 2026 Media and Creative implementation

This archive uses the same `client` + `server` npm workspaces and spreadsheet source directories as the user-uploaded November 23 project. It does not add Docker or migrate the database. The source-backed November 18 Media/Creative changes and remaining missing inputs are documented in [`docs/NOV24_MEDIA_CREATIVE_IMPLEMENTATION_AND_LIMITATIONS.md`](docs/NOV24_MEDIA_CREATIVE_IMPLEMENTATION_AND_LIMITATIONS.md).

Static contract check: `npm run verify:media-creative`. Existing Creative check: `npm run verify:creative`.


## 24 Nov Competition & visual update (existing structure preserved)
See `docs/COMPETITION_VISUAL_NOV24_REQUIREMENTS_AND_SOURCE_AUDIT.md`. This release preserves the existing React/Express workspaces and spreadsheet-based source imports; no Docker or database migration is introduced.

## 24 November approved source import update

The eight workbooks/assets in `Bizcom-Engine-Imports-All-24Nov2026.zip` have been merged into the existing categorized spreadsheet directories. No new infrastructure or deployment structure is required. Rivoli GA4 v4 adds complete September/October channel and first-time-purchaser values. Both 1 Oct and 18 Nov Union Coop competitor captures are included, with missing Library IDs kept separate from genuine IDs.

Run `npm run verify:nov24-imports` to confirm all eight files are present and `npm run verify:spreadsheets` to verify original source-file provenance. Detailed import figures, editorial restrictions, and the outstanding approved-data dependencies are in `docs/NOV24_ALL_IMPORTS_INTEGRATION.md`.


## Final stepwise delivery

See [the November 18 implementation and test audit](docs/STEPWISE_FINAL_IMPLEMENTATION.md). All eight files from the final imports upload are already integrated and checksum-matched. For spreadsheet-only operation leave `MONGODB_URI` unset.

## Latest Media reference update
See `docs/MEDIA_CHANNELS_CAMPAIGNS_REFERENCE_UPDATE.md`. Media has a separate Union Coop reference view and defaults to Rivoli. Missing approved sources remain awaiting.


### Campaign objectives and approved creative metadata

Run `npm run verify:campaign-objectives` for targeted calculation regression checks. See [campaign objective and metadata report](docs/CAMPAIGN_OBJECTIVES_AND_CREATIVE_METADATA.md) for available source classifications, result denominators, and the exact optional metadata columns and thumbnail location.

### Creative brands and Union Coop Media reference

`npm run verify:brand-reference` runs the actual CSV parser and account aggregation checks. Creative Account / content exposes supplied source metrics for Bahar, Jubair and Pocari; Pocari Paid remains separate. Haraj and Jubail await identity-matched data. Union Coop Media is available via the Media client selector and has the four-section reference layout, with spend and reach awaiting their imports. See `docs/CREATIVE_BRANDS_UNION_COOP_MEDIA_UPDATE.md` for scope and limitations.

### 27 November visual follow-up

Contrast and responsive Creative filters were corrected; selected CSS surfaces passed browser fixture checks. The feedback audit is in `docs/NOV27_IMPLEMENTATION_REPORT.md`. No MongoDB schema or import workflow changed; if your existing database already contains the November manifest, no reimport is needed for this visual-only release. For a new database run `npm run import:data --workspace server` before starting. Full production compilation still requires verification with installed dependencies.

## Latest PPT corrections (27 November)
See `docs/NOV27_PPT_REMAINING_FIXES.md` for the updated implementation, supported optional import fields, test results and remaining limitations. Reimport data before running this release.

### 1 December actionable PPT update

Reimport the datasets after installing this version (new source inventory and gallery-to-register bindings):

```bash
npm ci
npm run import:data --workspace server
npm run dev
```

See `docs/DEC01_ACTIONABLE_PPT_FIXES.md` for scope, verification and remaining limitations. The import-status endpoint reports the last published import snapshot; it is not a live delivery inbox.
