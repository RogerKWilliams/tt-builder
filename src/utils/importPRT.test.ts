import { describe, it, expect } from 'vitest';
import { parsePRTJSON } from './importPRT.ts';

// Minimal valid PRT with one intermediate-objective
function makePRT(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    id: 'prt-1',
    title: 'Test PRT',
    goal: 'Achieve the goal',
    successCriteria: 'All IOs met',
    nodes: [
      {
        id: 'io-1',
        type: 'intermediate-objective',
        text: 'First IO',
        position: { x: 0, y: 0 },
        notes: 'Action note for IO 1',
        sourceInjectionText: 'From FRT injection',
      },
      {
        id: 'obj-1',
        type: 'objective',
        text: 'The objective',
        position: { x: 0, y: 0 },
      },
    ],
    edges: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  });
}

describe('parsePRTJSON', () => {
  // --- Valid import ---
  it('extracts intermediate-objective nodes as ios', () => {
    const result = parsePRTJSON(makePRT());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ios).toHaveLength(1);
    expect(result.ios[0].id).toBe('io-1');
    expect(result.ios[0].text).toBe('First IO');
  });

  it('extracts notes and sourceInjectionText from IO nodes', () => {
    const result = parsePRTJSON(makePRT());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ios[0].notes).toBe('Action note for IO 1');
    expect(result.ios[0].sourceInjectionText).toBe('From FRT injection');
  });

  it('extracts treeGoal and treeSuccessCriteria', () => {
    const result = parsePRTJSON(makePRT());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.treeGoal).toBe('Achieve the goal');
    expect(result.treeSuccessCriteria).toBe('All IOs met');
  });

  it('skips objective, obstacle, and entity node types', () => {
    const prtJson = JSON.stringify({
      id: 'prt-2',
      nodes: [
        { id: 'io-1', type: 'intermediate-objective', text: 'IO one', position: { x: 0, y: 0 } },
        { id: 'obj-1', type: 'objective', text: 'Objective', position: { x: 0, y: 0 } },
        { id: 'obs-1', type: 'obstacle', text: 'Obstacle', position: { x: 0, y: 0 } },
        { id: 'ent-1', type: 'entity', text: 'Entity', position: { x: 0, y: 0 } },
      ],
    });
    const result = parsePRTJSON(prtJson);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ios).toHaveLength(1);
    expect(result.ios[0].id).toBe('io-1');
  });

  it('handles multiple IO nodes', () => {
    const prtJson = JSON.stringify({
      id: 'prt-3',
      goal: 'Big goal',
      nodes: [
        { id: 'io-1', type: 'intermediate-objective', text: 'IO A', position: { x: 0, y: 0 } },
        { id: 'io-2', type: 'intermediate-objective', text: 'IO B', position: { x: 0, y: 0 } },
        { id: 'io-3', type: 'intermediate-objective', text: 'IO C', position: { x: 0, y: 0 } },
      ],
    });
    const result = parsePRTJSON(prtJson);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ios).toHaveLength(3);
  });

  it('defaults notes to empty string when absent', () => {
    const prtJson = JSON.stringify({
      id: 'prt-4',
      nodes: [
        { id: 'io-1', type: 'intermediate-objective', text: 'IO no notes', position: { x: 0, y: 0 } },
      ],
    });
    const result = parsePRTJSON(prtJson);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ios[0].notes).toBe('');
    expect(result.ios[0].sourceInjectionText).toBe('');
  });

  it('defaults treeGoal to empty string when absent', () => {
    const prtJson = JSON.stringify({
      id: 'prt-5',
      nodes: [
        { id: 'io-1', type: 'intermediate-objective', text: 'IO', position: { x: 0, y: 0 } },
      ],
    });
    const result = parsePRTJSON(prtJson);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.treeGoal).toBe('');
    expect(result.treeSuccessCriteria).toBe('');
  });

  // --- Error cases ---
  it('returns error for invalid JSON', () => {
    const result = parsePRTJSON('not json at all {{{');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/not valid JSON/i);
  });

  it('returns error when nodes array is missing', () => {
    const result = parsePRTJSON(JSON.stringify({ id: 'prt-1', title: 'No nodes' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/valid PRT/i);
  });

  it('returns error when id is missing', () => {
    const result = parsePRTJSON(JSON.stringify({ nodes: [] }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/valid PRT/i);
  });

  it('returns error when a node is missing text', () => {
    const result = parsePRTJSON(JSON.stringify({
      id: 'prt-1',
      nodes: [{ id: 'n1', type: 'intermediate-objective' }],
    }));
    expect(result.ok).toBe(false);
  });

  it('returns error when no intermediate-objective nodes exist', () => {
    const result = parsePRTJSON(JSON.stringify({
      id: 'prt-1',
      nodes: [
        { id: 'obj-1', type: 'objective', text: 'Objective', position: { x: 0, y: 0 } },
      ],
    }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/intermediate-objective/i);
  });

  it('returns error for empty input string', () => {
    const result = parsePRTJSON('');
    expect(result.ok).toBe(false);
  });

  it('returns error for null JSON value', () => {
    const result = parsePRTJSON('null');
    expect(result.ok).toBe(false);
  });

  // --- Cross-tool schemaVersion handling ---
  it('accepts a PRT file with no schemaVersion (back-compat)', () => {
    const result = parsePRTJSON(makePRT());
    expect(result.ok).toBe(true);
  });

  it('accepts a PRT file with schemaVersion: 1', () => {
    const result = parsePRTJSON(makePRT({ schemaVersion: 1 }));
    expect(result.ok).toBe(true);
  });

  it('rejects a PRT file with schemaVersion: 2', () => {
    const result = parsePRTJSON(makePRT({ schemaVersion: 2 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/newer version/i);
  });

  it('rejects a PRT file with non-numeric schemaVersion', () => {
    const result = parsePRTJSON(makePRT({ schemaVersion: '1' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/must be a number/i);
  });
});
