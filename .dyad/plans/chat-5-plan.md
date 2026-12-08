---
title: "Quick Edit Chapter Name and Number in Admin Chapter Listing"
summary: "Add inline quick-edit for chapter number and title directly in the admin chapter listing table, with Save button, Enter-to-save, duplicate number detection, and automatic cascading renumbering of subsequent chapters."
status: "draft"
chatId: "5"
createdAt: "2026-12-08T12:16:48.140Z"
updatedAt: "2026-12-08T12:16:48.140Z"
---

## Overview

Add inline quick-edit functionality to the admin chapter listing page (`src/routes/_authenticated/admin.novels.$slug.chapters.tsx`). Users can click a chapter's number or title to edit it inline, save with a button or Enter key, and get automatic cascading renumbering when a new number conflicts with an existing chapter.

## UI/UX Design

- **Trigger**: Clicking the chapter number (`#` column) or title cell switches that row to edit mode
- **Edit state**: The number and title cells become `<Input>` fields pre-filled with current values
- **Actions**: When editing, the actions column shows a "Save" button and a "Cancel" button instead of the usual Edit/Reader/Delete links
- **Save triggers**: Clicking Save, or pressing Enter while focused on either input
- **Cancel**: Clicking Cancel or pressing Escape reverts to display mode
- **Duplicate number**: If the new number conflicts with another chapter, all subsequent chapters (number >= new number, ordered ascending) are automatically renumbered sequentially (newNumber+1, newNumber+2, ...)
- **Feedback**: Sonner toast on success/error

## Considerations

- **Cascading renumber**: When chapter 51 is renamed to 50 (and 50 exists), chapters 52, 53, ... become 51, 52, ... up to the last chapter
- **Only number and title**: Source URL and other fields are not editable in quick edit (per user request)
- **Concurrency**: Only one row can be edited at a time (`editingId` state)
- **Validation**: Chapter number must be a valid finite number; title is required (falls back to "Chapter N" if empty, matching the add chapter behavior)
- **Query invalidation**: After save, invalidate `["admin-chapters", novel?.id]` to refresh the list
- **No hydration concerns**: This is a client-only admin page, no SSR text mismatch issues

## Technical Approach

- **Mutation**: New `useMutation` (`quickEditMutation`) that calls Supabase `update` on `chapters` table
- **Renumber logic**: A helper function that fetches all chapters with number >= target (excluding the edited chapter), orders by number, and updates them sequentially via individual Supabase updates (or a single upsert batch)
- **State**: `editingId: string | null`, `editNumber: string`, `editTitle: string`
- **Inputs**: shadcn/ui `Input` component, `Label` for accessibility
- **Key handling**: `onKeyDown` for Enter (save) and Escape (cancel)
- **Pattern**: Follow existing `addChapterMutation` and `deleteMutation` patterns in the same file

## Implementation Steps

1. Add state variables: `editingId`, `editNumber`, `editTitle`
2. Add `quickEditMutation` using `useMutation` for updating chapter number/title
3. Add `renumberSubsequentChapters` helper that cascades renumbering when a conflict is detected
4. Add `handleQuickSave` that validates, checks for conflicts, renumbers if needed, saves, and clears edit mode
5. Add `handleQuickCancel` that clears edit mode
6. Modify the table row (`<tr>`) to conditionally render:
   - Display mode: current number/title text + Edit/Reader/Delete actions
   - Edit mode: Input fields + Save/Cancel buttons
7. Add Enter/Escape key handlers on the inputs
8. Add `suppressHydrationWarning` is not needed (client-only admin page)

## Code Changes

**File: `src/routes/_authenticated/admin.novels.$slug.chapters.tsx`**

- Add imports: none new (all needed components already imported: `Input`, `Button`, `useMutation`, `useState`, `toast`, `supabase`)
- Add state: `editingId`, `editNumber`, `editTitle`
- Add `quickEditMutation` (useMutation for Supabase update)
- Add `renumberSubsequentChapters` helper function
- Add `handleQuickSave` and `handleQuickCancel` functions
- Modify the table row rendering in `visible.map()` to conditionally show edit inputs vs display text
- Replace the actions cell content when editing with Save/Cancel buttons

## Testing Strategy

- Manual testing: Edit a chapter number and title inline, verify save updates the database
- Manual testing: Rename a chapter to an existing number, verify cascading renumbering of subsequent chapters
- Manual testing: Press Enter to save, Escape to cancel
- Manual testing: Verify toast notifications on success and error
- TypeScript type checks pass on the modified file