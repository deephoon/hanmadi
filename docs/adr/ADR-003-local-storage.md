# ADR-003: Local Storage

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Hanmadi is login-free and local-first. Measure cards contain structured, related data while user defaults are small scalar values. Cropped image bytes should not be placed in a database.

## Decision

Use `expo-sqlite` for cards, time signatures, practice settings, and rhythm events. Store cropped images in app-managed files and persist their URI. Save a card and replace its rhythm events in one transaction. Version every schema change through migrations.

Use the synchronous key-value store provided by `expo-sqlite` for small preferences such as last BPM, reference pitch, screen-awake preference, and onboarding completion. This avoids a second native persistence dependency while keeping settings behind an application port. Tests and previews use in-memory implementations. An MMKV adapter may still be injected, but it is not the production default.

## Alternatives

- JSON or AsyncStorage is rejected for cards because partial updates, migrations, ordering, and transactional integrity become fragile.
- Storing cards in a key-value store is rejected because measure cards are relational structured data.
- Cloud storage is rejected because the MVP has no account or server.

## Consequences

- Database load results require runtime validation before becoming domain objects.
- Storage-full failures must leave the editor draft intact.
- Image deletion and card deletion must be coordinated without deleting unknown user files.
- Schema and migration changes require an ADR or an accepted amendment to this ADR.
