import { describe, it, expect } from 'vitest';
import { computeLayout } from './layout.ts';
import type { TTStep, TTEdge } from '../types/tt.ts';

// --- Helpers ---

function makeStep(id: string, overrides: Partial<TTStep> = {}): TTStep {
  return {
    id,
    need: '',
    action: '',
    expectedEffect: '',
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

// --- Tests ---

describe('computeLayout', () => {
  it('returns empty positions for empty input', () => {
    const result = computeLayout([], []);
    expect(result.positions.size).toBe(0);
  });

  it('single step — gets a position', () => {
    const steps = [makeStep('a')];
    const result = computeLayout(steps, []);
    expect(result.positions.has('a')).toBe(true);
  });

  describe('linear chain', () => {
    it('positions steps top-to-bottom (increasing Y)', () => {
      // a → b → c → d → e
      const steps = ['a', 'b', 'c', 'd', 'e'].map((id) => makeStep(id));
      const edges = [
        makeEdge('e1', 'a', 'b'),
        makeEdge('e2', 'b', 'c'),
        makeEdge('e3', 'c', 'd'),
        makeEdge('e4', 'd', 'e'),
      ];
      const { positions } = computeLayout(steps, edges);

      // Every step must have a position
      for (const s of steps) {
        expect(positions.has(s.id)).toBe(true);
      }

      // Y values should be strictly increasing from a → b → c → d → e
      const ys = ['a', 'b', 'c', 'd', 'e'].map((id) => positions.get(id)!.y);
      for (let i = 1; i < ys.length; i++) {
        expect(ys[i]).toBeGreaterThan(ys[i - 1]);
      }
    });

    it('three-step chain assigns distinct positions', () => {
      const steps = [makeStep('a'), makeStep('b'), makeStep('c')];
      const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')];
      const { positions } = computeLayout(steps, edges);

      const posA = positions.get('a')!;
      const posB = positions.get('b')!;
      const posC = positions.get('c')!;

      expect(posA).toBeDefined();
      expect(posB).toBeDefined();
      expect(posC).toBeDefined();

      // Strictly increasing Y
      expect(posB.y).toBeGreaterThan(posA.y);
      expect(posC.y).toBeGreaterThan(posB.y);
    });
  });

  describe('branch', () => {
    it('one step with two children — children are side by side (same Y, different X)', () => {
      // a → b
      // a → c
      const steps = [makeStep('a'), makeStep('b'), makeStep('c')];
      const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'a', 'c')];
      const { positions } = computeLayout(steps, edges);

      const posA = positions.get('a')!;
      const posB = positions.get('b')!;
      const posC = positions.get('c')!;

      expect(posA).toBeDefined();
      expect(posB).toBeDefined();
      expect(posC).toBeDefined();

      // Children are below the parent
      expect(posB.y).toBeGreaterThan(posA.y);
      expect(posC.y).toBeGreaterThan(posA.y);

      // Children share roughly the same rank (Y within one card height of each other)
      expect(Math.abs(posB.y - posC.y)).toBeLessThan(180);

      // Children are horizontally separated
      expect(Math.abs(posB.x - posC.x)).toBeGreaterThan(100);
    });
  });

  describe('convergence', () => {
    it('two steps converging on one — parents are at same rank, child is below both', () => {
      // a → c
      // b → c
      const steps = [makeStep('a'), makeStep('b'), makeStep('c')];
      const edges = [makeEdge('e1', 'a', 'c'), makeEdge('e2', 'b', 'c')];
      const { positions } = computeLayout(steps, edges);

      const posA = positions.get('a')!;
      const posB = positions.get('b')!;
      const posC = positions.get('c')!;

      // c must be below both a and b
      expect(posC.y).toBeGreaterThan(posA.y);
      expect(posC.y).toBeGreaterThan(posB.y);

      // a and b share roughly the same rank
      expect(Math.abs(posA.y - posB.y)).toBeLessThan(180);
    });
  });

  describe('manual position preservation', () => {
    it('manuallyPositioned steps keep their exact position', () => {
      const steps = [
        makeStep('a', { manuallyPositioned: true, position: { x: 500, y: 600 } }),
        makeStep('b'),
        makeStep('c'),
      ];
      const edges = [makeEdge('e1', 'b', 'c')];
      const { positions } = computeLayout(steps, edges);

      // 'a' must be at its exact manual position
      expect(positions.get('a')).toEqual({ x: 500, y: 600 });
    });

    it('all manual steps — returns their exact positions, nothing else moved', () => {
      const steps = [
        makeStep('a', { manuallyPositioned: true, position: { x: 100, y: 200 } }),
        makeStep('b', { manuallyPositioned: true, position: { x: 400, y: 200 } }),
      ];
      const edges = [makeEdge('e1', 'a', 'b')];
      const { positions } = computeLayout(steps, edges);

      expect(positions.get('a')).toEqual({ x: 100, y: 200 });
      expect(positions.get('b')).toEqual({ x: 400, y: 200 });
    });
  });

  describe('staging grid for disconnected steps', () => {
    it('single disconnected step gets a position', () => {
      const steps = [makeStep('lone')];
      const { positions } = computeLayout(steps, []);
      expect(positions.has('lone')).toBe(true);
    });

    it('disconnected steps get distinct positions', () => {
      const steps = [makeStep('x'), makeStep('y'), makeStep('z')];
      const { positions } = computeLayout(steps, []);

      expect(positions.has('x')).toBe(true);
      expect(positions.has('y')).toBe(true);
      expect(positions.has('z')).toBe(true);

      // All positions should be distinct
      const posArray = ['x', 'y', 'z'].map((id) => positions.get(id)!);
      const coordStrings = posArray.map((p) => `${p.x},${p.y}`);
      const unique = new Set(coordStrings);
      expect(unique.size).toBe(3);
    });
  });

  describe('mixed connected and disconnected', () => {
    it('disconnected steps are placed below the connected graph', () => {
      // Connected: a → b → c
      // Disconnected: x, y
      const steps = [
        makeStep('a'),
        makeStep('b'),
        makeStep('c'),
        makeStep('x'),
        makeStep('y'),
      ];
      const edges = [makeEdge('e1', 'a', 'b'), makeEdge('e2', 'b', 'c')];
      const { positions } = computeLayout(steps, edges);

      // All five steps have positions
      for (const s of steps) {
        expect(positions.has(s.id)).toBe(true);
      }

      // Bottom of the connected graph
      const connectedMaxY = Math.max(
        positions.get('a')!.y,
        positions.get('b')!.y,
        positions.get('c')!.y
      );

      // Disconnected steps must be clearly below
      expect(positions.get('x')!.y).toBeGreaterThan(connectedMaxY);
      expect(positions.get('y')!.y).toBeGreaterThan(connectedMaxY);
    });
  });
});
