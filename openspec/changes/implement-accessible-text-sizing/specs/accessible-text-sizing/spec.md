# Spec Delta

## Purpose

Give each signed-in FullHouse user a consistent way to choose a comfortable text size, with the preference retained across sessions and devices and applied throughout the interface.

## ADDED Requirements

### Requirement: Users can select an application text size
The system SHALL provide the `DEFAULT`, `LARGE`, and `EXTRA_LARGE` choices at 100%, 112.5%, and 125% of the current typographic scale, respectively, with `DEFAULT` as the initial value. The selection SHALL preserve the existing relative hierarchy of text sizes and SHALL NOT scale icons or images indiscriminately.

#### Scenario: New user receives the default size
- **WHEN** an authenticated user has no saved text size preference
- **THEN** the system SHALL use `DEFAULT` (100%)

#### Scenario: User selects a larger size
- **WHEN** a user selects `LARGE` or `EXTRA_LARGE`
- **THEN** the system SHALL apply the corresponding scale immediately across application text without reloading the page

#### Scenario: Global scaling preserves hierarchy
- **WHEN** a text size preference is active
- **THEN** text in navigation, headers, cards, tables, forms, controls, dialogs, popovers, badges, errors, and empty states SHALL scale consistently while retaining its relative typographic hierarchy

### Requirement: Text size preference is private and persistent
The system SHALL persist the preference for the authenticated user, recover it on a later session and device, and reject values outside the supported identifiers. A user SHALL only read or change their own preference.

#### Scenario: Preference survives a new session or device
- **WHEN** a user signs in after saving a text size preference
- **THEN** the saved preference SHALL be recovered and applied

#### Scenario: User preference is isolated
- **WHEN** two users sign in to the same browser or use separate devices
- **THEN** each user's saved preference SHALL remain associated only with that user's account

#### Scenario: Invalid preference is rejected
- **WHEN** an authenticated request submits an unsupported text size identifier
- **THEN** the system SHALL reject the request and leave the saved preference unchanged

### Requirement: Header and settings controls stay synchronized
The system SHALL expose the same single-choice preference from an `Aa` control after the notification bell and before the theme and profile controls, and from Settings → Preferences → General → Appearance. Both controls SHALL show the same active value and update the interface immediately.

#### Scenario: Header selection is reflected in settings
- **WHEN** the user changes the choice in the header popover
- **THEN** the Appearance selector SHALL show that choice and the preference SHALL be saved

#### Scenario: Settings selection is reflected in header
- **WHEN** the user changes the choice in Appearance settings
- **THEN** the header popover SHALL show that choice and the preference SHALL be saved

### Requirement: Text size controls are accessible and responsive
The header popover SHALL be compact, aligned with its trigger, include the title “Tamanho do texto”, the three choices, and a “Prévia” showing “Suas tarefas da casa” at the selected size. It SHALL close on outside click, Escape, or trigger activation and SHALL support keyboard operation with visible focus. Settings SHALL offer horizontal single-choice options, a concise description, and responsive behavior that keeps labels and controls usable without clipping or overlap. Both controls SHALL work in light and dark themes and SHALL preserve native browser zoom and operating system accessibility settings.

#### Scenario: Keyboard user operates and dismisses popover
- **WHEN** a keyboard user opens the `Aa` control, changes the radio choice, and presses Escape
- **THEN** focus SHALL be managed accessibly, the choice SHALL be applied, and the popover SHALL close

#### Scenario: User dismisses popover outside the control
- **WHEN** the popover is open and the user clicks outside it or activates the trigger again
- **THEN** the popover SHALL close

#### Scenario: Narrow viewport and browser zoom
- **WHEN** the application is viewed on a narrow viewport or at 200% browser zoom
- **THEN** the controls and primary content SHALL remain operable without lost content, text clipping, or overlapping controls

### Requirement: Failed preference saves recover the previous choice
The system SHALL apply a choice optimistically and avoid duplicate saves while a save is pending. If persistence fails, it SHALL restore the last saved choice and provide restrained feedback that the change could not be saved.

#### Scenario: Preference save fails
- **WHEN** saving a newly selected text size fails
- **THEN** the interface SHALL restore the previous saved size and communicate the failure
