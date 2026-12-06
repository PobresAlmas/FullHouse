# Design

## Context

See `proposal.md` for the motivation and `specs/expense-subgroup-management/spec.md` for the observable requirements.

The frontend already has `getAllExpenseSubgroups`, `getExpenseHomes`, `getExpenseHomeMembers`, `getExpenses`, and subgroup create/update calls in `web/features/expenses/api/expenses.api.ts`. The Finance page currently owns subgroup create/edit/list modals; subgroup selection is also used by expense forms and must remain. The backend protects subgroup creation/update with residence membership and create/edit checks. The Prisma `subgrupo` model has `excluido_em` but no description column; subgroup updates require at least one unique active residence participant. No subgroup delete or single-member endpoint exists.

## Goals / Non-Goals

**Goals:**

- Add a dedicated page using the existing application shell, sidebar, typography, colors, and compact card patterns shown in the approved image.
- Reuse subgroup, home-member, and expense APIs for the overview and normal management operations.
- Add only the backend/API behavior missing for authorized soft deletion, without a schema migration.
- Keep subgroup operations scoped to active residences and existing authorization rules.

**Non-Goals:**

- Rebuild expense creation, finance reporting, allocation, reminders, or proofs.
- Add subgroup descriptions or alter Prisma data fields; the current model has no such value to display.
- Physically delete subgroup, participant, or expense records.
- Introduce a new permission model or upload/dependency infrastructure.

## Decisions

1. **Use a dedicated route within the existing private app shell.** Add `/subgroups`, register it in `AppShell` route metadata, and add `subgroups` to `AppSection` and the implemented sidebar sections between Financeiro and Insights. The app's existing residence availability behavior controls whether the entry is usable. This follows current routes instead of creating a parallel layout.

2. **Build the view from existing residence data and APIs.** Load available homes, all visible subgroups, and household expenses through the existing API client. Derive distinct linked expense count, participating resident count, and per-group counts/totals from those responses; deduplicate expenses by expense ID and residents by participation ID. Use home IDs already present on subgroup/expense objects to avoid cross-residence joins. Keep each selected group in client state so selecting a row updates details without navigating or reloading the page.

3. **Extract or reuse the existing subgroup create/edit flow.** Keep `SubgroupModal` and its current validation for creating and editing. Move its entry point to the new page and remove subgroup create/list modal entry points from Finance. Preserve subgroup options in the expense form and all finance calculations and dashboard sections. Keep authorization checks aligned with current residence policy and the API's `canEdit` values.

4. **Represent member add/remove as subgroup updates.** Use `getExpenseHomeMembers(homeId)` and filter out current `memberIds`. Submit the existing update operation with the complete, deduplicated member ID list, preserving name and home ID. This reuses backend validation and its existing minimum-one-participant invariant. Ask for confirmation before removing a member; do not issue an update until the user confirms. Disable dialog actions while pending, return focus to the triggering control, and show errors without changing the last loaded details.

5. **Add a guarded soft-delete operation for subgroups.** Add `DELETE /expenses/subgroups/:id`, a service method that verifies the active residence and the same create/edit authorization used for subgroup management, and repository logic that sets `excluido_em`. The API must not delete expenses, memberships, or history. Reuse the existing `excluido_em` column, so no Prisma migration is expected. Remove the deleted group from active list/assignment responses and refresh the page after success. A frontend confirmation dialog prevents accidental deletion.

6. **Do not persist a subgroup description.** Display a description only if a future API response contains one; the present schema and endpoints have no description. Adding a field would expand the requested reorganization and require a migration without a stated need.

7. **Keep Finance behavior isolated.** Limit Finance changes to removal of subgroup-management buttons/modals and state that are no longer used. Retain subgroup list fetching needed for expense forms, expense-linked subgroup names, and all other finance UI and logic.

## Risks / Trade-offs

- **Overview values are derived from APIs that may return broad household datasets** → Filter every aggregate by the subgroup's residence and linked subgroup ID; deduplicate expenses and participants before counting.
- **The existing subgroup update contract replaces the full membership list** → Build the list from the latest subgroup response, disable concurrent edits, and preserve the server's minimum-one-member validation.
- **The existing `canEdit` field may represent subgroup creator rights more narrowly than residence manager rights** → Reuse the same UI and service checks as current subgroup edit behavior; do not infer permissions solely from client-side role labels.
- **Soft-deleted groups may still be referenced by historical expenses** → Keep foreign-key records intact and filter only active subgroup discovery/selection; verify historical Finance rows continue to render.
- **The UI reference includes descriptions but the model does not** → Omit the description region for current records and do not create placeholder text or a schema change.

## Migration Plan

1. Implement the frontend route and page using existing subgroup and expense APIs.
2. Add the guarded soft-delete endpoint and API client method using the existing `excluido_em` field. No migration or data backfill is required.
3. Remove only redundant subgroup-management entry points from Finance.
4. Validate that current subgroups and historical linked expenses remain visible and that deleted subgroups no longer appear in active assignment choices.

Rollback consists of reverting the route/UI and endpoint changes. Soft-deleted records can be restored by clearing `excluido_em` if rollback requires them to reappear; no records are physically removed.
