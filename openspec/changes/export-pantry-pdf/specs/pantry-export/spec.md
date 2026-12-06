# Spec Delta

## Purpose

Enable residents to download clear PDF reports of the pantry items they can currently see, including a focused report for replenishment needs.

## ADDED Requirements

### Requirement: Export reports from the visible filtered pantry results
The system SHALL offer complete pantry and replenishment PDF reports using exactly the full set of items represented by the active pantry context and filters. Exporting SHALL include all matching items even if the on-screen table is paginated.

#### Scenario: Export complete filtered results
- **WHEN** a resident selects the complete report while search, category, type, responsibility, expiration, or personal context filters are active
- **THEN** the PDF contains every item matching those filters and no non-matching item

#### Scenario: Export results across table pages
- **WHEN** the matching pantry result set spans multiple table pages
- **THEN** the PDF includes all matching items, not only the currently displayed page

### Requirement: Complete report content and organization
The system SHALL generate an A4 PDF grouped by category, with each item’s name, quantity and unit, type, responsible person, expiration when available, and a clear low-stock or exhausted status when applicable. The document SHALL identify the report type, generation date and time, page numbers, and household name when the active context and permissions allow it.

#### Scenario: Generate a non-empty complete report
- **WHEN** the resident exports a complete report with matching items
- **THEN** the PDF is legible, grouped by category, and includes the required item and report metadata without clipped or overlapping content

#### Scenario: Generate a complete report with no results
- **WHEN** no items match the current filters
- **THEN** the PDF states that there are no matching pantry items

### Requirement: Replenishment report classification and quantities
The system SHALL include only matching items that are exhausted or have a configured minimum quantity greater than or equal to their current quantity. It SHALL distinguish exhausted from low stock, show current and configured minimum quantities when available, and calculate a suggested quantity to reach the minimum only when the minimum is configured and comparable in the item’s own unit.

#### Scenario: Include exhausted item without minimum
- **WHEN** a matching item has zero quantity and no minimum quantity configured
- **THEN** the replenishment report includes it as exhausted and omits a suggested quantity

#### Scenario: Include low-stock item with minimum
- **WHEN** a matching item has a positive quantity less than or equal to its configured minimum
- **THEN** the report includes current quantity, minimum quantity, and their difference as the suggested replenishment quantity

#### Scenario: No replenishment items
- **WHEN** no matching item is exhausted or at/below its configured minimum
- **THEN** the generated PDF clearly states that there are no items to replenish

### Requirement: Preserve pantry privacy and authorization
The system SHALL only export pantry items the resident is authorized to view in the active household or personal context. It SHALL never include another resident’s private items, and export failure SHALL not expose item data beyond the existing authorized pantry view.

#### Scenario: Export with private items hidden
- **WHEN** the current resident exports a report from a household view
- **THEN** items hidden by the existing pantry authorization rules are absent from the PDF

#### Scenario: Export personal context
- **WHEN** the resident exports while personal context is active
- **THEN** the report contains only items visible in that personal context

### Requirement: Export interaction feedback
The system SHALL provide the two report choices, indicate that generation is in progress, prevent duplicate export requests while busy, and communicate generation errors in an accessible manner.

#### Scenario: Prevent duplicate export
- **WHEN** a report is being generated
- **THEN** further export actions are disabled until generation succeeds or fails

#### Scenario: Generation error
- **WHEN** report generation fails
- **THEN** the resident receives an accessible error message and can retry after the operation ends
