# Proposal

## Why

People need a reliable way to take the current pantry inventory outside the app and identify what needs replenishment. A PDF report makes the existing filtered, permission-aware pantry view practical to print or share within the household.

## What Changes

- Add an export action to the pantry page with complete inventory and replenishment report options.
- Generate reports from the same items visible under the currently applied search, category, type, responsibility, expiration, and personal/household context.
- Group items by category and show quantity, unit, type, responsible person, expiration, and stock status; the replenishment report also shows minimum stock and suggested quantity where valid.
- Provide progress and error feedback, prevent duplicate exports, and create readable, paginated A4 PDFs with household identity, generation timestamp, and descriptive filenames.
- Preserve existing access controls and prevent exports from revealing other residents' private items.

## Capabilities

### New Capabilities
- `pantry-export`: Export filtered pantry items as complete inventory or replenishment PDF reports while preserving pantry visibility and stock rules.

### Modified Capabilities

None.

## Impact

- Frontend pantry page, pantry item presentation/utilities, and existing PDF generation conventions in the finance page.
- Existing pantry API data and access rules; no endpoint or Prisma model change is expected unless investigation during implementation demonstrates a server-side authorization gap requiring one.
- PDF generation dependency choice will be documented in the design; `jspdf` is already present in the frontend.
