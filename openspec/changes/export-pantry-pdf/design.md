# Design

## Context

The pantry page loads authorized household items through the existing pantry API and derives `filteredItems` from the active search, category, expiration, responsible-person, type tab, expired-item preference, and personal context. The shared table currently renders the supplied full array and does not paginate. Stock-low classification is defined by `itemIsLow`: a configured minimum exists and current quantity is less than or equal to it. The finance page already creates client-side PDFs with `jspdf`, which is a project dependency.

See proposal.md and `specs/pantry-export/spec.md` for motivation and required behavior.

## Goals / Non-Goals

**Goals:**
- Add export actions to the pantry page and produce reports from its authorized `filteredItems` data.
- Reuse existing PDF dependency, formatting utilities, and app visual conventions.
- Make long reports paginate cleanly and account for all matching results if table pagination is introduced.

**Non-Goals:**
- Add a report API, change existing pantry endpoints, alter authorization semantics, or modify Prisma models.
- Export movement history or data that is not currently available to the authorized pantry page.

## Decisions

- **Generate PDFs in the frontend with existing `jspdf`.** The report is a presentation of data already loaded for the authorized view; client generation avoids a new endpoint, duplicate server-side filtering logic, and an additional dependency. Server generation would only be justified if requirements later include data unavailable to the authorized client view.
- **Pass the page’s derived `filteredItems` into a dedicated report builder.** This makes current filters and personal context the source of truth. Keep export input independent from table rendering so future table pagination cannot truncate report data; if data pagination is added, export must receive the complete filtered result set or fetch all authorized matches.
- **Reuse pantry stock rules and add an explicit exhausted state.** Low stock follows `itemIsLow`; exhausted means quantity is zero. Replenishment includes either state, even when no minimum is set for an exhausted item. Suggested replenishment is `minimumQuantity - quantity` when a non-null minimum is configured and the difference is positive.
- **Keep the existing residence API as the authorization boundary.** Export only items returned to and visible in the current context; do not accept arbitrary IDs or fetch additional household data solely for PDF generation. Keep residence name only when available from the selected authorized residence context.
- **Use a small report choice menu/dialog and local busy/error state.** Disable the export choices and trigger during generation, then restore them on completion or failure and expose errors through the page’s accessible feedback pattern.
- **Use text/table layout primitives from `jspdf` with explicit page-break handling.** Repeat column headings for each category/table continuation, reserve room for header and footer, and include a page number on each page. Avoid rasterizing the UI, which is less accessible and produces less reliable pagination.

## Risks / Trade-offs

- [Client-side PDF rendering may be slow for very large inventories] → Generate from the already-loaded result set, prevent duplicate work, and validate multi-page output; consider server generation only if real usage demonstrates a need.
- [Client and server visibility rules could diverge] → Do not broaden the loaded dataset or implement new client-side authorization; consume only the existing authorized API response and active context filters.
- [Fonts may not render every localized character identically] → Follow the existing `jspdf` report conventions and inspect Portuguese labels and filenames in generated output.

## Migration Plan

No data migration or API rollout is required. Deploy as a frontend-only feature. Rollback consists of reverting the export UI and report builder; existing pantry behavior and stored data remain unchanged.
