import { describe, it, expect } from 'vitest';
import { validateTree } from './validation.ts';
import type { TTTree, TTStep, TTEdge } from '../types/tt.ts';

// --- Helpers ---

function makeStep(id: string, overrides: Partial<TTStep> = {}): TTStep {
  return {
    id,
    need: 'A need',
    action: 'An action',
    expectedEffect: 'An effect',
    notes: '',
    sourceIOText: '',
    position: { x: 0, y: 0 },
    manuallyPositioned: false,
    ...overrides,
  };
}

function makeEdge(id: string, source: string, target: string): TTEdge {
  return { id, source, target };
}

function makeTree(overrides: Partial<TTTree> = {}): TTTree {
  return {
    schemaVersion: 1,
    id: 'tree-1',
    title: 'Test Tree',
    goal: 'Test goal',
    sourceIOs: [],
    steps: [],
    edges: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function flagIds(result: ReturnType<typeof validateTree>): string[] {
  return result.flags.map((f) => f.id);
}

// --- Empty tree ---

describe('validateTree — empty tree', () => {
  it('returns no flags for an empty tree', () => {
    const result = validateTree(makeTree());
    expect(result.flags).toHaveLength(0);
  });

  it('returns zero stats for an empty tree', () => {
    const result = validateTree(makeTree());
    expect(result.stats).toEqual({
      stepCount: 0,
      edgeCount: 0,
      branchPoints: 0,
      convergencePoints: 0,
      entryPoints: 0,
      terminalPoints: 0,
    });
  });
});

// --- Clean tree ---

describe('validateTree — clean tree', () => {
  it('produces no structural or completeness flags for a fully-filled 2-step chain', () => {
    const steps = [
      makeStep('s1', { need: 'Need 1', action: 'Action 1', expectedEffect: 'Effect 1', notes: 'notes' }),
      makeStep('s2', { need: 'Effect 1', action: 'Action 2', expectedEffect: 'Effect 2', notes: 'notes' }),
    ];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    const structural = result.flags.filter((f) => f.category === 'structural');
    const completeness = result.flags.filter((f) => f.category === 'completeness');
    expect(structural).toHaveLength(0);
    expect(completeness).toHaveLength(0);
  });

  it('flags no-notes advisory for steps without notes', () => {
    const steps = [
      makeStep('s1', { notes: '' }),
    ];
    const result = validateTree(makeTree({ steps }));
    const advisory = result.flags.filter((f) => f.category === 'advisory');
    expect(advisory).toHaveLength(1);
    expect(advisory[0].id).toBe('no-notes-s1');
  });

  it('produces no advisory flags when all steps have notes', () => {
    const steps = [
      makeStep('s1', { notes: 'some notes' }),
      makeStep('s2', { notes: 'more notes' }),
    ];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    const advisory = result.flags.filter((f) => f.category === 'advisory');
    expect(advisory).toHaveLength(0);
  });
});

// --- Empty field flags ---

describe('validateTree — empty fields', () => {
  it('flags empty need', () => {
    const steps = [makeStep('s1', { need: '' })];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).toContain('empty-need-s1');
  });

  it('flags empty action', () => {
    const steps = [makeStep('s1', { action: '' })];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).toContain('empty-action-s1');
  });

  it('flags empty expectedEffect', () => {
    const steps = [makeStep('s1', { expectedEffect: '' })];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).toContain('empty-effect-s1');
  });

  it('flags all three empty fields independently', () => {
    const steps = [makeStep('s1', { need: '', action: '', expectedEffect: '' })];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).toContain('empty-need-s1');
    expect(ids).toContain('empty-action-s1');
    expect(ids).toContain('empty-effect-s1');
  });

  it('flags whitespace-only fields as empty', () => {
    const steps = [makeStep('s1', { need: '   ', action: '\t', expectedEffect: '\n' })];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).toContain('empty-need-s1');
    expect(ids).toContain('empty-action-s1');
    expect(ids).toContain('empty-effect-s1');
  });

  it('does not flag steps with filled fields', () => {
    const steps = [makeStep('s1', { need: 'n', action: 'a', expectedEffect: 'e' })];
    const result = validateTree(makeTree({ steps }));
    const structural = result.flags.filter(
      (f) => f.category === 'structural' && f.id.startsWith('empty-')
    );
    expect(structural).toHaveLength(0);
  });
});

// --- Disconnected step flags ---

describe('validateTree — disconnected steps', () => {
  it('does not flag a single isolated step as disconnected', () => {
    const steps = [makeStep('s1')];
    const result = validateTree(makeTree({ steps }));
    const ids = flagIds(result);
    expect(ids).not.toContain('disconnected-s1');
  });

  it('flags a step that has no edges when other steps exist', () => {
    const steps = [
      makeStep('s1'),
      makeStep('s2'),
      makeStep('s3'),
    ];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    const ids = flagIds(result);
    expect(ids).toContain('disconnected-s3');
    expect(ids).not.toContain('disconnected-s1');
    expect(ids).not.toContain('disconnected-s2');
  });

  it('does not flag steps that only have incoming edges', () => {
    const steps = [makeStep('s1'), makeStep('s2')];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    const disconnected = result.flags.filter((f) => f.id.startsWith('disconnected-'));
    expect(disconnected).toHaveLength(0);
  });
});

// --- No entry step ---

describe('validateTree — no-entry-step', () => {
  it('does not flag no-entry-step for empty tree', () => {
    const result = validateTree(makeTree());
    const ids = flagIds(result);
    expect(ids).not.toContain('no-entry-step');
  });

  it('does not flag no-entry-step when a normal entry step exists', () => {
    const steps = [makeStep('s1'), makeStep('s2')];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    const ids = flagIds(result);
    expect(ids).not.toContain('no-entry-step');
  });

  it('flags no-entry-step when all steps have incoming edges', () => {
    // Simulate a cycle: s1 → s2 → s1
    const steps = [makeStep('s1'), makeStep('s2')];
    const edges = [makeEdge('e1', 's1', 's2'), makeEdge('e2', 's2', 's1')];
    const result = validateTree(makeTree({ steps, edges }));
    const ids = flagIds(result);
    expect(ids).toContain('no-entry-step');
  });
});

// --- Unaddressed sourceIOs ---

describe('validateTree — unaddressed sourceIOs', () => {
  it('does not flag when no sourceIOs', () => {
    const steps = [makeStep('s1', { expectedEffect: 'reduce errors' })];
    const result = validateTree(makeTree({ steps, sourceIOs: [] }));
    const completeness = result.flags.filter((f) => f.category === 'completeness');
    expect(completeness).toHaveLength(0);
  });

  it('flags a sourceIO not matched by any terminal step effect', () => {
    const steps = [makeStep('s1', { expectedEffect: 'reduce errors' })];
    const sourceIOs = ['Increase throughput'];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    const ids = flagIds(result);
    expect(ids.some((id) => id.startsWith('unaddressed-io-'))).toBe(true);
  });

  it('does not flag a sourceIO exactly matched by a terminal step effect', () => {
    const steps = [makeStep('s1', { expectedEffect: 'reduce errors' })];
    const sourceIOs = ['reduce errors'];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    const completeness = result.flags.filter((f) => f.id.startsWith('unaddressed-io-'));
    expect(completeness).toHaveLength(0);
  });

  it('matches case-insensitively', () => {
    const steps = [makeStep('s1', { expectedEffect: 'Reduce Errors' })];
    const sourceIOs = ['reduce errors'];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    const completeness = result.flags.filter((f) => f.id.startsWith('unaddressed-io-'));
    expect(completeness).toHaveLength(0);
  });

  it('only matches terminal steps (no outgoing edges)', () => {
    // s1 → s2: s1 is NOT terminal, s2 IS terminal
    // sourceIO matches s1's effect — should still flag (s1 is not terminal)
    const steps = [
      makeStep('s1', { expectedEffect: 'reduce errors' }),
      makeStep('s2', { expectedEffect: 'other effect' }),
    ];
    const edges = [makeEdge('e1', 's1', 's2')];
    const sourceIOs = ['reduce errors'];
    const result = validateTree(makeTree({ steps, edges, sourceIOs }));
    const completeness = result.flags.filter((f) => f.id.startsWith('unaddressed-io-'));
    expect(completeness).toHaveLength(1);
  });

  it('does not flag an empty sourceIO string', () => {
    const steps = [makeStep('s1')];
    const sourceIOs = ['', '   '];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    const completeness = result.flags.filter((f) => f.id.startsWith('unaddressed-io-'));
    expect(completeness).toHaveLength(0);
  });

  it('flags each unaddressed IO separately', () => {
    const steps = [makeStep('s1', { expectedEffect: 'effect A' })];
    const sourceIOs = ['effect A', 'effect B', 'effect C'];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    const completeness = result.flags.filter((f) => f.id.startsWith('unaddressed-io-'));
    expect(completeness).toHaveLength(2); // B and C unaddressed
  });
});

// --- Stats accuracy ---

describe('validateTree — stats', () => {
  it('counts steps and edges correctly', () => {
    const steps = [makeStep('s1'), makeStep('s2'), makeStep('s3')];
    const edges = [makeEdge('e1', 's1', 's2'), makeEdge('e2', 's2', 's3')];
    const result = validateTree(makeTree({ steps, edges }));
    expect(result.stats.stepCount).toBe(3);
    expect(result.stats.edgeCount).toBe(2);
  });

  it('counts entry and terminal points correctly for linear chain', () => {
    const steps = [makeStep('s1'), makeStep('s2'), makeStep('s3')];
    const edges = [makeEdge('e1', 's1', 's2'), makeEdge('e2', 's2', 's3')];
    const result = validateTree(makeTree({ steps, edges }));
    expect(result.stats.entryPoints).toBe(1);   // s1
    expect(result.stats.terminalPoints).toBe(1); // s3
  });

  it('counts branch points (2+ outgoing edges)', () => {
    // s1 → s2, s1 → s3 (branch at s1)
    const steps = [makeStep('s1'), makeStep('s2'), makeStep('s3')];
    const edges = [makeEdge('e1', 's1', 's2'), makeEdge('e2', 's1', 's3')];
    const result = validateTree(makeTree({ steps, edges }));
    expect(result.stats.branchPoints).toBe(1);
    expect(result.stats.entryPoints).toBe(1);   // s1
    expect(result.stats.terminalPoints).toBe(2); // s2, s3
  });

  it('counts convergence points (2+ incoming edges)', () => {
    // s1 → s3, s2 → s3 (convergence at s3)
    const steps = [makeStep('s1'), makeStep('s2'), makeStep('s3')];
    const edges = [makeEdge('e1', 's1', 's3'), makeEdge('e2', 's2', 's3')];
    const result = validateTree(makeTree({ steps, edges }));
    expect(result.stats.convergencePoints).toBe(1);
    expect(result.stats.entryPoints).toBe(2);    // s1, s2
    expect(result.stats.terminalPoints).toBe(1); // s3
  });

  it('counts zero branch and convergence points for linear chain', () => {
    const steps = [makeStep('s1'), makeStep('s2')];
    const edges = [makeEdge('e1', 's1', 's2')];
    const result = validateTree(makeTree({ steps, edges }));
    expect(result.stats.branchPoints).toBe(0);
    expect(result.stats.convergencePoints).toBe(0);
  });
});

// --- Mixed states ---

describe('validateTree — mixed states', () => {
  it('accumulates multiple flag types simultaneously', () => {
    const steps = [
      makeStep('s1', { need: '', action: 'fix thing', expectedEffect: 'thing fixed' }),
      makeStep('s2'), // disconnected (no edges when s1-s3 are connected)
      makeStep('s3', { need: 'thing fixed', action: 'verify', expectedEffect: 'done' }),
    ];
    const edges = [makeEdge('e1', 's1', 's3')];
    const sourceIOs = ['unmatched IO'];
    const result = validateTree(makeTree({ steps, edges, sourceIOs }));

    expect(result.flags.some((f) => f.id === 'empty-need-s1')).toBe(true);
    expect(result.flags.some((f) => f.id === 'disconnected-s2')).toBe(true);
    expect(result.flags.some((f) => f.id.startsWith('unaddressed-io-'))).toBe(true);
    expect(result.flags.some((f) => f.category === 'advisory')).toBe(true);
  });

  it('flag categories are correct types', () => {
    const steps = [makeStep('s1', { need: '' })];
    const result = validateTree(makeTree({ steps }));
    for (const flag of result.flags) {
      expect(['structural', 'completeness', 'advisory']).toContain(flag.category);
    }
  });

  it('all flags have non-empty id and message', () => {
    const steps = [
      makeStep('s1', { need: '', action: '', expectedEffect: '' }),
      makeStep('s2'),
    ];
    const sourceIOs = ['unmatched'];
    const result = validateTree(makeTree({ steps, sourceIOs }));
    for (const flag of result.flags) {
      expect(flag.id).toBeTruthy();
      expect(flag.message).toBeTruthy();
    }
  });
});
