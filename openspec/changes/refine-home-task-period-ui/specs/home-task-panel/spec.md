# Spec Delta

## Purpose

Define the visible and interactive behavior of the Home task panel and its associated period preference, including accessible task completion controls and a consistent selection experience across Home and settings.

## ADDED Requirements

### Requirement: Home task rows present a compact and accessible summary

The Home task panel SHALL present each task as a simple row with the task name as primary information, period and responsible person as secondary information, subtle separators, and a details affordance. The panel SHALL preserve its dynamic period title, count, period selectors, tasks link, and synchronization with the user's saved period preference.

#### Scenario: Render task rows for the selected period

- **WHEN** the Home panel has loaded tasks and the user's saved period
- **THEN** it displays the corresponding dynamic title and count, a simple row per task, secondary period and assignee information when available, and a details chevron

#### Scenario: Switch period from the Home panel

- **WHEN** the user selects Hoje, Esta semana, or Este mês
- **THEN** the panel displays tasks for that period and saves the selection using the existing preference behavior

### Requirement: Eligible pending tasks can be completed from the Home panel

The Home task panel SHALL show an interactive unchecked square checkbox for pending tasks only when the user is allowed to complete that task under existing rules. Completing a task SHALL reuse the existing task completion operation and SHALL honor existing recurrence and rotation rules. The control SHALL not initiate details navigation, allow duplicate submissions while pending, or provide a reopen action when the backend does not support it from this context.

#### Scenario: Complete an eligible pending task

- **WHEN** a permitted user activates the checkbox for a pending task
- **THEN** the existing completion operation runs once and the Home panel updates to show the task as completed after success

#### Scenario: User cannot complete a task

- **WHEN** the current user lacks permission to complete a pending task
- **THEN** the panel does not present a completion checkbox as an available action

#### Scenario: Completion is in progress

- **WHEN** a task completion request is in progress
- **THEN** its checkbox is disabled or otherwise unavailable and further submissions for that task are prevented

#### Scenario: Completion fails

- **WHEN** the completion operation fails
- **THEN** the task remains in its prior state and the user receives an accessible error message

#### Scenario: Task is already completed

- **WHEN** the panel renders a completed task
- **THEN** its checkbox shows a check mark and does not initiate an unsupported reopen operation

### Requirement: Period preference controls are consistent and accessible

The Home and Settings preference controls SHALL expose the three single-selection choices Hoje, Esta semana, and Este mês, reflect the saved user preference, and remain synchronized and persisted through the existing preference behavior. In Settings → Preferences → General, the preference card SHALL appear below the house information and appearance cards, use one discreet title icon, and present the choices horizontally when space permits. The selected choice SHALL use a subtle green border, pale green background, and selected radio indicator; unselected choices SHALL use neutral borders and a normal background. The options SHALL adapt to narrow screens without horizontal overflow and SHALL provide keyboard operation, visible focus, accessible labels, and selected state.

#### Scenario: Render and change the preference in Settings

- **WHEN** the user opens Settings → Preferences → General
- **THEN** the card shows the period field and three radio-style choices without per-option descriptions or decorative option icons

#### Scenario: Keep preference synchronized across views

- **WHEN** the user changes the period in Home or Settings and the save succeeds
- **THEN** the other view reflects the same saved preference, which remains selected after reload

#### Scenario: Use the preference controls with a keyboard

- **WHEN** the user navigates to the period choices using a keyboard or assistive technology
- **THEN** each choice has an accessible name and selected state, keyboard selection works, and focus is visibly indicated
