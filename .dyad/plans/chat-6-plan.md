---
title: "Persist Chapter Status and Length Summaries"
summary: "Store each chapter’s translation-presence and localized text-length summaries on its chapter record, populate them on imports/saves/editor access, and add a resumable admin refresh that backfills legacy chapters without modifying their text."
status: "draft"
chatId: "6"
createdAt: "2026-12-08T14:02:30.436Z"
updatedAt: "2026-12-08T14:33:03.314Z"
---

## Overview

Add durable, lightweight per-chapter summary metadata so the admin chapter list can display original/translated status and content lengths without fetching chapter bodies. Store metadata fields on each chapter row, alongside a refreshed timestamp. Update the summaries as chapter content is imported, saved, translated, or loaded in the single-chapter editor. Add an admin action to backfill old chapters in resumable batches, with progress and failures visible; it must only write summary fields, never chapter text.

Because this project’s database schema is Lovable-managed, the required chapter-column additions must be requested through Lovable rather than edited directly in Drizzle or migration files. Code changes can proceed once those fields exist in the connected database/types.

## UI/UX Design

- Replace the placeholder “Open editor for status” and “Text loads in editor” cells with cached Original/Translated status and lengths, matching the existing text-length convention: CJK text in characters, Latin text in words.
- If cached fields are missing, show an explicit “Not scanned” / “Unknown” state rather than implying that the chapter is empty.
- Add an admin “Refresh chapter info” action near the chapter list controls. It scans legacy rows with missing/stale summaries, shows processed/total progress, and reports successes and failures.
- Provide pause/stop and resume behavior. Persist a resumable cursor/progress per novel in browser storage, while treating the per-row cache fields as the authoritative indication of which entries are populated. A retry should revisit failed or still-missing summaries without changing content.
- Keep normal list requests bounded and metadata-only: they should select the cached summary fields, not chapter body columns.

## Considerations

- **Schema ownership:** Add nullable numeric lengths, length-unit fields, and a refreshed timestamp to the chapter table via Lovable. Avoid editing `drizzle/schema.ts`, migrations, or generated database types directly in this repository. If Lovable’s schema flow produces updated types, consume them; otherwise use narrowly typed local projections only where necessary.
- **Meaning of status:** Derive status from cached lengths/presence markers. A zero-length or null body should distinguish correctly from “not scanned”; nullable cache fields / timestamp distinguish unknown from known-empty.
- **Length compatibility:** Reuse the existing `textLength` helper so cached summaries preserve CJK-character vs Latin-word behavior. Store the numeric value and unit, not the formatted localized string, so presentation can format it consistently.
- **Write-path coverage:** Account for URL import, auto-crawl, CSV import, add chapter, chapter editor save, one-chapter translation, and bulk translation. Do not mark a cache fresh when a write only changed title/number and body fields were untouched unless recomputing from a known body.
- **Race safety:** A refresh should compute summaries from the fetched body snapshot and update only summary columns. It must not write body values back, so concurrent edits are never overwritten. After saving/importing, invalidate the relevant paged admin query cache.
- **Backfill size:** Fetch body data in small bounded batches (for example 25–100 rows) and update summaries in bounded chunks, avoiding a single huge all-chapter payload or a request that exceeds runtime limits.
- **Resumption/failure handling:** Use stable chapter IDs / missing-cache checks rather than blindly trusting a numeric offset, so retries remain correct after deletions or imports. Log chapter number and error; continue unless stopped.

## Technical Approach

- Add nullable columns on `chapters` for original and translated length values, their units, and `summary_updated_at`. Use nulls to mean not yet scanned; zero values with a timestamp mean scanned and empty.
- Extend `AdminChapterRow` and the admin page projection to select only these summary columns with chapter metadata. Render status/length from the cached fields.
- Centralize summary computation in a pure helper in `src/lib/chapter-summary.ts`, using `textLength` and returning fields appropriate for persistence. Add unit tests for empty, null, CJK, and Latin content.
- Centralize write-side cache updates in an existing shared helper: imports compute summaries from their payloads; editor access computes/updates summary from fetched chapter text; content saves and translation saves write matching metadata atomically with body updates.
- Implement a refresh job that fetches only legacy/missing summaries in bounded ranges, processes each selected row (or small batch), writes summary-only updates, logs per-chapter results, and stores resumable state per novel. Re-check missing metadata during refresh so retries skip already-populated rows.
- Keep TanStack Query keys for admin chapters invalidated/refetched after metadata writes. Preserve server-side search/filter behavior; status filters can query the chapter body nullness only where needed until a dedicated cached-status query is available, or transition to summary columns once schema fields are introduced.

## Implementation Steps

1. Send the database change request to Lovable: add nullable original/translated length values, their units, and a nullable summary timestamp to chapter rows; null timestamp represents legacy/unscanned data. Do not hand-edit managed schema/migrations.
2. Define a typed `ChapterSummary` representation and pure compute helper using `textLength`; test the cache semantics (unknown vs known empty, CJK characters, Latin words).
3. Update the admin page query to fetch cached summary columns only, render translation state and lengths, and keep page result payloads small. Switch translated/untranslated filters to the cached presence metadata once the schema is available.
4. Update chapter-add, URL import, crawler, and CSV import mutations to compute and persist summary fields together with chapter content.
5. Update chapter editor load/access and save paths: compute/persist summary metadata from the loaded current content, and update it atomically with saves. Ensure single and bulk translation saves refresh translated length/status metadata.
6. Add the resumable “Refresh chapter info” job with bounded fetch batches, progress, stop/pause/resume, failure logs, and retry behavior. Ensure it updates summary columns only and skips rows already scanned.
7. Invalidate/refetch the relevant admin page caches after summary writes; preserve user selection and current filters/page where possible.
8. Add tests for summary computation, refresh batch/cursor planning, failure/retry behavior, and list rendering state; run relevant chapter and translation tests, type checks, and production build.
9. Validate on a legacy large novel: normal page load returns metadata but no bodies; refresh populates caches incrementally; refresh can resume after stopping; later list visits show lengths/status without editor access.

## Code Changes

- Database schema via Lovable (required before DB-field implementation):
  - Add nullable cache columns to `chapters` for original/translated length and unit plus refresh timestamp; do not edit managed schema files directly.
- `src/lib/chapter-summary.ts` (new)
  - Compute status and lengths from chapter bodies via existing `textLength`; define serializable metadata shape and missing/stale detection.
- `src/lib/admin-chapters.ts`
  - Add cached summary properties to list rows, select them in the bounded page query, and filter status based on cache columns once available.
- `src/routes/_authenticated/admin.novels.$slug.chapters.tsx`
  - Display cached status and lengths; populate summaries from URL/crawl/CSV imports; add refresh action, resumable progress, logs, and retry/stop controls; update bulk translation metadata after each save.
- `src/routes/_authenticated/admin.novels.$slug.chapters_.$chapterId.tsx`
  - Populate summaries on chapter access and keep summary metadata in sync with editor save and single translation workflows.
- `src/test/chapter-summary.test.ts` (new)
  - Cover empty/unknown, CJK-character, Latin-word, and summary field mapping.
- Admin refresh/list tests under `src/test/`
  - Verify bounded processing, resume/retry semantics, and list presentation from cached summaries.

## Testing Strategy

- Unit-test the pure summary helper with null/empty text, mixed CJK/Latin, and unchanged existing `textLength` semantics.
- Test that refresh batches stay bounded, stop/resume skips already-populated metadata, and failed records can be retried without changing content.
- Test each import/editor/translation writer includes the expected summary data and that content remains untouched during the backfill operation.
- Run affected existing translation, import, and admin chapter tests; run workspace type checks and production build after Lovable schema/types are available.
- Manually verify import → admin list summary, editor access/save → refreshed summary, all-chapter refresh progress/resume, and a subsequent list load that only selects metadata fields.