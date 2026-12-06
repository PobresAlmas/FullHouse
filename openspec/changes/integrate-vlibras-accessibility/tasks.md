# Tasks

## 1. Shared widget loading

- [x] 1.1 Add the official VLibras loader once through the root App Router layout using a non-blocking browser script strategy, relying on its automatic initialization; verify the shared layout renders a single loader reference and existing layout tests remain valid.
- [x] 1.2 Add automated coverage for public and authenticated route layouts, loader singleton behavior across client navigation, and script-load failure; verify the focused frontend test suite passes without SSR or hydration errors.

## 2. Accessibility and interface coexistence

- [x] 2.1 Inspect the official button's viewport placement against the app shell and shared header controls, and inspect fixed menus/modals for stacking conflicts; preserve official defaults because no collision was demonstrated and no adjustment was warranted, and verify the 390 × 844 placement in a real browser session.
- [x] 2.2 Add automated checks for existing text-size and theme controls with the widget loader present, plus keyboard focus access to the official button where feasible; verify tests assert FullHouse controls remain usable.

## 3. Runtime security and end-to-end validation

- [x] 3.1 Run the frontend with the widget enabled and inspect browser network requests and CSP console output; record the observed `vlibras.gov.br` and `cdn.jsdelivr.net` origins, confirm no CSP is configured, and verify no translation request occurs before text selection.
- [ ] 3.2 Complete manual checks in a normal interactive browser on public and authenticated pages for opening, requesting Portuguese-to-Libras translation, closing, navigation persistence, keyboard operation, themes, all text sizes, zoom, mobile widths, menus, and modals; pending because Edge headless loaded the official module but left its app root empty, so avatar/translation/close and authenticated overlays remain unverified.
- [x] 3.3 Run the relevant frontend tests, lint, TypeScript check, and production build; verify all commands pass and report any external-service limitation separately from automated results.
