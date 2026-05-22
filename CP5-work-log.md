# CP5 Work Log — Layout + Spatial Management

## What was done

- Created `src/utils/layout.ts` — Dagre wrapper for TT DAG layout:
  - Top-to-bottom direction (`rankdir: 'TB'`), node hints `w:280 h:180` (erred larger to avoid overlap with tall three-section cards)
  - `ranksep:80 nodesep:60` — generous spacing for tall cards
  - Skips `manuallyPositioned: true` steps (they keep their exact position)
  - Disconnected steps placed in a 16:9 staging grid `250px` below the main graph
- Created `src/utils/layout.test.ts` — 11 tests: empty, single step, 3-step chain, 5-step chain (strictly increasing Y), branch (children side-by-side), convergence (child below both parents), manual preservation (exact coords), all-manual, single disconnected, multiple disconnected (distinct positions), mixed connected+disconnected (staging below graph)
- Created `src/components/LayoutControls.tsx` — Fit / Re-layout / Reset buttons following PRT pattern
- Updated `src/components/Canvas.tsx`:
  - Replaced the placeholder grid loop with `applyLayout(stepsOverride?)` — calls `computeLayout`, dispatches position updates, then `fitView`
  - Initial layout effect fires once on mount; skips if no steps
  - `handleRelayout` → respects manual positions; `handleResetLayout` → clears all `manuallyPositioned` flags then re-layouts; `handleFitView` → direct fitView
  - `<LayoutControls>` rendered inside `.canvas-reactflow` (absolute top-left, z-index 10)
- Updated `src/styles/app.css` — added `.layout-controls` and `.layout-controls__btn` styles

## Design decisions

- **Dagre worked first try**: TT card topology is a clean DAG; Dagre handled it without issue. Custom BFS fallback was not needed.
- **`applyLayout(stepsOverride?)`**: Reset layout passes a version of steps with all `manuallyPositioned: false` directly to `computeLayout` — avoids the async-state problem of dispatching flag clears first and then relying on updated state.

## Verification

- `tsc -b --noEmit`: clean
- `vitest run`: 126/126 tests pass (11 new layout tests + 115 prior)

## Files created/modified

**Created:**
- `src/utils/layout.ts`
- `src/utils/layout.test.ts`
- `src/components/LayoutControls.tsx`

**Modified:**
- `src/components/Canvas.tsx` — applyLayout, initial layout, layout handlers, LayoutControls render
- `src/styles/app.css` — layout-controls styles
