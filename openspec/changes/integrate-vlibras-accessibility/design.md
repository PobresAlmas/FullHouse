# Design

## Context

See proposal.md for motivation and specs/libras-accessibility/spec.md for the user-visible contract. The App Router root layout is `web/app/layout.tsx`; it wraps the public and private route groups and is currently a Server Component. It nests the global theme, auth, and text-size providers. The private layout adds `ProtectedRoute` and `AppShell`; the auth layout renders authentication content. The frontend Next config has no CSP headers or middleware, and no CSP directives were found in the inspected project. The VLibras Widget 7.0.0 guide says adding its official script is sufficient for automatic initialization. Inspection of the current official loader shows it creates a fixed button in a shadow root, loads the application module when activated (or when its own persisted open state requests it), and currently references a versioned app module hosted under `vlibras.gov.br/app`. Inspection of that served application module found references to `traducao2.vlibras.gov.br`, `dicionario2.vlibras.gov.br`, `repositorio.vlibras.gov.br`, `cdn.jsdelivr.net`, and `us.i.posthog.com`; references alone do not establish which requests occur in a particular session. Its inspected PostHog initialization disables autocapture, automatic pageview, and performance capture, but sampled widget initialization telemetry includes the host and page path. Browser network inspection remains necessary to confirm the requests actually made by the current runtime.

## Goals / Non-Goals

**Goals:**

- Keep one widget loader in the shared root layout for public and authenticated routes.
- Keep external loading browser-only, asynchronous, and non-blocking, with script-load failure isolated from application rendering.
- Preserve official widget presentation and behavior and coexist with FullHouse's global accessibility providers and floating controls.
- Validate real browser network requests, failure behavior, and interactions before deciding whether any security policy configuration is needed.

**Non-Goals:**

- Implementing or modifying translation, avatar, backend, database, or authentication behavior.
- Pinning a local copy of the official runtime or overriding its shadow-root CSS.
- Claiming that an automated loader test validates translation quality or the full avatar experience.

## Decisions

1. **Place one official loader in the root layout.** Use the supported Next.js external-script mechanism with a post-hydration/non-blocking strategy. This keeps the Server Component layout and covers both route groups without route-level copies. Do not construct `window.VLibras.Widget` separately: the official loader auto-initializes, and its inspected current implementation internally guards against duplicate initialization.
   - Alternative considered: add scripts to auth and private layouts. Rejected because it duplicates ownership and can inject a second loader during route changes.
   - Alternative considered: custom client-side loader. Rejected unless testing shows the framework script mechanism cannot isolate failure or guarantee singleton loading.

2. **Retain official fixed positioning and button identity initially.** The current loader places its shadow-root button at vertical center, ten pixels from the right, with a very high stacking order. Start with the official defaults; evaluate overlap against app controls at desktop and mobile sizes. Use the documented left/right position configuration only if a concrete conflict is observed. Do not replace the button or style internal widget elements. The documented focus-visible CSS custom properties may be used only if keyboard testing reveals a focus visibility problem.
   - Alternative considered: reposition preemptively or lower the widget stacking layer. Rejected because this can hide the official control or interfere with its overlay without an observed layout conflict.

3. **Keep CSP decisions evidence-based.** No CSP currently exists in the inspected frontend. The first-party loader currently loads the app module and media under `vlibras.gov.br/app`; browser network inspection must identify any additional required origins. If a CSP is present in the deployment environment, add only required source origins to the relevant directives; never disable it or allow broad wildcards. Record the observed origins and any blocked requests in implementation notes.
   - Alternative considered: add speculative CSP directives now. Rejected because it could grant unnecessary access or still fail if the runtime dependencies differ.

4. **Treat translation as an explicit third-party interaction.** Load the official widget as required for global availability, but do not implement application-side text extraction or analytics. Translation is user-requested through the widget; its selected text is processed by the external service. Do not represent VLibras as a replacement for accessible markup or other FullHouse accessibility controls.
   - Alternative considered: implement an application-specific translation bridge. Rejected because it is unnecessary and would expand access to application content beyond the official integration.

## Risks / Trade-offs

- [External script availability or behavior changes] → Keep loading asynchronous, isolate `onError`, and manually verify the current official widget in a real browser; the application must continue working if unavailable.
- [Fixed floating button overlaps app UI at some viewport or zoom] → Test representative public/private pages, modals, menus, text sizes, themes, responsive widths, and browser zoom; adjust only through documented positioning or CSS variables if a conflict is demonstrated.
- [Widget runtime requests or CSP needs change] → Inspect current network requests and blocked-resource console messages during implementation; allow only necessary origins in an existing policy. The current module references VLibras translation/dictionary/repository services, jsDelivr, and PostHog, but the browser must establish which are needed for this deployment.
- [Selected private text and widget telemetry leave the application] → Make no app-side collection or automatic translation request. Translation sends selected text to VLibras only after the user's explicit action; the inspected official module also has sampled widget initialization telemetry containing host and page path, with PostHog autocapture and automatic pageview disabled. Document that service/privacy behavior is outside FullHouse's control.
- [DOM unit tests cannot validate the external avatar] → Use automated tests for one-time script inclusion, error handling, and route coverage, then perform and report manual browser checks for opening, translating, closing, keyboard use, and overlays.

## Migration Plan

No data migration is needed. Deploy the root-layout integration with the frontend. Rollback by removing the shared loader and its tests; no backend or persisted FullHouse data is affected. VLibras may retain its own browser storage setting for whether the widget was open.

## Runtime Inspection

In a local Edge headless session at a 390 × 844 viewport, `/login` loaded the official button at x=340, y=402, size 40 × 40, exposed its official accessible label, and accepted keyboard focus. Activating it requested the lazy VLibras app module and a versioned module from `cdn.jsdelivr.net`; the observed widget assets/fonts came from `vlibras.gov.br`. No translation endpoint was requested before any text selection, and the local response had no CSP header or CSP meta element. The downloaded module references production translation, dictionary, and repository endpoints under `vlibras.gov.br`, plus sampled PostHog widget telemetry; its inspected PostHog configuration disables autocapture, automatic pageview, and performance capture. The browser emitted Edge tracking-prevention storage warnings for the CDN, and the app root remained empty in this headless run, so the avatar, translation, close behavior, and authenticated-page overlays remain unverified and require a normal interactive browser session.

Frontend verification completed: all 92 Vitest files (410 tests) passed; the focused widget/layout tests passed (6 tests); ESLint, `tsc --noEmit`, and the production build passed. The avatar and end-to-end translation were not counted as verified by these automated checks.
