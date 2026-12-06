# Proposal

## Why

Pets currently accept a manually entered photo URL, which is cumbersome and does not follow the profile-photo workflow already available in FullHouse. Direct upload will let residents select and preview a pet photo while keeping storage credentials server-side and preserving the existing `pet.foto_url` field.

## What Changes

- Replace the URL field with a compact pet-photo section supporting local preview, upload progress, replacement, removal, and inline errors.
- Add residence-scoped authenticated upload and removal operations that use the existing S3-compatible `StorageService` and pet edit authorization.
- Validate JPG, PNG, and WebP files up to 5 MiB in the browser and backend, and keep the existing stored reference unchanged when upload or persistence fails.
- Continue returning the pet photo through the existing `photoUrl` field using the configured public image URL.

## Capabilities

### New Capabilities

- `pet-photo-upload`: direct, permission-checked photo upload, display, replacement, and removal for pets.

### Modified Capabilities

None.

## Impact

- Frontend: pet form, pet API client, and page tests.
- Backend: pet controller/service/module, multipart validation, storage folder policy, and focused unit/E2E tests.
- Database: no schema change; `pet.foto_url` already stores the image reference.
- Storage: reuses the configured S3-compatible MinIO service with a dedicated `pet-photos/` key prefix and public-read policy consistent with existing profile and room-listing images. No new dependency.
