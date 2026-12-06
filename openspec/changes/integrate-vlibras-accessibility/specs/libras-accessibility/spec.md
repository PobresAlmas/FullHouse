# Spec Delta

## Purpose

This capability makes official VLibras translation available throughout FullHouse so users can request Libras rendering of Portuguese page text while continuing to use the application's other accessibility features.

## ADDED Requirements

### Requirement: Shared VLibras availability
The system SHALL make the official VLibras Widget available on public and authenticated application pages, including authentication flows and all routes rendered through the shared root layout.

#### Scenario: Widget available on public page
- **WHEN** a user opens a public page such as login, registration, or password recovery
- **THEN** the official VLibras access button becomes available without blocking page interaction

#### Scenario: Widget persists across client navigation
- **WHEN** a user navigates between public or authenticated routes without a full document reload
- **THEN** the widget remains available and is not duplicated or reinitialized

### Requirement: User-requested Libras translation
The system SHALL allow users to open the official VLibras interface, request translation of page text into Libras, and close the interface while retaining normal FullHouse navigation.

#### Scenario: Open and close translation interface
- **WHEN** a user activates the official access button and then closes the widget
- **THEN** the VLibras interface opens and closes without preventing use of the underlying application

#### Scenario: Translate Portuguese content
- **WHEN** a user selects Portuguese page content and requests translation through VLibras
- **THEN** the official avatar presents the translation provided by the VLibras service

### Requirement: Preserve accessibility and layout usability
The system SHALL preserve FullHouse text-size preferences, light/dark/system themes, keyboard navigation, responsive layouts, and access to existing controls while the VLibras button or interface is present.

#### Scenario: Existing accessibility preferences
- **WHEN** a user uses the widget with any supported text-size preference or theme
- **THEN** the existing preference remains applied and the official widget controls remain usable

#### Scenario: Keyboard and responsive use
- **WHEN** a user navigates with a keyboard or uses a narrow viewport or browser zoom
- **THEN** the official button remains perceivable and operable without obscuring essential FullHouse controls

#### Scenario: Overlay and floating-control coexistence
- **WHEN** a modal, menu, notification control, sidebar, or floating accessibility control is visible
- **THEN** the VLibras control and interface do not make essential application actions unreachable

### Requirement: External service resilience and privacy
The system SHALL keep FullHouse usable when VLibras scripts or services are unavailable and SHALL not send page text for translation without an explicit user request through the official widget.

#### Scenario: External script fails
- **WHEN** the official widget script or its service cannot be loaded
- **THEN** the application remains navigable and does not produce a global rendering failure

#### Scenario: Translation requested for private content
- **WHEN** a user explicitly requests translation of selected content that may contain personal or private information
- **THEN** only the text handled by the official translation interaction is sent to the external service, and the integration does not independently collect or transmit application data
