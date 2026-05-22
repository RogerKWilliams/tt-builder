import { describe, it, expect } from 'vitest';
import { treeReducer } from './treeStore.tsx';
import type { TTTree } from '../types/tt.ts';

function makeTree(overrides?: Partial<TTTree>): TTTree {
  return {
    schemaVersion: 1,
    id: 'tree-1',
    title: 'Test TT',
    goal: 'Achieve the transition',
    sourceIOs: [],
    steps: [],
    edges: [],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeStep(overrides?: Partial<TTTree['steps'][number]>): TTTree['steps'][number] {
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

describe('treeReducer', () => {
  // --- CREATE_TREE ---
  it('CREATE_TREE returns a new tree with given title and goal', () => {
    const result = treeReducer(null, {
      type: 'CREATE_TREE',
      payload: { title: 'My TT', goal: 'Implement the change' },
    });
    expect(result).not.toBeNull();
    expect(result!.title).toBe('My TT');
    expect(result!.goal).toBe('Implement the change');
    expect(result!.sourceIOs).toEqual([]);
    expect(result!.steps).toHaveLength(0);
    expect(result!.edges).toHaveLength(0);
    expect(result!.id).toBeTruthy();
    expect(result!.createdAt).toBeTruthy();
    expect(result!.updatedAt).toBeTruthy();
  });

  it('CREATE_TREE accepts optional sourceIOs', () => {
    const result = treeReducer(null, {
      type: 'CREATE_TREE',
      payload: { title: 'My TT', goal: 'Goal', sourceIOs: ['IO-1', 'IO-2'] },
    });
    expect(result!.sourceIOs).toEqual(['IO-1', 'IO-2']);
  });

  it('CREATE_TREE defaults sourceIOs to empty array when omitted', () => {
    const result = treeReducer(null, {
      type: 'CREATE_TREE',
      payload: { title: 'My TT', goal: 'Goal' },
    });
    expect(result!.sourceIOs).toEqual([]);
  });

  // --- SET_TREE ---
  it('SET_TREE replaces state with the provided tree', () => {
    const tree = makeTree({ title: 'Original' });
    const replacement = makeTree({ id: 'tree-2', title: 'Imported' });
    const result = treeReducer(tree, { type: 'SET_TREE', payload: { tree: replacement } });
    expect(result!.id).toBe('tree-2');
    expect(result!.title).toBe('Imported');
  });

  it('SET_TREE works from null state', () => {
    const tree = makeTree();
    const result = treeReducer(null, { type: 'SET_TREE', payload: { tree } });
    expect(result!.id).toBe('tree-1');
  });

  // --- UPDATE_META ---
  it('UPDATE_META updates title', () => {
    const tree = makeTree({ title: 'Old Title' });
    const result = treeReducer(tree, {
      type: 'UPDATE_META',
      payload: { title: 'New Title' },
    });
    expect(result!.title).toBe('New Title');
    expect(result!.goal).toBe('Achieve the transition'); // unchanged
    expect(result!.updatedAt).not.toBe(tree.updatedAt);
  });

  it('UPDATE_META updates goal', () => {
    const tree = makeTree({ goal: 'Old goal' });
    const result = treeReducer(tree, {
      type: 'UPDATE_META',
      payload: { goal: 'New goal' },
    });
    expect(result!.goal).toBe('New goal');
    expect(result!.title).toBe('Test TT'); // unchanged
  });

  it('UPDATE_META updates sourceIOs', () => {
    const tree = makeTree({ sourceIOs: ['IO-1'] });
    const result = treeReducer(tree, {
      type: 'UPDATE_META',
      payload: { sourceIOs: ['IO-A', 'IO-B'] },
    });
    expect(result!.sourceIOs).toEqual(['IO-A', 'IO-B']);
  });

  it('UPDATE_META on null state returns null', () => {
    const result = treeReducer(null, {
      type: 'UPDATE_META',
      payload: { title: 'Anything' },
    });
    expect(result).toBeNull();
  });

  // --- ADD_STEP ---
  it('ADD_STEP adds a step with all fields', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'ADD_STEP',
      payload: {
        need: 'We need capacity',
        action: 'Hire staff',
        expectedEffect: 'Capacity increased',
        notes: 'Budget approved',
        sourceIOText: 'IO: Increase capacity',
      },
    });
    expect(result!.steps).toHaveLength(1);
    expect(result!.steps[0].need).toBe('We need capacity');
    expect(result!.steps[0].action).toBe('Hire staff');
    expect(result!.steps[0].expectedEffect).toBe('Capacity increased');
    expect(result!.steps[0].notes).toBe('Budget approved');
    expect(result!.steps[0].sourceIOText).toBe('IO: Increase capacity');
    expect(result!.steps[0].id).toBeTruthy();
    expect(result!.steps[0].manuallyPositioned).toBe(false);
  });

  it('ADD_STEP defaults all string fields to empty string', () => {
    const tree = makeTree();
    const result = treeReducer(tree, { type: 'ADD_STEP', payload: {} });
    expect(result!.steps[0].need).toBe('');
    expect(result!.steps[0].action).toBe('');
    expect(result!.steps[0].expectedEffect).toBe('');
    expect(result!.steps[0].notes).toBe('');
    expect(result!.steps[0].sourceIOText).toBe('');
  });

  it('ADD_STEP with explicit position uses that position', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'ADD_STEP',
      payload: { position: { x: 100, y: 200 } },
    });
    expect(result!.steps[0].position).toEqual({ x: 100, y: 200 });
  });

  it('ADD_STEP without position defaults to {x:0, y:0}', () => {
    const tree = makeTree();
    const result = treeReducer(tree, { type: 'ADD_STEP', payload: {} });
    expect(result!.steps[0].position).toEqual({ x: 0, y: 0 });
  });

  it('ADD_STEP on null state returns null', () => {
    const result = treeReducer(null, { type: 'ADD_STEP', payload: { action: 'Do something' } });
    expect(result).toBeNull();
  });

  it('ADD_STEP updates updatedAt', () => {
    const tree = makeTree();
    const result = treeReducer(tree, { type: 'ADD_STEP', payload: {} });
    expect(result!.updatedAt).not.toBe(tree.updatedAt);
  });

  it('ADD_STEP uses provided id when given', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'ADD_STEP',
      payload: { id: 'custom-id-123', need: 'Pre-filled need' },
    });
    expect(result!.steps[0].id).toBe('custom-id-123');
    expect(result!.steps[0].need).toBe('Pre-filled need');
  });

  it('ADD_STEP generates a uuid when id is not provided', () => {
    const tree = makeTree();
    const result = treeReducer(tree, { type: 'ADD_STEP', payload: {} });
    expect(result!.steps[0].id).toBeTruthy();
    expect(result!.steps[0].id).not.toBe('custom-id-123');
  });

  it('ADD_STEP sets manuallyPositioned to true when provided', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'ADD_STEP',
      payload: { manuallyPositioned: true, position: { x: 300, y: 400 } },
    });
    expect(result!.steps[0].manuallyPositioned).toBe(true);
    expect(result!.steps[0].position).toEqual({ x: 300, y: 400 });
  });

  it('ADD_STEP defaults manuallyPositioned to false when omitted', () => {
    const tree = makeTree();
    const result = treeReducer(tree, { type: 'ADD_STEP', payload: {} });
    expect(result!.steps[0].manuallyPositioned).toBe(false);
  });

  // --- REMOVE_STEP ---
  it('REMOVE_STEP removes the step', () => {
    const tree = makeTree({
      steps: [
        makeStep({ id: 's1' }),
        makeStep({ id: 's2', need: 'Step 2' }),
      ],
    });
    const result = treeReducer(tree, { type: 'REMOVE_STEP', payload: { stepId: 's1' } });
    expect(result!.steps).toHaveLength(1);
    expect(result!.steps[0].id).toBe('s2');
  });

  it('REMOVE_STEP cascades to connected edges (source)', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' }), makeStep({ id: 's3' })],
      edges: [
        { id: 'e1', source: 's1', target: 's2' },
        { id: 'e2', source: 's2', target: 's3' },
      ],
    });
    const result = treeReducer(tree, { type: 'REMOVE_STEP', payload: { stepId: 's2' } });
    expect(result!.steps).toHaveLength(2);
    expect(result!.edges).toHaveLength(0); // both edges removed
  });

  it('REMOVE_STEP cascades to connected edges (target)', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' }), makeStep({ id: 's3' })],
      edges: [
        { id: 'e1', source: 's1', target: 's2' },
        { id: 'e2', source: 's2', target: 's3' },
      ],
    });
    const result = treeReducer(tree, { type: 'REMOVE_STEP', payload: { stepId: 's1' } });
    expect(result!.steps).toHaveLength(2);
    expect(result!.edges).toHaveLength(1);
    expect(result!.edges[0].id).toBe('e2'); // only unrelated edge survives
  });

  it('REMOVE_STEP only removes edges connected to deleted step', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' }), makeStep({ id: 's3' })],
      edges: [
        { id: 'e1', source: 's1', target: 's2' },
        { id: 'e2', source: 's2', target: 's3' },
      ],
    });
    const result = treeReducer(tree, { type: 'REMOVE_STEP', payload: { stepId: 's3' } });
    expect(result!.edges).toHaveLength(1);
    expect(result!.edges[0].id).toBe('e1');
  });

  it('REMOVE_STEP on null state returns null', () => {
    const result = treeReducer(null, { type: 'REMOVE_STEP', payload: { stepId: 's1' } });
    expect(result).toBeNull();
  });

  // --- UPDATE_STEP ---
  it('UPDATE_STEP updates action field', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1', action: 'Old action' })] });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { action: 'New action' } },
    });
    expect(result!.steps[0].action).toBe('New action');
  });

  it('UPDATE_STEP updates need field', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1' })] });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { need: 'Updated need' } },
    });
    expect(result!.steps[0].need).toBe('Updated need');
  });

  it('UPDATE_STEP updates expectedEffect field', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1' })] });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { expectedEffect: 'New effect' } },
    });
    expect(result!.steps[0].expectedEffect).toBe('New effect');
  });

  it('UPDATE_STEP sets manuallyPositioned and position', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1' })] });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { position: { x: 50, y: 80 }, manuallyPositioned: true } },
    });
    expect(result!.steps[0].position).toEqual({ x: 50, y: 80 });
    expect(result!.steps[0].manuallyPositioned).toBe(true);
  });

  it('UPDATE_STEP does not affect other steps', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1', action: 'Step 1' }), makeStep({ id: 's2', action: 'Step 2' })],
    });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { action: 'Updated' } },
    });
    expect(result!.steps[1].action).toBe('Step 2'); // unchanged
  });

  it('UPDATE_STEP on null state returns null', () => {
    const result = treeReducer(null, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { action: 'X' } },
    });
    expect(result).toBeNull();
  });

  it('UPDATE_STEP updates updatedAt', () => {
    const tree = makeTree({ steps: [makeStep()] });
    const result = treeReducer(tree, {
      type: 'UPDATE_STEP',
      payload: { stepId: 's1', updates: { action: 'X' } },
    });
    expect(result!.updatedAt).not.toBe(tree.updatedAt);
  });

  // --- BATCH_ADD_STEPS ---
  it('BATCH_ADD_STEPS adds multiple steps', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'BATCH_ADD_STEPS',
      payload: {
        steps: [
          { need: 'Need A', action: 'Do A', expectedEffect: 'A done' },
          { need: 'Need B', action: 'Do B', expectedEffect: 'B done' },
          { need: 'Need C', action: 'Do C', expectedEffect: 'C done' },
        ],
      },
    });
    expect(result!.steps).toHaveLength(3);
    expect(result!.steps[0].need).toBe('Need A');
    expect(result!.steps[1].action).toBe('Do B');
    expect(result!.steps[2].expectedEffect).toBe('C done');
    // All IDs unique
    expect(new Set(result!.steps.map((s) => s.id)).size).toBe(3);
  });

  it('BATCH_ADD_STEPS preserves existing steps', () => {
    const tree = makeTree({ steps: [makeStep({ id: 'existing-1' })] });
    const result = treeReducer(tree, {
      type: 'BATCH_ADD_STEPS',
      payload: { steps: [{ action: 'New step' }] },
    });
    expect(result!.steps).toHaveLength(2);
    expect(result!.steps[0].id).toBe('existing-1');
  });

  it('BATCH_ADD_STEPS defaults all string fields to empty string', () => {
    const tree = makeTree();
    const result = treeReducer(tree, {
      type: 'BATCH_ADD_STEPS',
      payload: { steps: [{}] },
    });
    expect(result!.steps[0].need).toBe('');
    expect(result!.steps[0].action).toBe('');
    expect(result!.steps[0].expectedEffect).toBe('');
    expect(result!.steps[0].notes).toBe('');
    expect(result!.steps[0].sourceIOText).toBe('');
    expect(result!.steps[0].manuallyPositioned).toBe(false);
  });

  it('BATCH_ADD_STEPS on null state returns null', () => {
    const result = treeReducer(null, {
      type: 'BATCH_ADD_STEPS',
      payload: { steps: [{ action: 'A' }] },
    });
    expect(result).toBeNull();
  });

  // --- ADD_EDGE ---
  it('ADD_EDGE creates an edge between two steps', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
    });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's2' },
    });
    expect(result!.edges).toHaveLength(1);
    expect(result!.edges[0].source).toBe('s1');
    expect(result!.edges[0].target).toBe('s2');
    expect(result!.edges[0].id).toBeTruthy();
  });

  it('ADD_EDGE rejects self-loops', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1' })] });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's1' },
    });
    expect(result!.edges).toHaveLength(0);
  });

  it('ADD_EDGE rejects duplicate edges (same source+target)', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: 'e1', source: 's1', target: 's2' }],
    });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's2' },
    });
    expect(result!.edges).toHaveLength(1); // no duplicate added
  });

  it('ADD_EDGE allows reverse direction of existing edge', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
      edges: [{ id: 'e1', source: 's1', target: 's2' }],
    });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's2', target: 's1' },
    });
    expect(result!.edges).toHaveLength(2);
  });

  it('ADD_EDGE accepts optional sourceHandle and targetHandle', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
    });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's2', sourceHandle: 'bottom', targetHandle: 'top' },
    });
    expect(result!.edges[0].sourceHandle).toBe('bottom');
    expect(result!.edges[0].targetHandle).toBe('top');
  });

  it('ADD_EDGE on null state returns null', () => {
    const result = treeReducer(null, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's2' },
    });
    expect(result).toBeNull();
  });

  it('ADD_EDGE updates updatedAt', () => {
    const tree = makeTree({
      steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })],
    });
    const result = treeReducer(tree, {
      type: 'ADD_EDGE',
      payload: { source: 's1', target: 's2' },
    });
    expect(result!.updatedAt).not.toBe(tree.updatedAt);
  });

  // --- REMOVE_EDGE ---
  it('REMOVE_EDGE removes the edge by id', () => {
    const tree = makeTree({
      edges: [
        { id: 'e1', source: 's1', target: 's2' },
        { id: 'e2', source: 's2', target: 's3' },
      ],
    });
    const result = treeReducer(tree, { type: 'REMOVE_EDGE', payload: { edgeId: 'e1' } });
    expect(result!.edges).toHaveLength(1);
    expect(result!.edges[0].id).toBe('e2');
  });

  it('REMOVE_EDGE on null state returns null', () => {
    const result = treeReducer(null, { type: 'REMOVE_EDGE', payload: { edgeId: 'e1' } });
    expect(result).toBeNull();
  });

  it('REMOVE_EDGE updates updatedAt', () => {
    const tree = makeTree({
      edges: [{ id: 'e1', source: 's1', target: 's2' }],
    });
    const result = treeReducer(tree, { type: 'REMOVE_EDGE', payload: { edgeId: 'e1' } });
    expect(result!.updatedAt).not.toBe(tree.updatedAt);
  });

  // --- updatedAt ---
  it('all mutating actions update updatedAt', () => {
    const tree = makeTree({ steps: [makeStep({ id: 's1' }), makeStep({ id: 's2' })] });
    const actions: Parameters<typeof treeReducer>[1][] = [
      { type: 'UPDATE_META', payload: { title: 'X' } },
      { type: 'ADD_STEP', payload: { action: 'A' } },
      { type: 'ADD_EDGE', payload: { source: 's1', target: 's2' } },
    ];
    for (const action of actions) {
      const result = treeReducer(tree, action);
      expect(result!.updatedAt).not.toBe(tree.updatedAt);
    }
  });
});
