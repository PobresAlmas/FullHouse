# Spec Delta

## Purpose

Define the pet species choices and the behavior for entering, storing, editing, and displaying custom species while preserving existing pet records and residence workflows.

## ADDED Requirements

### Requirement: Pet species selector includes Coelho and conditional custom entry

The pet form SHALL retain its current predefined species choices and add Coelho. When Outro is selected, it SHALL show a text field labeled “Especifique a espécie *” directly before Raça, using the existing input style. The field SHALL be required only for Outro, and its trimmed value SHALL contain at least one character and no more than 100 characters before saving.

#### Scenario: Choose Coelho

- **WHEN** a user selects Coelho in the pet form
- **THEN** Coelho is submitted as the species and the custom species field is not shown

#### Scenario: Choose Outro

- **WHEN** a user selects Outro
- **THEN** the form immediately displays the required custom species field with the specified label and placeholder before Raça

#### Scenario: Reject blank custom species

- **WHEN** Outro is selected and the custom field is empty or contains only whitespace
- **THEN** the form prevents saving and presents an error next to the custom species field

#### Scenario: Trim custom species

- **WHEN** a user enters a valid custom species with leading or trailing whitespace
- **THEN** the saved species contains the trimmed value

#### Scenario: Switch from custom to predefined species

- **WHEN** a user enters a custom species and then selects a predefined species
- **THEN** the custom value is not submitted as the pet species

### Requirement: Pet species type persists and remains distinguishable

The system SHALL persist the species display value and whether it was entered as a custom species, so a custom value remains distinguishable even if it matches the label of a predefined species. Pet detail and list responses SHALL expose the species display value without internal encoding. Existing pet records SHALL remain readable and editable with their original species text.

#### Scenario: Create and display a custom species

- **WHEN** a pet is saved with Outro and a valid custom species
- **THEN** the species text and custom designation are stored and the same text appears in pet details and lists

#### Scenario: Edit an existing custom species

- **WHEN** a user edits a pet designated as custom
- **THEN** Outro is selected and the custom field is populated with the existing species text

#### Scenario: Change a custom species to a predefined species

- **WHEN** a user selects a predefined species while editing a custom species pet
- **THEN** the predefined value is saved and the custom designation is cleared

#### Scenario: Change a predefined species to a custom species

- **WHEN** a user selects Outro while editing a predefined species pet and enters valid text
- **THEN** the entered text is saved with the custom designation

#### Scenario: Preserve legacy species values

- **WHEN** a pet created before this feature is read or edited
- **THEN** its original species text remains available and no existing pet record is lost or rewritten to a different display value

### Requirement: Backend validates species input consistently

The backend SHALL trim and validate species text for create and update requests, rejecting non-string, blank, or overlong species values. When a request marks the species as custom, the custom designation SHALL be a valid boolean and SHALL only be persisted with a non-empty species value.

#### Scenario: Reject invalid custom species data

- **WHEN** the backend receives a custom species request with a blank species name or invalid custom designation
- **THEN** it rejects the request with validation feedback and does not persist the pet

#### Scenario: Accept custom species data

- **WHEN** the backend receives a non-empty, valid species string marked custom
- **THEN** it persists the species and custom designation and returns them in the pet response
