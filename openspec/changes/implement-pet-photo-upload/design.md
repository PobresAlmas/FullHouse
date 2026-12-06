# Design

## Context

See `proposal.md` for motivation and `specs/pet-photo-upload/spec.md` for the behavior contract. Profile uploads use an authenticated multipart endpoint, 5 MiB limit, and `StorageService.upload`; room listing photos use the same service and a distinct public-read prefix. Pet list/detail responses already map `pet.foto_url` to `photoUrl`, and pet mutations already check residence membership and create/edit permission.

## Goals / Non-Goals

**Goals:**
- Reuse server-side storage, existing pet permission checks, and `pet.foto_url` without a schema migration.
- Keep the previous saved reference until a replacement is stored and persisted.
- Scope upload object keys to `pet-photos/` and return only the configured public asset URL.

**Non-Goals:**
- Rework profile upload behavior, the Pets module layout, or residence permissions.
- Expose storage credentials or add browser-to-MinIO direct uploads.
- Add a new image-processing dependency or change pet API response fields.

## Decisions

- Add authenticated `POST /residences/:residenceId/pets/:petId/photo` (multipart field `photo`) and `DELETE` on the same path. Both call `requireCreateEditPermission` and load the pet using both IDs before storage or persistence, preserving existing authorization and residence isolation.
- Upload through `StorageService.upload(file, "pet-photos")`. Add the prefix to the existing public-read policy handling, and return the service's configured public URL; production configuration already requires `MINIO_PUBLIC_URL_PREFIX` or `MINIO_PUBLIC_ENDPOINT`. Never return S3 credentials or the private service endpoint.
- Validate file size in Multer before buffering beyond 5 MiB, and validate JPEG/PNG/WebP MIME type again in the endpoint. The profile endpoint's 5 MiB ceiling is retained; WebP is enabled for pets as required.
- Persist the new URL only after storage succeeds. On repository failure, best-effort delete the newly uploaded object and rethrow, leaving the old database reference intact. After successful replacement/removal, best-effort delete the old object only when it is under the pet-specific prefix; unrelated legacy URLs are never passed to deletion.
- Remove `photoUrl` from create/update request DTOs so clients cannot bypass upload validation with arbitrary URLs. Keep `photoUrl` in pet responses for display and keep existing legacy database values readable, except when they point to the configured internal MinIO endpoint; those are returned as `null`.
- Removal clears `foto_url` through the existing repository update and then best-effort deletes the old owned object. This avoids a new schema or storage namespace. Failed database updates leave the old reference intact.
- Keep photo selection in the existing form submit flow: first save pet fields, then upload or remove the photo. For a newly created pet, set it as the selected record before photo transfer so an upload failure does not cause a duplicate pet on retry. On photo failure, reset the pending preview to the saved photo and show an inline error.
- Add a focused `PetPhotoField` for the square preview, paw placeholder, accessible file input, client validation, and image actions. Keep file state in the Pets page; revoke local object URLs on change/unmount.

Alternatives considered: reuse the profile endpoint (rejected because it always mutates the current user's avatar and has no pet or residence authorization); store a browser-provided URL (rejected because it does not upload, validates no file, and can expose arbitrary/internal URLs); add a new Prisma field (rejected because `foto_url` already represents the pet image).

## Risks / Trade-offs

- [Storage succeeds but the database update fails] → Keep the existing reference and attempt safe cleanup of the newly uploaded `pet-photos/` object.
- [Cleanup of an old object fails after the reference changes] → Keep the photo operation successful and log a generic warning; the pet still displays the correct saved image and no unrelated URL is deleted.
- [Public asset URL configuration points to an internal endpoint] → Continue relying on the existing production public URL configuration contract and never construct response URLs from `MINIO_ENDPOINT`.
- [Legacy `foto_url` values can be arbitrary external URLs] → Only delete URLs that match the configured public prefix and exact `pet-photos/` path; otherwise just clear the pet reference.

## Migration Plan

No database migration is needed. Deploy backend support and storage policy handling before enabling the new UI. Rollback can revert the routes and UI while existing `foto_url` values remain readable; uploaded objects are scoped under `pet-photos/`.
