import { describe, it, expect } from 'vitest';
import { checkSchemaVersion, importTreeFromFile, validateTTTree } from './persistence.ts';
import type { TTTree } from '../types/tt.ts';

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

function makeStep(overrides: Partial<TTTree['steps'][number]> = {}): TTTree['steps'][number] {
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

describe('validateTTTree', () => {
  // --- Valid cases ---
  it('accepts a valid tree with no steps or edges', () => {
    expect(validateTTTree(makeTree())).toBe(true);
  });

  it('accepts a valid tree with steps and edges', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1' }),
        makeStep({ id: 's2', need: 'Need B', action: 'Do B', expectedEffect: 'B done' }),
      ],
      edges: [{ id: 'e1', source: 's1', target: 's2' }],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  it('accepts a tree with non-empty sourceIOs', () => {
    expect(validateTTTree(makeTree({ sourceIOs: ['IO-1', 'IO-2'] }))).toBe(true);
  });

  it('accepts steps with notes and sourceIOText', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', notes: 'My note', sourceIOText: 'IO: Something' })],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  it('accepts step with manuallyPositioned: true', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', manuallyPositioned: true })],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  it('accepts edge with optional sourceHandle and targetHandle', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: 'e1', source: 's1', target: 's2', sourceHandle: 'bottom', targetHandle: 'top' }],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  // --- Invalid top-level cases ---
  it('rejects null', () => {
    expect(validateTTTree(null)).toBe(false);
  });

  it('rejects a string', () => {
    expect(validateTTTree('not a tree')).toBe(false);
  });

  it('rejects a number', () => {
    expect(validateTTTree(42)).toBe(false);
  });

  it('rejects missing id', () => {
    const { id: _id, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects empty string id', () => {
    expect(validateTTTree(makeTree({ id: '' }))).toBe(false);
  });

  it('rejects missing title', () => {
    const { title: _title, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing goal', () => {
    const { goal: _goal, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing createdAt', () => {
    const { createdAt: _ca, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing updatedAt', () => {
    const { updatedAt: _ua, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing steps array', () => {
    const { steps: _steps, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing edges array', () => {
    const { edges: _edges, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects missing sourceIOs array', () => {
    const { sourceIOs: _s, ...rest } = makeTree();
    expect(validateTTTree(rest)).toBe(false);
  });

  it('rejects non-array sourceIOs', () => {
    expect(validateTTTree(makeTree({ sourceIOs: 'not-an-array' as never }))).toBe(false);
  });

  it('rejects sourceIOs with non-string element', () => {
    expect(validateTTTree(makeTree({ sourceIOs: ['valid', 42] as never }))).toBe(false);
  });

  // --- Invalid step cases ---
  it('rejects step missing id', () => {
    const step = makeStep();
    const { id: _id, ...rest } = step;
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step with empty string id', () => {
    const tree = makeTree({ steps: [makeStep({ id: '' })] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing need', () => {
    const { need: _need, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing action', () => {
    const { action: _action, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing expectedEffect', () => {
    const { expectedEffect: _ee, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing notes', () => {
    const { notes: _notes, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing sourceIOText', () => {
    const { sourceIOText: _sit, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing position', () => {
    const { position: _pos, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step with non-numeric position.x', () => {
    const tree = makeTree({
      steps: [makeStep({ position: { x: 'bad', y: 0 } as never })],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step with non-numeric position.y', () => {
    const tree = makeTree({
      steps: [makeStep({ position: { x: 0, y: 'bad' } as never })],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step missing manuallyPositioned', () => {
    const { manuallyPositioned: _mp, ...rest } = makeStep();
    const tree = makeTree({ steps: [rest as never] });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects step with non-boolean manuallyPositioned', () => {
    const tree = makeTree({
      steps: [makeStep({ manuallyPositioned: 'yes' as never })],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  // --- Invalid edge cases ---
  it('rejects edge referencing non-existent source step', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' })],
      edges: [{ id: 'e1', source: 'nonexistent', target: 's1' }],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects edge referencing non-existent target step', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' })],
      edges: [{ id: 'e1', source: 's1', target: 'nonexistent' }],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects edge missing id', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ source: 's1', target: 's2' } as never],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects edge with empty string id', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: '', source: 's1', target: 's2' }],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects edge missing source', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: 'e1', target: 's2' } as never],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects edge missing target', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: 'e1', source: 's1' } as never],
    });
    expect(validateTTTree(tree)).toBe(false);
  });

  // --- Multi-step/edge valid case ---
  it('accepts a multi-step chain with branching', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1' }),
        makeStep({ id: 's2' }),
        makeStep({ id: 's3' }),
      ],
      edges: [
        { id: 'e1', source: 's1', target: 's2' },
        { id: 'e2', source: 's1', target: 's3' }, // branching
      ],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  it('accepts convergence (multiple edges to one step)', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1' }),
        makeStep({ id: 's2' }),
        makeStep({ id: 's3' }),
      ],
      edges: [
        { id: 'e1', source: 's1', target: 's3' },
        { id: 'e2', source: 's2', target: 's3' }, // convergence
      ],
    });
    expect(validateTTTree(tree)).toBe(true);
  });

  // --- schemaVersion cases ---
  it('accepts a tree with no schemaVersion (back-compat for pre-versioning data)', () => {
    const tree = makeTree();
    delete (tree as Partial<TTTree>).schemaVersion;
    expect(validateTTTree(tree)).toBe(true);
  });

  it('rejects a tree with a future schemaVersion', () => {
    const tree = makeTree();
    (tree as Record<string, unknown>).schemaVersion = 2;
    expect(validateTTTree(tree)).toBe(false);
  });

  it('rejects a tree with non-numeric schemaVersion', () => {
    const tree = makeTree();
    (tree as Record<string, unknown>).schemaVersion = '1';
    expect(validateTTTree(tree)).toBe(false);
  });
});

describe('checkSchemaVersion', () => {
  it('accepts missing schemaVersion as v1 (back-compat)', () => {
    expect(checkSchemaVersion({ id: 'x' }).ok).toBe(true);
  });

  it('accepts schemaVersion: 1', () => {
    expect(checkSchemaVersion({ schemaVersion: 1 }).ok).toBe(true);
  });

  it('rejects schemaVersion: 2 with the descriptive error', () => {
    const result = checkSchemaVersion({ schemaVersion: 2 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/newer version/i);
  });

  it('rejects non-numeric schemaVersion', () => {
    const result = checkSchemaVersion({ schemaVersion: '1' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/must be a number/i);
  });
});

describe('importTreeFromFile schemaVersion handling', () => {
  function jsonFile(payload: unknown): File {
    return new File([JSON.stringify(payload)], 'tree.json', { type: 'application/json' });
  }

  it('accepts a file with no schemaVersion (back-compat)', async () => {
    const tree = makeTree();
    delete (tree as Partial<TTTree>).schemaVersion;
    const result = await importTreeFromFile(jsonFile(tree));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.tree.schemaVersion).toBe(1);
  });

  it('accepts a file with schemaVersion: 1', async () => {
    const result = await importTreeFromFile(jsonFile(makeTree()));
    expect(result.ok).toBe(true);
  });

  it('rejects schemaVersion: 2 with the descriptive error', async () => {
    const tree = makeTree();
    (tree as Record<string, unknown>).schemaVersion = 2;
    const result = await importTreeFromFile(jsonFile(tree));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/newer version/i);
  });

  it('rejects non-numeric schemaVersion', async () => {
    const tree = makeTree();
    (tree as Record<string, unknown>).schemaVersion = '1';
    const result = await importTreeFromFile(jsonFile(tree));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/must be a number/i);
  });
});
