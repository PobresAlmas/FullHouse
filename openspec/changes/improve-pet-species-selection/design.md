# Design

## Context

See `proposal.md` for motivation and `specs/pet-species-selection/spec.md` for behavior. The Prisma `pet.especie` column is already `VarChar(100)`, not an enum. Create and update DTOs already trim species and enforce non-empty text and a 100-character limit; repository and response mapping preserve the string. The UI currently stores the selector value directly in `form.species`, so its form representation must separate the selector choice from the value saved.

## Goals / Non-Goals

**Goals:**
- Preserve the species text as the user-facing and persisted value.
- Distinguish a custom species from a predefined species even when their text is equal.
- Preserve all existing pet rows and existing endpoint and permission behavior.

**Non-Goals:**
- Replace the text species column with an enum or rewrite existing pet names.
- Add a separate pets flow or change pet access and residence permissions.
- Change the visual structure outside the species and custom species fields.

## Decisions

- Keep `pet.especie` as the canonical display text and add a boolean `especie_personalizada` field with default `false`. A text prefix or encoding in `especie` would contaminate display/search values and could collide with legitimate text; a separate marker avoids that and distinguishes a custom entry equal to a predefined label.
- Add optional `isCustomSpecies` to create/update DTOs and pet responses. The form sends the trimmed species name plus the marker. Optional input preserves compatibility with existing clients that submit only `species`; omission on update leaves the existing marker unchanged, while the UI explicitly sends true or false when changing species.
- Use an additive Prisma migration with default false. Backfill species values outside the known set (Cachorro, Gato, Pássaro, Coelho, Outro) as custom, retaining the original text; existing literal Outro remains the legacy generic option.
- In edit mode, use the marker first to restore custom values. For legacy rows with an unrecognized species text, also render the value as custom so older arbitrary strings remain editable. Keep the existing list/details fields unchanged because responses continue to expose the canonical text.

## Risks / Trade-offs

- [Legacy rows whose species text is an old custom value need correct backfill classification] → Backfill values outside the complete predefined set and verify migration behavior against existing rows.
- [Older API clients omit the new marker] → Make create input optional with a false default and preserve the stored value when update omits it.
- [The UI uses “Outro” as a selector sentinel while it can also be an old stored display value] → Treat that literal as the old generic choice with an empty custom field, requiring the user to specify a value before saving it as custom.

## Migration Plan

1. Add `especie_personalizada BOOLEAN NOT NULL DEFAULT false`.
2. Backfill values outside the predefined species set to true without changing `especie`.
3. Deploy generated Prisma client and backend/API support, then frontend form support.
4. Rollback can remove the additive column after reverting application code; original species text remains untouched.
