# Spec Delta

## Purpose

Allow residence members to add and manage pet photos from their device with an immediate preview, while keeping photo storage and authorization under FullHouse's existing server-side upload flow.

## ADDED Requirements

### Requirement: Residents can select and preview an optional pet photo

The pet create and edit form SHALL provide a compact “Foto do pet” section with a rounded square preview, a paw placeholder when no photo exists, and a “Escolher foto” action. It SHALL accept JPG/JPEG, PNG, and WebP up to 5 MiB, validate the file before upload, preview a valid selection immediately, and show the permitted formats and size. The user SHALL be able to save a pet without a photo.

#### Scenario: Select a supported image
- **WHEN** a user selects a JPG, PNG, or WebP image no larger than 5 MiB
- **THEN** the form shows a local preview before saving and allows the user to submit it

#### Scenario: Reject an unsupported or oversized image
- **WHEN** a user selects an unsupported format or a file larger than 5 MiB
- **THEN** the form shows an accessible error, does not use the file as the preview, and does not upload it

#### Scenario: Save without a photo
- **WHEN** a user creates or edits a pet without selecting a photo
- **THEN** the pet data saves successfully and the photo area shows the paw placeholder when no stored photo exists

#### Scenario: Do not accept a manually entered photo URL
- **WHEN** a pet create or update request includes a photo URL in its data body
- **THEN** the request is rejected and photo changes remain available only through the authorized upload or removal operations

### Requirement: Pet photo uploads are validated and authorized by residence

The backend SHALL accept pet-photo uploads only for authenticated users with the existing create/edit permission for the specified active residence and pet. It SHALL verify that the pet belongs to that residence before writing to storage, accept only JPEG, PNG, or WebP files up to 5 MiB, and persist the photo reference only after storage upload succeeds. Upload or persistence failure SHALL leave the previously saved photo reference unchanged. Responses SHALL expose only the configured public image URL, never storage credentials, private bucket identifiers, or internal storage endpoints.

#### Scenario: Upload a photo for an authorized pet
- **WHEN** an authorized residence member uploads a supported image for a pet in that residence
- **THEN** the image is stored through the configured public image storage and the pet response contains its displayable photo reference

#### Scenario: Reject invalid files
- **WHEN** an upload is missing, has an unsupported content type, or exceeds 5 MiB
- **THEN** the backend rejects it and does not change the pet's saved photo reference

#### Scenario: Reject unauthorized or cross-residence changes
- **WHEN** a user lacks create/edit permission or the pet does not belong to the requested residence
- **THEN** the backend rejects the upload before writing to storage or changing the pet

#### Scenario: Preserve the previous photo on failure
- **WHEN** storage upload or saving the new reference fails while replacing a photo
- **THEN** the existing pet photo reference remains unchanged

### Requirement: Pet photos can be displayed, replaced, and removed

Pet list and detail responses SHALL continue exposing the saved photo through the existing `photoUrl` display field. The form SHALL show the saved image when editing and offer “Alterar foto” and “Remover foto” while a photo is present. Replacing SHALL keep the saved photo until the new upload is stored and associated successfully. Removing SHALL clear the pet's saved photo reference only after the request is authorized; the UI SHALL show a placeholder after successful removal and retain the saved image if removal fails.

#### Scenario: Read a stored pet photo
- **WHEN** a pet with a saved photo appears in a list or detail view
- **THEN** its image is displayed from the public photo reference without a URL field or storage credentials

#### Scenario: Replace a saved photo
- **WHEN** an authorized user selects and saves a replacement photo
- **THEN** the new preview becomes the saved photo after upload succeeds and the prior photo remains visible if the operation fails

#### Scenario: Remove a saved photo
- **WHEN** an authorized user removes a saved photo
- **THEN** the pet reference is cleared and the placeholder is shown; if the request fails, the saved image remains

### Requirement: Pet photo controls follow the existing pet editing permissions

Users without the existing create/edit permission SHALL NOT be offered controls that modify a pet photo, and backend upload and removal operations SHALL enforce the same permission and residence isolation as other pet edits.

#### Scenario: Read-only member views a pet
- **WHEN** a member can view a pet but cannot edit residence content
- **THEN** they can view its photo or placeholder but cannot upload, replace, or remove the photo
