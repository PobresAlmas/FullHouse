# Tasks

## 1. Subgroup API and authorization

- [x] 1.1 Add authorized `DELETE /expenses/subgroups/:id` soft deletion using `subgrupo.excluido_em`, and verify with backend service/controller tests for authorized deletion, unauthorized rejection, residence isolation, and retained historical records.
- [x] 1.2 Add the subgroup-delete API client method and verify its request path and response handling with API client tests.

## 2. Navigation and dedicated route

- [x] 2.1 Add the Subgrupos sidebar entry between Financeiro and Insights, register the `/subgroups` route and active section in the app shell, and verify order, active state, and no-residence visibility with navigation tests.
- [x] 2.2 Create the residence-only subgroup page scaffold using the current app shell and design system, and verify it renders at `/subgroups` in the residence context and has a useful no-residence state.

## 3. Overview and subgroup details

- [x] 3.1 Load homes, visible subgroups, and household expenses and derive subgroup, distinct linked-expense, distinct-participant, per-group count, and available total values; verify calculations, duplicate handling, empty states, and loading/error states with page tests.
- [x] 3.2 Build the responsive two-column subgroup list and read-only detail view following the approved reference, including selected state, members, linked expenses, optional description rendering, and no decorative subgroup icons; verify selection updates details without a full-page navigation.

## 4. Authorized subgroup and member operations

- [x] 4.1 Reuse the existing subgroup create/edit flow on the dedicated page and show controls only under existing authorization rules; verify valid submission, validation errors, refresh behavior, and unauthorized visibility with tests.
- [x] 4.2 Add eligible household members and implement confirmed participant removal by submitting the full updated member list; verify same-residence filtering, duplicate prevention, final-member rejection, cancellation, keyboard-accessible focus behavior, pending-state duplicate prevention, success refresh, and failure preservation with tests.
- [x] 4.3 Add authorized subgroup deletion confirmation and refresh behavior; verify soft-deleted groups leave active management and assignment results while historical expense rendering remains intact.

## 5. Finance integration and verification

- [x] 5.1 Remove redundant subgroup create/list management entry points from Finance while retaining subgroup selection for expenses and all other finance behavior; verify with updated Finance page tests.
- [x] 5.2 Run relevant frontend and backend test suites, lint, TypeScript checks, and builds; resolve regressions and verify OpenSpec validation passes for `redesign-expense-subgroups`.
