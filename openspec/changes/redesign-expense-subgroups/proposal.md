# Proposal

## Why

Subgroup management is currently embedded in Finance, making it harder to find and manage household expense groups independently. A dedicated residence-only page will make existing groups, members, and linked expenses easier to review while keeping Finance focused on expenses and preserving the current domain rules and records.

## What Changes

- Add a **Subgrupos** item between Financeiro and Insights in the primary sidebar and a dedicated `/subgroups` page, following the approved reference image and current FullHouse design system.
- Present residence subgroup metrics and a two-column list/detail view with group members and linked expenses, using real API data.
- Move subgroup create and edit entry points to the new page, and provide authorized member addition/removal with an accessible removal confirmation dialog.
- Preserve the Finance page's dashboard and expense workflows; remove only subgroup-management entry points that become redundant while retaining subgroup selection on expense forms.
- Reuse existing subgroup, home-member, and expense APIs and permission checks where possible. Add only the endpoint/data changes needed for missing details, member operations, or authorized subgroup deletion.
- Keep the page unavailable in Personal scope and respect existing residence membership and role boundaries.

## Capabilities

### New Capabilities

- `expense-subgroup-management`: Residence-scoped discovery, metrics, details, and authorized management of expense subgroups and their members.

### Modified Capabilities

None. The repository currently has no main OpenSpec capability specs; this change introduces the user-facing contract for subgroup management.

## Impact

- Frontend: `web/components/layout/AppSidebar.tsx`, `web/components/layout/AppShell.tsx`, the Finance page's subgroup entry points, and a new route/page under `web/app/(private)/subgroups` with focused components and tests.
- Existing frontend API client: `web/features/expenses/api/expenses.api.ts`.
- Backend: existing Expenses controller/service/repository and authorization rules, only where existing responses or operations cannot satisfy the page.
- Data: subgroup/member/expense records remain authoritative. The current Prisma `subgrupo` model has no description field; this proposal does not add one unless later requirements explicitly require stored descriptions. Authorized subgroup deletion should retain records through the existing soft-delete field (`excluido_em`) rather than physically deleting them.
- No new dependencies are expected.
