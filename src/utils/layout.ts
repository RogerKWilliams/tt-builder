import { graphlib, layout } from '@dagrejs/dagre';
import type { TTStep, TTEdge } from '../types/tt.ts';

// Node dimensions for layout hints — err larger to avoid overlap.
// Actual card width is 260px; the extra gives breathing room between cards.
const NODE_WIDTH = 280;
const NODE_HEIGHT = 180;

// Generous spacing for tall three-section cards
const RANK_SEP = 80;   // vertical gap between ranks
const NODE_SEP = 60;   // horizontal gap between nodes in same rank

// Staging area constants
const STAGING_GAP = 250;       // vertical gap below the main graph
const STAGING_X_START = 80;
const STAGING_COL_GAP = NODE_WIDTH + 40;
const STAGING_ROW_HEIGHT = NODE_HEIGHT + 80;

export interface LayoutResult {
  positions: Map<string, { x: number; y: number }>;
}

/**
 * Compute automatic layout for a Transition Tree.
 *
 * - Steps with manuallyPositioned=true keep their current position.
 * - Connected auto-steps are laid out by Dagre (top-to-bottom: first step at
 *   top, final step at bottom).
 * - Disconnected auto-steps are placed in a staging grid below the main graph,
 *   separated by STAGING_GAP pixels.
 */
export function computeLayout(steps: TTStep[], edges: TTEdge[]): LayoutResult {
  const positions = new Map<string, { x: number; y: number }>();

  if (steps.length === 0) return { positions };

  // Preserve manually positioned steps
  const autoSteps = steps.filter((s) => !s.manuallyPositioned);
  const manualSteps = steps.filter((s) => s.manuallyPositioned);
  for (const s of manualSteps) {
    positions.set(s.id, { x: s.position.x, y: s.position.y });
  }

  if (autoSteps.length === 0) return { positions };

  const autoIds = new Set(autoSteps.map((s) => s.id));

  // Find connected auto-steps (at least one edge between two auto-steps)
  const connectedIds = new Set<string>();
  const layoutEdges: TTEdge[] = [];

  for (const e of edges) {
    if (autoIds.has(e.source) && autoIds.has(e.target)) {
      connectedIds.add(e.source);
      connectedIds.add(e.target);
      layoutEdges.push(e);
    }
  }

  // Auto-steps that connect to a manually-positioned step are also connected
  for (const e of edges) {
    if (autoIds.has(e.source) && !autoIds.has(e.target)) connectedIds.add(e.source);
    if (autoIds.has(e.target) && !autoIds.has(e.source)) connectedIds.add(e.target);
  }

  const connectedAutoSteps = autoSteps.filter((s) => connectedIds.has(s.id));
  const disconnectedSteps = autoSteps.filter((s) => !connectedIds.has(s.id));

  // Run Dagre on connected auto-steps
  if (connectedAutoSteps.length > 0 && layoutEdges.length > 0) {
    const g = new graphlib.Graph();
    g.setGraph({
      rankdir: 'TB',
      nodesep: NODE_SEP,
      ranksep: RANK_SEP,
      marginx: 40,
      marginy: 40,
    });
    g.setDefaultEdgeLabel(() => ({}));

    for (const s of connectedAutoSteps) {
      g.setNode(s.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
    }
    for (const e of layoutEdges) {
      g.setEdge(e.source, e.target);
    }

    layout(g);

    for (const s of connectedAutoSteps) {
      const nodeData = g.node(s.id);
      if (nodeData) {
        // Dagre returns centre coordinates; ReactFlow uses top-left
        positions.set(s.id, {
          x: nodeData.x - NODE_WIDTH / 2,
          y: nodeData.y - NODE_HEIGHT / 2,
        });
      }
    }
  } else if (connectedAutoSteps.length > 0) {
    // Connected steps but no edges between auto-steps — treat as disconnected
    disconnectedSteps.push(...connectedAutoSteps);
  }

  // Place disconnected steps in a 16:9 grid below the main graph
  if (disconnectedSteps.length > 0) {
    let maxY = 0;
    for (const pos of positions.values()) {
      if (pos.y + NODE_HEIGHT > maxY) maxY = pos.y + NODE_HEIGHT;
    }
    const stagingBaseY = positions.size > 0 ? maxY + STAGING_GAP : 80;

    const aspectRatio = 16 / 9;
    const cols = Math.max(
      1,
      Math.round(
        Math.sqrt(
          (disconnectedSteps.length * aspectRatio * STAGING_ROW_HEIGHT) / STAGING_COL_GAP
        )
      )
    );

    for (let i = 0; i < disconnectedSteps.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      positions.set(disconnectedSteps[i].id, {
        x: STAGING_X_START + col * STAGING_COL_GAP,
        y: stagingBaseY + row * STAGING_ROW_HEIGHT,
      });
    }
  }

  return { positions };
}
