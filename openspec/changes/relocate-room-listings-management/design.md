# Design

## Context

`/settings?section=members` currently loads the active residence, exposes publication to eligible managers, and renders `HouseRoomListings`. That component already loads `/rooms/listings/house`, renders cards, preview, edit and interests dialogs, and confirms permanent deletion. `RoomListingDialog` contains the shared create/edit form and upload behavior. The house listing response includes `autorNome`, `canManage` and a nullable pending interest count; the backend masks address and contact for non-authors. `AppShell` derives the active navigation section from route prefixes. Notification links still target the settings section.

## Goals / Non-Goals

**Goals:**

- Move residence loading and listing management to a private `/listings` page and keep one implementation of listing behavior.
- Add the requested filters using the already loaded house listing data and existing status/author signals.
- Keep `/settings?section=members` focused on members, invitations and permissions, and preserve notification destinations.

**Non-Goals:**

- Change the room listing data model, backend routes, authorization rules, negotiation behavior, or photo storage.
- Change the public room discovery and negotiation pages.
- Redesign global navigation or introduce new visual dependencies.

## Decisions

1. **Move the existing management component to the new page and extract shared behavior only where needed.** The new route will follow the private App Router structure and resolve the active residence using the same authenticated residence lookup and membership-change event used by settings. `HouseRoomListings` will become the page's management surface (or be split into focused child components while retaining a single implementation); `RoomListingDialog` and the existing API client remain the source for create/edit, upload, detail and interest operations. This avoids duplicating a mature flow. The page shell owns the title, subtitle, refresh and create controls; the management surface owns the data and selected filter.

2. **Filter the house response locally.** `GET /rooms/listings/house?casaId=...` already returns open and closed records with status, `canManage` and permitted pending counts. “Ativos” maps to `ABERTO`, “Fechados” to `FECHADO`, and “Meus anúncios” to `canManage`; “Todos” keeps the response intact. A new endpoint or client-side user ID comparison is unnecessary. Keep the current create eligibility and `canUpload` condition from settings, per-item actions gated by `canManage`, and backend authorization as final enforcement.

3. **Keep the navigation item scoped to an active residence.** Add the `listings` sidebar section with `BedDouble`, place it between Meetings and Settings for the resident navigation, and map `/listings` in `AppShell`. Keep the existing public `/rooms` route and its current visibility behavior. The listings page handles missing residence and API failure explicitly rather than falling back to public search.

4. **Preserve notification deep links through the new route and a legacy redirect.** Update the notification link builder to `/listings?listingId=...`; the page will open the existing interests view for a requested listing when authorized. Requests still arriving at `/settings?section=members&listingId=...` will redirect to the new URL, while ordinary settings navigation remains unchanged.

5. **Remove only listing-specific state and rendering from SettingsPage.** Keep the member table, invitation and permission logic intact. Remove the listing button, section, dialog state and listing-only refresh plumbing after the new page is wired. The settings member tests will guard against collateral changes.

6. **Use existing design tokens and responsive layout patterns.** Reuse the existing `RoomListingCard`, `Button`, dialogs, loading placeholder and colors. Use a two-column grid where space permits and a single column on narrow screens; allow the filter controls to wrap or scroll without forcing page-wide horizontal overflow. The referenced image was not included in the available attachment, so use the supplied written visual guidance and existing FullHouse UI as the current reference.

## Risks / Trade-offs

- **Moving listing ownership and modal state can break focus restoration or deep-link behavior** → Keep dialog triggers and route query handling in one page-level flow; cover opening, closing, legacy redirect and notification paths in tests.
- **A user may lose or change residence access while the page is open** → Key/rescope the listing view to the authenticated user, active residence and membership; rely on the existing API checks and display request failures without leaking prior data.
- **Permanent deletion also removes interest and conversation history** → Preserve the existing explicit confirmation copy and existing permanent-delete endpoint; test cancel and confirmed outcomes.
- **The visual reference image is unavailable in this request's attachment** → Follow the described design and current tokens; revisit only if the user provides the image before implementation.

## Migration Plan

1. Add the private `/listings` route and wire the existing listing management flow to it.
2. Add navigation and notification links, including a redirect for old settings deep links.
3. Remove the embedded listing section and create button from Settings → Moradores while retaining the member management UI.
4. Run the relevant frontend checks and tests; no database migration or backend deployment is expected.

Rollback consists of restoring the settings entry point and old notification URL handling; no persisted data changes are part of this change.
