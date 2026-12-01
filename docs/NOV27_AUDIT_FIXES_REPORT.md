# Bizcom Engine | 27 November audit-fix release candidate

## Scope and result
Updated the Nov27 Creative Layout Fixed archive using the 25 deep-audit findings, retaining the existing workspaces, MongoDB snapshot mechanism, approved sources, and CSS fixes. This is a source-level release candidate, not a certified production build or a claim that every feedback requirement is finished. No client data or approvals were invented.

## Finding-by-finding disposition
Status `Changed` means implementation changed and is not an end-to-end acceptance result. `Partial` means remaining work is known.

| ID | Status | Changes / outstanding work |
|---|---|---|
| F01 | Changed | Separate unfiltered yearly history from selected KPI history. Full filter-switch browser test remains. |
| F02 | Changed | Blended CAC requires complete verified spend, no scope filter and positive first-time purchasers; targeted coverage fixture passes. |
| F03 | Changed | Revenue coverage uses explicit complete-spend flag instead of warning text. Missing or partial coverage fails closed. |
| F04 | Changed | Uploaded campaign values and objective take precedence; old rows fill missing metadata only, not metrics or calculation basis. Targeted precedence fixture passes. |
| F05 | Changed | Repository includes paid, organic and campaign periods; period parser and merge scopes updated. MongoDB upload/replace transaction remains untested. Uploads replace the relevant platform/period scope, not individual accounts; import all required account rows together. |
| F06 | Partial | Optional shared password login, signed short-lived session tokens, import-key protection in production. Mock middleware checks pass. Shared password is not tenant RBAC; password gate must be configured for private deployment. |
| F07 | Partial | Added explicit linked-card aliases for GA4, Creative and archive groups. Full card-level placement and independent per-section cap not exhaustively verified. |
| F08 | Changed | Retains signed and unsigned rows privately, including provenance and sign-off fields. Public projection excludes unsigned records and private metadata. Actual source-cell fixture passes. |
| F09 | Changed | Recurring Union Coop verified-month workbook discovery, month options, separate aggregate, scoped bands and labelled cross-platform Top Content. Future workbook compatibility requires matching schema. |
| F10 | Partial | Added comparable two-point change and spark displays plus approved thumbnail binding. Full eight-period cross-workbook series, band thumbnail walls and outstanding signed prose are not complete. |
| F11 | Changed | Recurring Souqs Top3 files, completed signed records, date validation and approved thumbnail binding in importer and renderer. Blank template correctly returns no rows; actual filled workbook still missing. |
| F12 | Partial | Souqs grouped in brand selector and legacy IDs preserved; not a complete parent-client database or authorization hierarchy. |
| F13 | Partial | Archive highlights mapped to format/audience table groups. Some groups can repeat a highlight; non-additive columns must not be treated as shares. |
| F14 | Changed | Capture register retains cluster count, tri-state new/survivor/unknown and nullable captured start date. Legacy display field remains for compatibility. |
| F15 | Changed | Dated indexed gallery discovery and general EDIT capture route, retaining existing exact-format parser. Future captures and actual asset serving untested. |
| F16 | Partial | Capture date/channel/competitor text scoping tightened. Source does not provide dedicated competitor/date fields for every highlight; text-based matching is not a substitute for explicit scope metadata. |
| F17 | Changed | Readable-ID counts, new and surviving counts surfaced separately. Full delta workbook semantics not exhaustively tested. |
| F18 | Changed | Register columns and channel chips extended. No fabricated Library ID/image links; gallery without identifiers remains independently displayed. |
| F19 | Partial | Typed awaiting states and dynamic Media coverage. Global persisted per-source/period import status, validation reports and operator UI remain incomplete. |
| F20 | Changed | Removed fixed annual source dates, consolidated unknown-objective warning and retained explicit source-register toggle. |
| F21 | Partial | Prior competition captures merged into subsequent snapshots; content-based revision identity. Full normalized database, active revision/rollback UI, and historical retention across every module remain incomplete. MongoDB persistence untested. |
| F22 | Partial | Measured engine citation frequency bars. No invented thresholds for often/sometimes; needs approved definitions. |
| F23 | Changed | Zero/small baseline keeps absolute pair and suppresses invalid/exaggerated percentage. |
| F24 | Changed | GA4 current colour follows selected month instead of always latest observation. Full visual runtime verification pending. |
| F25 | Blocked | Fresh online and offline npm installation failed. Targeted source checks pass; semantic builds, Vitest, lint and E2E remain unverified. Previous audit found 6/17 legacy scripts passed; suite has not been made green and must be updated with behavioural coverage. |

## Fresh checks
See `docs/verification/NOV27_AUDIT_FIX_CHECKS.txt`. Seven isolated checks exercise transpiled source with actual workbook cells (Python openpyxl adapter rather than actual SheetJS runtime) and mocked database/HTTP boundaries. Campaign objective calculation regression passes. 142 TS/TSX syntax checks pass; syntax is not semantic compilation. Source checks confirm 27 Highlights rows (26 signed), five Union Coop platforms, AED 89,204 from four paid lines, 57/54 Carrefour/LuLu observations, 30 Google sample records, 68 EDIT Meta observations, 35 packaged gallery files, and six unsigned Souqs placeholders. These are source counts, not persisted record counts. Existing CSS fixture results are retained, not a new mounted React browser test.

Fresh offline npm ci failed ENOTCACHED for zod. Online npm ci failed with npm exit-handler error. Dependency-less compiler attempts emitted unresolved modules and cascading diagnostics; cannot certify either workspace's semantic build. Do not deploy as a tested production release without successful npm ci, both builds, npm test, lint, fresh import, API and browser checks. No compiler suppression introduced to make a build appear green.

## Setup decisions and migration
Reimport with the existing MONGODB_URI because Highlights and recurring verified-month data use changed persisted schemas. No database deletion required. Stop API, run npm ci and npm run import:data --workspace server, then start after successful import. Database upload transaction requires a replica set. Enable DASHBOARD_PASSWORD (12+ chars) and DASHBOARD_SESSION_SECRET (32+ chars) for private dashboards; production upload requires MEDIA_IMPORT_KEY (16+ chars, random 32 recommended). Configure exact CLIENT_ORIGIN and HTTPS. This is a POC shared gate, not tenant isolation. Account and Full month verified columns are a proposed completeness contract, not a claim that missing exports already contain them. The recognized account names are Google, Rivoli Group, Hour Choice; verify actual forthcoming source mapping before approving coverage. Future verified monthly workbooks use UnionCoop-<Month>-<YYYY>-Verified-Import.xlsx and the same worksheet schema, current/previous abbreviated month columns and Paid <Month>. Approved assets are bound only to a named local file under the applicable brand/period asset directory; no scraping. See source for exact file names/paths.

## Remaining external dependencies
Rivoli complete Google and both Meta account spend, October ad performance and approved campaign metadata/images, Union Coop approved creative/band images and outstanding prose, completed Souqs monthly Top3 and full September export, Union Coop customer comment types and Rivoli order-level export are still missing. The available data stays source-backed. Do not substitute historical metrics or guessed objectives.

## Larger scope not completed
Automated Windsor.ai collection, scheduled ingestion, configuration-only client onboarding, fully normalized models, versioned benchmarks/scoring, and tenant-level authentication remain outside the completed POC fixes. Exact original shared design canvas unavailable. This report supersedes older completion claims; the earlier deep audit remains the baseline for requirements.
