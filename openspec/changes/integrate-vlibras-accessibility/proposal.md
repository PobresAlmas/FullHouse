# Proposal

## Why

FullHouse currently offers text-size, theme, and keyboard-accessibility support, but no access to automatic Libras translation. Adding the official VLibras Widget gives users a way to request sign-language translation across public and authenticated pages while retaining the application's existing accessibility controls.

## What Changes

- Load the official VLibras Widget once from the shared root layout, using a browser-only, non-blocking Next.js script strategy and its automatic initialization.
- Keep the official floating button and avatar interface available across App Router navigation, with graceful behavior if the external service fails.
- Verify placement, keyboard focus, responsive behavior, text scaling, themes, menus, and modals; document external-service and privacy limitations.
- Add focused automated coverage and manual browser checks for behavior that depends on the external avatar service.

## Capabilities

### New Capabilities

- `libras-accessibility`: Provide an official, shared VLibras Widget for user-requested Portuguese-to-Libras translation across public and authenticated FullHouse pages.

### Modified Capabilities

None.

## Impact

- Frontend root layout and its tests; no backend, database, or dependency changes are expected.
- The official script at `https://vlibras.gov.br/app/vlibras-plugin.js` and widget assets loaded from VLibras infrastructure. The current official guide (Widget 7.0.0) says loading that script is sufficient and initializes automatically; do not add a second constructor call without evidence it is needed.
- No CSP was found in the inspected frontend configuration. If CSP is introduced or discovered during implementation, allow only the origins shown to be necessary by current documentation and real browser network inspection; do not weaken policy globally.
- Translation is an explicit user action involving selected page text and a third-party service. The currently served widget module also references VLibras translation/dictionary services, jsDelivr, and PostHog telemetry (with autocapture and automatic pageview capture disabled in the inspected configuration). Users should avoid submitting sensitive private content to the external service; widget availability, telemetry behavior, and translation quality depend on VLibras.
