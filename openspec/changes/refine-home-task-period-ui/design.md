# Design

## Context

See `proposal.md` for motivation and `specs/home-task-panel/spec.md` for externally visible requirements. The Home panel currently renders a decorative Lucide `CheckSquare` for every task row and does not expose task navigation from the row itself. Task completion already exists in `features/tasks/api/tasks.api.ts` and `TasksPage.tsx`, including separate personal and residence operations. Home currently loads both residence and personal task data. The period control is a shared button group used in Home and the Settings card; Settings currently supplies persistence and cross-view synchronization.

## Goals / Non-Goals

**Goals:**
- Keep the refinement within the Home task panel, shared period control, and Settings preference card.
- Reuse existing task operations, permission signals, preference API, and event synchronization.
- Keep feedback local and accessible, with a distinct busy state per task.

**Non-Goals:**
- Change API endpoints, database schema, period calculations, task rules, or unrelated Home/Settings cards.
- Add a task reopen action in Home unless the existing backend and product rules explicitly support it in this context.
- Add dependencies or rebuild either page.

## Decisions

- Use a semantic single-selection control for the period choices. Preserve the existing shared control entry point, but present it as radio-style options with one selected state and responsive layout. This makes keyboard selection and the selected value explicit; retaining three independent pressed buttons is an alternative, but communicates the single-choice relationship less clearly.
- Render task completion as a dedicated button or checkbox control inside each row, separate from the details affordance. Stop event propagation at the action boundary so completion cannot trigger row navigation if navigation is added or wrapped around the row later.
- Route completion through the established personal or residence service for the task context, and derive availability from existing user, residence, assignment, and permission data. Do not duplicate completion business rules in the Home view.
- Store pending task IDs while requests run; update the returned task in the Home task collection on success, and retain prior state plus announce an error on failure. Keep completed tasks non-actionable unless a supported reopen operation is established.
- Match existing FullHouse surfaces and green accent tokens with thin borders, pale selected fill, compact spacing, and responsive wrapping; avoid descriptions or decorative icons per option.

## Risks / Trade-offs

- [Home currently lacks the completion handler and may not expose all permission data needed for each task context] → Trace existing membership and task permission signals during implementation; reuse them and omit the action when eligibility cannot be established.
- [Task completion can produce a new instance for recurring or rotation tasks] → Use the task returned by the existing completion operation and update/reload the affected Home collection according to the established service semantics.
- [A visual checkbox can imply reversibility] → Keep completed tasks checked and non-interactive unless a supported reopen behavior is confirmed.

## Migration Plan

No data or API migration is required. Update the UI and its focused tests; rollback consists of reverting the component changes.
