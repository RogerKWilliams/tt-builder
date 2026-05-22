# CP3 Work Log — File Controls: Save/Load/Export

## What was done

- Built JSON export (`exportJson.ts`) — downloads full TTTree as `[title]-tt-[date].json`
- Built Markdown export (`exportMarkdown.ts`) — BFS from entry steps, numbered steps in topological order, branching/convergence notation, cycle guard, source IOs section, summary stats section
- Built `FileControls.tsx` — New/Save/Load/Export JSON/Export MD buttons, confirm dialogs before destructive operations, last-saved timestamp display
- Wired FileControls into both setup and build phases of `App.tsx`; `onNew` resets to blank tree and returns to setup, `onImport` dispatches SET_TREE and advances to build
- Added `.file-controls`, `.file-btn`, `.last-saved` CSS to `app.css`
- Wrote 15 tests covering all Markdown export scenarios

## Design decisions

- **importJson.ts skipped:** `validateTTTree` and `importTreeFromFile` already live in `persistence.ts` from CP0 with full test coverage. `FileControls` imports from there directly rather than creating a redundant wrapper file.
- **Markdown branching notation:** Inline annotations on the step itself (`*(Branches to: Step 2, Step 3)*` and `*(Converges from: Step 1, Step 2)*`) rather than indented parallel tracks — simpler to render correctly from BFS traversal and readable as an implementation checklist.
- **BFS cycle guard:** Pure-cycle steps (no external entry) are appended after BFS completes in `tree.steps` order rather than causing an infinite loop or being silently dropped.

## Verification

- `tsc -b --noEmit`: clean
- `vitest run`: 111/111 tests pass (15 new in `exportMarkdown.test.ts`)

## Files created/modified

Created:
- `src/utils/exportJson.ts`
- `src/utils/exportMarkdown.ts`
- `src/utils/exportMarkdown.test.ts`
- `src/components/FileControls.tsx`
- `CP3-work-log.md`

Modified:
- `src/components/App.tsx` — FileControls wired into setup and build topbars; `handleNew` and `handleImport` callbacks added
- `src/styles/app.css` — file-controls CSS added
