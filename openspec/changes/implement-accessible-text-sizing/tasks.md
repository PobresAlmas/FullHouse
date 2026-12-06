# Tasks

## 1. Persist the authenticated user preference

- [x] 1.1 Add the Prisma enum and defaulted `usuario` column with a migration, then verify Prisma schema validation and migration integration coverage for existing users defaulting to `DEFAULT`.
- [x] 1.2 Add the validated current-user text-size read/write endpoint using the authenticated user ID, then verify unit and e2e coverage for defaults, valid values, invalid values, and cross-user isolation.

## 2. Share and bootstrap frontend preference state

- [x] 2.1 Add the text-size API client and one auth-aware preference provider with user-scoped bootstrap cache, server reconciliation, optimistic save, duplicate-save protection, and rollback, then verify provider tests for login recovery, account switching, and API failure.
- [x] 2.2 Add centralized CSS/Tailwind typography scaling for 100%, 112.5%, and 125%, audit fixed pixel text styles, and adapt affected containers, then verify token scale calculations and representative global text styles across all three sizes.

## 3. Add synchronized accessible controls

- [x] 3.1 Add the keyboard-accessible `Aa` popover after notifications and before theme/profile, including radio choices, preview, outside-click and Escape dismissal, and focus handling, then verify component tests for selection, preview, open/close, focus, and keyboard operation.
- [x] 3.2 Add the three-option selector and description inside the existing Aparência card below Tema, then verify settings tests for shared state, the soft selected style, light/dark themes, and narrow layouts.

## 4. Verify global readability and integration

- [ ] 4.1 Add or update browser coverage for preference persistence after reload/login, header-settings synchronization, 200% browser zoom, narrow viewport behavior, and representative pages/dialogs without text clipping or overlap; verify the accessibility and responsive scenarios pass. The Cypress spec is authored and typechecked, but browser execution remains unverified because Cypress 16.4.0's cached executable rejects `--smoke-test` and `--ping` even after reinstall.
- [x] 4.2 Run relevant backend/frontend tests, lint, TypeScript, and production builds; fix regressions and record actual results: backend 595 unit tests passed, backend e2e 5 passed, Prisma schema validation passed, frontend 406 tests passed, Cypress spec typecheck passed, backend/frontend lint and builds passed. PostgreSQL migration integration coverage was added but skipped because `TEST_DATABASE_URL` is not configured.
