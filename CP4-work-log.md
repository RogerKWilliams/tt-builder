# CP4 Work Log — Incremental Construction Interaction

## What was done

- Added `id?` and `manuallyPositioned?` to `ADD_STEP` payload so callers can pre-generate a step ID before dispatching (needed to wire the edge atomically in `handleAddNextStep`)
- Created `StepEditor.tsx` — floating panel positioned absolute at top-right of canvas:
  - Need / Action / Expected Effect fields; all commit on blur
  - Notes as collapsible disclosure with ✎ indicator when non-empty
  - Source IO reference (read-only, shown only when present)
  - Action field auto-focused on mount and step ID change (50ms delay for render)
  - Escape in any textarea stops propagation and closes editor
- Added "Add Next Step" button to `TTStepComponent.tsx` (visible only when selected):
  - Rendered at bottom of card, below the Expected Effect section
  - `onMouseDown` stops propagation to prevent drag-initiation before click fires
  - Calls `onAddNextStep(id)` callback
- Updated `Canvas.tsx`:
  - `handleAddNextStep(sourceId)`: counts existing outgoing edges to compute branch offset (X + existingOutgoing × 300, Y + 200), dispatches ADD_STEP (pre-filled need from source expectedEffect, manuallyPositioned: true) then ADD_EDGE, selects new step, opens editor
  - Escape chain updated: if editor open → close editor; else → deselect
  - Renders `<StepEditor>` as overlay inside canvas div when `editingStepId` is set
  - Passes `onAddNextStep` to all node data
- Updated `App.tsx`:
  - Added `editingStepId` state
  - `handleStepSelect`: deselecting a step also closes editor
  - `handleNew` and `handleImport` also clear `editingStepId`
  - Wired `editingStepId`, `onEditStep`, `onCloseEditor` into Canvas
  - Updated Sidebar to use `handleStepSelect` (consistent deselect behaviour)
- Added StepEditor and add-next-btn styles to `app.css`
- Added 4 tests: ADD_STEP with provided id, ADD_STEP generates uuid when id omitted, manuallyPositioned: true passthrough, manuallyPositioned defaults to false

## Design decisions

- **Pre-generating step ID in Canvas**: The reducer generates UUIDs internally by default, but `handleAddNextStep` needs the new step ID to immediately dispatch the ADD_EDGE action. Solution: generate UUID before dispatch and pass as optional `id` in payload — minimal change, no new action types.
- **editingStepId separate from selectedStepId**: The editor opens explicitly (only via "Add Next Step"), not on every node click. This keeps the canvas feel clean — clicking to select doesn't force-open a panel. Deselecting closes editor as a side effect.
- **onMouseDown stopPropagation on Add Next Step button**: Without this, ReactFlow's drag handler fires before the click, causing the node to move slightly instead of triggering the button on fast clicks.

## Verification

- `tsc -b --noEmit`: clean
- `vitest run`: 115/115 tests pass (added 4 new tests)

## Files created/modified

Created:
- `src/components/StepEditor.tsx`

Modified:
- `src/state/treeStore.tsx` — ADD_STEP payload (id?, manuallyPositioned?)
- `src/state/treeStore.test.ts` — 4 new ADD_STEP tests
- `src/components/TTStepComponent.tsx` — onAddNextStep callback, Add Next Step button
- `src/components/Canvas.tsx` — handleAddNextStep, StepEditor render, Escape chain, new props
- `src/components/App.tsx` — editingStepId state, handlers, Canvas wiring
- `src/styles/app.css` — StepEditor panel styles, Add Next Step button styles
