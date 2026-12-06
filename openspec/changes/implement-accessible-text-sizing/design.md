# Design

## Context

See proposal.md for motivation and specs/accessible-text-sizing/spec.md for the behavior contract. The `usuario` model already stores individual preferences such as `periodo_tarefas_home`, exposed through authenticated `/users/me/...` endpoints. `AuthProvider` loads the current user on the client. Theme choice currently lives in `ThemeProvider` and `localStorage`, and theme changes are outside this change. `AppPageHeader` owns the global order of notification bell, theme toggle, and profile control. Settings → Preferences → General renders the existing Aparência card in `PreferencesPanel`. Typography is mainly expressed through Tailwind text utilities and rem-based defaults, with some arbitrary pixel values.

## Goals / Non-Goals

**Goals:**

- Follow the existing authenticated user preference endpoint pattern and keep the value scoped to the current user.
- Share one frontend preference state between the header and settings selectors.
- Scale the existing typography centrally while preserving hierarchy and fitting layouts.
- Minimize first-paint size changes when restoring the preference.

**Non-Goals:**

- Change theme behavior, residence preferences, or Home task period behavior.
- Add a new settings card or accessibility tab.
- Scale icons and images as part of the text scale.

## Decisions

1. **Store the choice on `usuario` and expose a current-user preference endpoint.** Add a database enum with stable identifiers and a default of `DEFAULT`, then follow the controller/service/repository/DTO pattern used by `/users/me/home-task-period`. The route derives the user ID from `JwtAuthGuard` and `CurrentUser`; validation accepts only the enum. This keeps the setting individual, cross-device, and isolated. A general JSON preferences table would be less aligned with the current schema and typed validation.

2. **Keep preference state in one frontend provider integrated with authentication.** Load and save through the current-user API, expose the selection to both controls, update optimistically, and roll back to the last persisted value on failure. Emit state through the provider rather than adding a second event-based store. A user-keyed local cache may bootstrap the most recent value before the API responds, then reconcile to the server value; the server remains authoritative across devices. Keep cache keys scoped by user ID to prevent cross-account leakage.

3. **Scale the Tailwind typography tokens through a root CSS scale variable.** Use a single scale value for the three levels and apply it to the text size tokens that back the project's Tailwind text utilities, preserving relative hierarchy. Audit fixed pixel typography and custom components; adapt only those text styles that bypass the shared tokens. Keep layout dimensions in their existing units unless growth causes a specific clipping or overlap, then make the smallest responsive adjustment. This is more consistent than changing only body font size or manually increasing selected components.

4. **Build the header selector as a keyboard-accessible radio popover and reuse a selector in settings.** Keep the `Aa` trigger between the notification bell and theme toggle. Use radio semantics, visible focus, outside-click and Escape dismissal, focus restoration on close, and the specified preview. In settings, keep controls inside Aparência below Tema and follow the soft selected treatment already used for the selected theme option, not the primary button fill.

5. **Bootstrap only from a user-scoped cached value, then reconcile with the API.** The app currently obtains the authenticated user and preferences client-side, so the server cannot reliably render the account preference on the first request. Apply a cached value as early as the existing client architecture permits and replace it with the persisted server value after authentication; document this first-session/cross-device limitation if a brief default state cannot be avoided without server-side auth changes.

## Risks / Trade-offs

- [Risk] Tailwind arbitrary pixel text and component-specific inline styles may not respond to the scale → audit text-size overrides and convert only necessary text to the shared scale tokens.
- [Risk] Larger text can overflow fixed-height controls or dense layouts → verify core pages, dialogs, tables, and narrow viewports at all sizes and adjust affected containers responsively.
- [Risk] The first session or a different device has no local cache while auth is client-loaded → reconcile from the account API as soon as available and avoid delaying or blocking navigation.
- [Risk] A preference write can fail after optimistic display → retain the previous saved value, restore it on error, and show concise feedback.

## Migration Plan

1. Add the enum and non-null user column with `DEFAULT` as the database default so existing users remain at current size.
2. Deploy the authenticated read/write endpoint and frontend support.
3. If rollback is required, revert application support and migration only through the project's normal migration rollback/recovery process; the added defaulted column does not alter existing profile or residence data.

