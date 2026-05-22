# CP2 Work Log — Canvas + Step Rendering + Manual Edge Creation

## What was done

- Created `TTStepComponent.tsx`: custom ReactFlow node with three labeled sections (Need/Action/Expected Effect). Each section has its own double-click inline editor (one textarea renders at a time via shared ref). Entry step gets green border via `isEntry` prop computed from edges. Notes indicator (📝) shown when `notes` non-empty. Right-click context menu with Delete. Source handle on bottom, target handle on top.
- Created `Canvas.tsx`: ReactFlow wrapper (ReactFlowProvider + inner component). Converts `TTTree.steps/edges` → RF nodes/edges each render. Computes `entryStepIds` (no incoming edges) and passes `isEntry` to each node. Initial grid layout on first mount if no manually-positioned steps. Centers on selected step when changed from sidebar. Handle-to-handle edge creation with self-loop/duplicate rejection. Canvas right-click "Add Step", edge right-click "Delete edge". Delete/Backspace removes selected step or edge. Escape deselects. Position sync on drag-end (sets `manuallyPositioned: true`). RF edge deletion routed through store (filtered in `handleEdgesChange`).
- Created `Sidebar.tsx`: Steps section with per-step status dots (entry/midchain/terminal/isolated), action text primary, need text italic subtitle, colored tag for non-midchain steps. Summary line (total, connected, entries, terminal). Source IOs read-only reference section (hidden when empty). Click to select + center on canvas.
- Updated `App.tsx`: build phase now renders `Canvas + Sidebar` in a `.build-area` grid; `selectedStepId` state threaded between them. Removed `canvas-placeholder` stub.
- Updated `app.css`: added `.build-area` (1fr + 240px grid), `.canvas-reactflow`, `.tt-step` (three sections + handles + editor), `.tt-context-menu`, `.tt-sidebar` (summary, sections, dots, tags, source IOs).

## Design decisions

- **Per-section editing via shared ref**: single `textareaRef` and `editingField: EditableField | null` state. Only one textarea renders at a time (the active field's section), so the ref always points to the right element. Simpler than three separate refs.
- **Initial layout**: simple 3-column grid (320px × 220px cells) on first Canvas mount when no manually-positioned steps exist. CP5 will replace with Dagre. Keeps CP2 focused without adding a layout dependency.
- **Entry step detection**: computed each render from edge list (`!targetIds.has(stepId)`), not stored. Small edge lists make this cheap; avoids reducer complexity.
- **Sidebar shows action as primary text**: action is the "headline" field practitioners scan — the thing being done. Need as italic subtitle provides context without cluttering.

## Verification

- `tsc -b --noEmit`: clean
- `vitest run`: 96/96 tests pass (no new tests added — CP2 is pure UI components)

## Files created/modified

**Created:**
- `src/components/TTStepComponent.tsx`
- `src/components/Canvas.tsx`
- `src/components/Sidebar.tsx`

**Modified:**
- `src/components/App.tsx` — build phase wiring
- `src/styles/app.css` — step card, canvas, sidebar, context menu styles
