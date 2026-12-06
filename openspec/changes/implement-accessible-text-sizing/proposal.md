# Proposal

## Why

FullHouse currently has no way for an individual user to increase application text size for readability. Adding three synchronized, persistent size choices improves accessibility across sessions and devices while keeping the existing visual hierarchy and theme controls.

## What Changes

- Add `DEFAULT`, `LARGE`, and `EXTRA_LARGE` text size preferences, scaled to 100%, 112.5%, and 125% of the current typography.
- Provide a compact `Aa` control in the global header and a matching selector inside Settings → Preferences → General → Appearance.
- Persist the authenticated user's choice and apply it immediately across the application, with a preview in the header popover.
- Establish accessible keyboard, focus, responsive layout, error recovery, and first-render behavior for the selector and scaled interface.

## Capabilities

### New Capabilities

- `accessible-text-sizing`: User-specific text size selection, persistence, synchronized controls, and application-wide readable scaling.

### Modified Capabilities

None.

## Impact

- Backend user preference model, migration, authenticated user preference endpoint, validation, and user repository/service.
- Frontend auth/preferences state, global typography tokens/styles, header controls, and Appearance settings card.
- Backend and frontend tests for persistence, validation, synchronization, accessibility interactions, responsive layout, themes, and failure recovery.
