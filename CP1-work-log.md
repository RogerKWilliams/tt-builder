# CP1 Work Log — Setup Phase: Goal + PRT Import

## What was done

- Created `src/utils/importPRT.ts` with `parsePRTJSON(text)` (pure, testable) and `importPRTFromFile(file)` (FileReader wrapper)
  - Extracts only `intermediate-objective` nodes; skips objective, obstacle, entity
  - Returns `{ ios[], treeGoal, treeSuccessCriteria }` on success; descriptive error strings on failure
  - Handles: invalid JSON, missing `id`/`nodes`, malformed node objects, empty IO set
- Created `src/utils/importPRT.test.ts` — 14 tests covering extraction, node filtering, field defaulting, all error paths
- Created `src/components/SetupPanel.tsx` — three-section setup panel:
  - **Goal:** text + optional description; PRT import pre-fills goal if currently empty
  - **IO References:** PRT import button → checklist of IOs with muted action notes and source injection text; manual textarea (one per line)
  - **First Step (optional):** need/action/expectedEffect fields to seed the canvas
  - Guard: `canStart = hasGoal && (selectedIOs || manualIOs || firstStepAction)`
  - On confirm: `UPDATE_META` (goal, sourceIOs) + `BATCH_ADD_STEPS` (if first step entered)
- Updated `src/components/App.tsx` — full phase routing:
  - `'setup' | 'build'` phase state
  - Auto-creates tree on mount; auto-skips to build if localStorage has steps
  - Topbar with title input + save timestamp
  - Ctrl+S global handler (capture phase)
  - Build phase shows canvas placeholder with goal/step counts
- Rewrote `src/styles/app.css` — full layout/topbar/button/setup-panel CSS:
  - `.io-checklist` block with `.io-checklist__notes` (muted italic) and `.io-checklist__source` (small muted) — new vs. PRT
  - `.setup-section__optional` for the "(optional)" label
  - `.canvas-placeholder` for the CP2 stub
  - `.setup-textarea--compact` variant for tighter first-step fields

## Verification

- `tsc -b --noEmit`: clean
- `vitest run`: 96/96 tests pass (14 new, 82 carried from CP0)

## Files created/modified

Created:
- `src/utils/importPRT.ts`
- `src/utils/importPRT.test.ts`
- `src/components/SetupPanel.tsx`
- `CP1-work-log.md`

Modified:
- `src/components/App.tsx`
- `src/styles/app.css`
