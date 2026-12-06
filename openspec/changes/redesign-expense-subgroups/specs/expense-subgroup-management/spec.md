# Spec Delta

## Purpose

Give residents a dedicated place to review and manage household expense subgroups, their participants, and their linked expenses while retaining the existing finance data and authorization rules.

## ADDED Requirements

### Requirement: Residence-only subgroup navigation
The system SHALL provide a primary navigation entry named "Subgrupos" immediately after "Financeiro" and before "Insights", linking to a dedicated `/subgroups` page. The page SHALL be available only in a residence context and SHALL follow the application's existing behavior for residence-only sections when no residence is available or the user is in Personal scope.

#### Scenario: Open subgroup management from residence navigation
- **WHEN** a user with a residence follows the primary navigation entry
- **THEN** the system opens the dedicated subgroup management page and marks its navigation entry as active

#### Scenario: No residence is available
- **WHEN** a user has no active residence or is using Personal scope
- **THEN** the system does not expose usable household subgroup management actions or personal-scope subgroup data

### Requirement: Show residence subgroup overview
The system SHALL show the title "Subgrupos", the subtitle "Gerencie os grupos de despesas compartilhadas da casa.", and summary cards for subgroup count, linked expense count, and distinct participating resident count. All values SHALL be derived from current API data for the residence and SHALL represent zero when no matching records exist.

#### Scenario: Residence has subgroups and expenses
- **WHEN** the subgroup page finishes loading residence data
- **THEN** the summary cards show the number of subgroups, distinct expenses linked to those subgroups, and distinct residents participating in at least one subgroup

#### Scenario: Residence has no subgroups
- **WHEN** the residence has no subgroups
- **THEN** the summary cards show zero values and the page presents an empty state without fabricated records

### Requirement: Browse subgroup list and details
The system SHALL present a subgroup list and selected subgroup details, including its name, member count, linked expense count, and total linked expense amount when available. Selecting another subgroup SHALL update the detail view without a full-page reload. The page SHALL present subgroup details as read-only outside an explicit edit flow and SHALL not render decorative subgroup icons.

#### Scenario: Select a subgroup
- **WHEN** a resident selects a subgroup in the list
- **THEN** the system highlights that subgroup and displays its name, participating members, and linked expenses in the details view

#### Scenario: Subgroup details have no description
- **WHEN** the API does not provide a description for a subgroup
- **THEN** the details view omits the description rather than showing an editable empty field

#### Scenario: Subgroup has no linked expenses
- **WHEN** a subgroup has no linked expenses
- **THEN** the system shows an empty linked-expenses state and a zero total where totals are displayed

### Requirement: Create and edit subgroups without changing finance workflows
The system SHALL allow only users authorized by existing residence rules to create or edit subgroups. The subgroup management page SHALL reuse existing subgroup validation and persistence behavior. Removing subgroup-management entry points from Finance SHALL NOT remove subgroup selection from expense creation or editing, alter finance dashboards or expense behavior, or delete existing records.

#### Scenario: Authorized user creates or edits a subgroup
- **WHEN** an authorized user submits valid subgroup details and eligible resident participants
- **THEN** the system persists the changes and refreshes the list and selected details

#### Scenario: Unauthorized user views a subgroup
- **WHEN** a user lacks permission to manage a subgroup
- **THEN** the system omits create, edit, and delete controls while preserving allowed read access

#### Scenario: Finance remains focused on expenses
- **WHEN** a user opens Finance after subgroup management is moved
- **THEN** the existing finance dashboard and expense workflows remain available and linked expenses can still be assigned to a subgroup

### Requirement: Manage subgroup participants
The system SHALL show current participants and SHALL allow authorized users to add only active residents of the same residence who are not already participating. The system SHALL prevent duplicate participation and SHALL refresh subgroup data after a successful change.

#### Scenario: Add an eligible resident
- **WHEN** an authorized user adds a resident who is active in the same residence and not yet in the subgroup
- **THEN** the system adds that resident once and refreshes the participant list and counts

#### Scenario: Existing participant is selected again
- **WHEN** an authorized user attempts to add a current participant
- **THEN** the system prevents a duplicate and leaves participant data unchanged

#### Scenario: User attempts to add a resident from another residence
- **WHEN** a requested participant is not active in the subgroup's residence
- **THEN** the system rejects the change and leaves subgroup membership unchanged

#### Scenario: Remove the final participant
- **WHEN** a user attempts to remove the only participant from a subgroup
- **THEN** the system rejects the change because subgroups require at least one active participant

### Requirement: Confirm participant removal
The system SHALL require a separate accessible confirmation dialog before removing a participant. The dialog SHALL identify the participant, provide neutral "Cancelar" and destructive "Remover" actions, and prevent duplicate submissions while a removal is in progress. Canceling or closing the dialog SHALL leave subgroup membership unchanged. After successful removal, the system SHALL refresh the subgroup details; after failure, it SHALL preserve the existing data and show an error.

#### Scenario: Cancel participant removal
- **WHEN** an authorized user chooses to remove a participant and then cancels or closes the confirmation dialog
- **THEN** the dialog closes and the participant remains in the subgroup

#### Scenario: Confirm participant removal
- **WHEN** an authorized user confirms participant removal
- **THEN** the system performs the authorized change once and refreshes the participant list and counts

#### Scenario: Participant removal fails
- **WHEN** a confirmed participant removal fails
- **THEN** the system keeps the participant visible and presents an actionable error

### Requirement: Delete subgroups while retaining records
The system SHALL allow only users authorized by existing residence rules to delete a subgroup. Deletion SHALL use the application's existing soft-delete behavior so historical expense and membership records are retained, and SHALL refresh the list and overview after success.

#### Scenario: Authorized user deletes a subgroup
- **WHEN** an authorized user confirms deletion of a subgroup
- **THEN** the subgroup is no longer offered for active management or new expense assignment, while historical records remain stored

#### Scenario: Unauthorized user attempts subgroup deletion
- **WHEN** an unauthorized user submits a subgroup deletion request
- **THEN** the system rejects the request and retains the subgroup and its records

### Requirement: Handle loading and operation failures
The system SHALL show loading, empty, and error feedback for subgroup data and management operations. A failed create, edit, add, remove, or delete operation SHALL preserve the last successfully loaded subgroup data and prevent duplicate submissions while the operation is pending.

#### Scenario: Subgroup data cannot be loaded
- **WHEN** the API fails while loading subgroups, residents, or linked expenses
- **THEN** the system displays an error state and does not present fabricated subgroup data

#### Scenario: Management operation fails
- **WHEN** a subgroup management operation returns an error
- **THEN** the system presents the error, retains the last known data, and allows a later retry
