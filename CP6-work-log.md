# CP6 Work Log — Validation + Polish

## What was done

- Created `src/utils/validation.ts` — `validateTree()` with 5 checks across 3 categories:
  - **Structural:** `empty-field` (need/action/expectedEffect each flagged separately with field name in message), `disconnected-step` (only triggered when tree has 2+ steps)
  - **Completeness:** `no-entry-step` (all steps have incoming edges — detects cycles/disconnected graphs), `unaddressed-io` (case-insensitive exact match of `sourceIOs` against terminal step `expectedEffect`)
  - **Advisory:** `step-without-notes`
  - Stats: stepCount, edgeCount, branchPoints (2+ outgoing), convergencePoints (2+ incoming), entryPoints, terminalPoints
- Created `src/utils/validation.test.ts` — 32 tests across 7 describe blocks: empty tree, clean tree, empty fields, disconnected steps, no-entry-step, unaddressed IOs, stats accuracy, mixed states
- Created `src/components/ValidationPanel.tsx` — floating left-side panel:
  - Summary bar with color-coded counts (amber = structural/completeness, indigo = advisory, green = 0)
  - Flags grouped by Structural / Completeness / Advisory with amber/indigo accent bar styling
  - Stats table at bottom
- Updated `src/components/App.tsx`:
  - `showValidation` state; **Validate** button in topbar (highlights with `btn--primary` when active, secondary when closed)
  - `handleCloseValidation` callback
  - Global keydown handler extended: Escape with `showValidation` closes the panel and stops propagation before Canvas can handle it (correct priority chain: validation → editor → deselect)
  - `handleNew` and `handleImport` both reset `showValidation` to false
  - `ValidationPanel` conditionally rendered inside `.build-area`
- Updated `src/styles/app.css`:
  - Full validation panel styles: absolute positioned left side of `.build-area`, header, summary bar, flag list with accent borders, advisory variant, stats table
  - Added `position: relative` to `.build-area` (needed for absolute panel positioning)
  - Responsive breakpoints: 1400px narrows sidebar to 200px + title input to 180px; 900px hides sidebar, narrows editor + panel to 240px, reduces file button size

## Verification

- `tsc -b --noEmit`: clean (no output)
- `vitest run`: 158/158 tests pass (32 new in `validation.test.ts`)

## Files created/modified

**Created:**
- `src/utils/validation.ts`
- `src/utils/validation.test.ts`
- `src/components/ValidationPanel.tsx`

**Modified:**
- `src/components/App.tsx` — showValidation state, Validate button, Escape chain, ValidationPanel render
- `src/styles/app.css` — validation panel styles, build-area position:relative, responsive breakpoints
