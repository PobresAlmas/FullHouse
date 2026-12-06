# Tasks

## 1. Report data and stock rules

- [x] 1.1 Add report-selection and replenishment classification helpers using the existing `itemIsLow` rule plus explicit exhausted handling; add unit tests for zero stock, minimum thresholds, suggested quantities, and unaffected items.
- [x] 1.2 Add report builder functions that group all supplied filtered items by category and represent complete and replenishment report rows; add tests for empty, small, and multi-page sized input sets.

## 2. PDF generation and layout

- [x] 2.1 Implement A4 PDF generation with FullHouse styling, report metadata, descriptive filenames, category grouping, and required item columns; verify generated output for a small list and an empty list.
- [x] 2.2 Implement pagination with repeated table headings and page numbering; verify a large fixture spans multiple pages without clipped or overlapping content.

## 3. Pantry export interaction

- [x] 3.1 Add the "Exportar PDF" action and the complete/replenishment choices beside category management, passing the full `filteredItems` set and current authorized residence context; add UI tests proving active filters and personal context feed the export.
- [x] 3.2 Add busy, duplicate-trigger prevention, success completion, and accessible error feedback; add UI tests for disabled-in-progress and retry-after-error states.
- [x] 3.3 Add a privacy regression test proving exported source data excludes private items hidden by the existing authorized pantry response and that no additional endpoint or model change is needed.

## 4. Integration validation

- [x] 4.1 Run focused pantry and PDF tests, TypeScript, lint, and frontend build; resolve regressions introduced by this feature and record any environment limitation.
- [x] 4.2 Manually inspect generated PDFs for empty, small, and multi-page inventories, checking Portuguese text, columns, category breaks, metadata, and pagination.
