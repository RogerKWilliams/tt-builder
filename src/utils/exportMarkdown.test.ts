import { describe, it, expect } from 'vitest';
import { exportTreeAsMarkdown } from './exportMarkdown.ts';
import type { TTTree, TTStep, TTEdge } from '../types/tt.ts';

function makeTree(overrides: Partial<TTTree> = {}): TTTree {
  return {
    schemaVersion: 1,
    id: 'tree-1',
    title: 'My TT',
    goal: 'Achieve the transition',
    sourceIOs: [],
    steps: [],
    edges: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeStep(overrides: Partial<TTStep> = {}): TTStep {
  return {
    id: 's1',
    need: 'We need X',
    action: 'Do X',
    expectedEffect: 'X is done',
    notes: '',
    sourceIOText: '',
    position: { x: 0, y: 0 },
    manuallyPositioned: false,
    ...overrides,
  };
}

function makeEdge(overrides: Partial<TTEdge> & Pick<TTEdge, 'id' | 'source' | 'target'>): TTEdge {
  return { ...overrides };
}

describe('exportTreeAsMarkdown', () => {
  it('includes title and goal in header', () => {
    const md = exportTreeAsMarkdown(makeTree());
    expect(md).toContain('# TT: My TT');
    expect(md).toContain('**Goal:** Achieve the transition');
  });

  it('renders source IOs section when present', () => {
    const tree = makeTree({ sourceIOs: ['Reduce WIP below 10', 'Stabilize delivery cadence'] });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('## Source IOs');
    expect(md).toContain('- Reduce WIP below 10');
    expect(md).toContain('- Stabilize delivery cadence');
  });

  it('omits source IOs section when empty', () => {
    const md = exportTreeAsMarkdown(makeTree({ sourceIOs: [] }));
    expect(md).not.toContain('## Source IOs');
  });

  it('renders steps with Need/Action/Expected Effect format', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', need: 'Start condition', action: 'Run the process', expectedEffect: 'Process running' })],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('## Implementation Steps');
    expect(md).toContain('**Step 1:** Need: Start condition → Action: Run the process → Expected Effect: Process running');
  });

  it('renders steps in BFS order from entry steps (prerequisite before successor)', () => {
    // s1 → s2 → s3 (linear chain)
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1', action: 'First' }),
        makeStep({ id: 's2', action: 'Second' }),
        makeStep({ id: 's3', action: 'Third' }),
      ],
      edges: [
        makeEdge({ id: 'e1', source: 's1', target: 's2' }),
        makeEdge({ id: 'e2', source: 's2', target: 's3' }),
      ],
    });
    const md = exportTreeAsMarkdown(tree);
    const pos1 = md.indexOf('First');
    const pos2 = md.indexOf('Second');
    const pos3 = md.indexOf('Third');
    expect(pos1).toBeLessThan(pos2);
    expect(pos2).toBeLessThan(pos3);
  });

  it('indicates branching when a step has multiple successors', () => {
    // s1 → s2, s1 → s3 (branch at s1)
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1', action: 'Entry action' }),
        makeStep({ id: 's2', action: 'Branch A action' }),
        makeStep({ id: 's3', action: 'Branch B action' }),
      ],
      edges: [
        makeEdge({ id: 'e1', source: 's1', target: 's2' }),
        makeEdge({ id: 'e2', source: 's1', target: 's3' }),
      ],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('Branches to:');
    // Step 1 (entry) should mention branching to Step 2 and Step 3
    expect(md).toMatch(/Branches to:.*Step 2.*Step 3|Branches to:.*Step 3.*Step 2/);
  });

  it('indicates convergence when a step has multiple predecessors', () => {
    // s1 → s3, s2 → s3 (converge at s3)
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1', action: 'Path A' }),
        makeStep({ id: 's2', action: 'Path B' }),
        makeStep({ id: 's3', action: 'Merged' }),
      ],
      edges: [
        makeEdge({ id: 'e1', source: 's1', target: 's3' }),
        makeEdge({ id: 'e2', source: 's2', target: 's3' }),
      ],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('Converges from:');
    expect(md).toContain('Merged');
  });

  it('includes notes when non-empty', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', notes: 'Run SMED workshop first' })],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('*Notes:* Run SMED workshop first');
  });

  it('omits notes line when notes is empty', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', notes: '' })],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).not.toContain('*Notes:*');
  });

  it('includes sourceIOText when present', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', sourceIOText: 'IO: Reduce WIP below 10' })],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('*Source IO:* IO: Reduce WIP below 10');
  });

  it('omits source IO line when sourceIOText is empty', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', sourceIOText: '' })],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).not.toContain('*Source IO:*');
  });

  it('handles empty tree — omits steps section, shows summary', () => {
    const md = exportTreeAsMarkdown(makeTree());
    expect(md).not.toContain('## Implementation Steps');
    expect(md).toContain('## Summary');
    expect(md).toContain('**Steps:** 0');
    expect(md).toContain('**Edges:** 0');
  });

  it('renders summary with correct step and edge counts', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1' }),
        makeStep({ id: 's2' }),
        makeStep({ id: 's3' }),
      ],
      edges: [
        makeEdge({ id: 'e1', source: 's1', target: 's2' }),
        makeEdge({ id: 'e2', source: 's1', target: 's3' }),
      ],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('**Steps:** 3');
    expect(md).toContain('**Edges:** 2');
    expect(md).toContain('**Entry points:** 1');
    expect(md).toContain('**Terminal points:** 2');
    expect(md).toContain('**Branch points:** 1');
  });

  it('cycle guard — does not infinitely loop on cyclic graph', () => {
    // s1 → s2 → s3 → s1 (cycle)
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1', action: 'Alpha' }),
        makeStep({ id: 's2', action: 'Beta' }),
        makeStep({ id: 's3', action: 'Gamma' }),
      ],
      edges: [
        makeEdge({ id: 'e1', source: 's1', target: 's2' }),
        makeEdge({ id: 'e2', source: 's2', target: 's3' }),
        makeEdge({ id: 'e3', source: 's3', target: 's1' }),
      ],
    });
    // Should complete without hanging and include all steps
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('Alpha');
    expect(md).toContain('Beta');
    expect(md).toContain('Gamma');
  });

  it('renders multiple disconnected steps (no edges)', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1', action: 'Standalone A' }),
        makeStep({ id: 's2', action: 'Standalone B' }),
      ],
    });
    const md = exportTreeAsMarkdown(tree);
    expect(md).toContain('Standalone A');
    expect(md).toContain('Standalone B');
    expect(md).toContain('**Steps:** 2');
    expect(md).toContain('**Entry points:** 2');
    expect(md).toContain('**Terminal points:** 2');
  });
});
