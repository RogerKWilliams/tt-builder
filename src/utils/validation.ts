import type { TTTree } from '../types/tt.ts';

export type FlagCategory = 'structural' | 'completeness' | 'advisory';

export type ValidationFlag = {
  id: string;
  category: FlagCategory;
  message: string;
  targetId?: string;
};

export type ValidationStats = {
  stepCount: number;
  edgeCount: number;
  branchPoints: number;       // steps with 2+ outgoing edges
  convergencePoints: number;  // steps with 2+ incoming edges
  entryPoints: number;        // steps with no incoming edges
  terminalPoints: number;     // steps with no outgoing edges
};

export type ValidationResult = {
  flags: ValidationFlag[];
  stats: ValidationStats;
};

function truncate(text: string, maxLen = 40): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1).trimEnd() + '\u2026';
}

export function validateTree(tree: TTTree): ValidationResult {
  const { steps, edges, sourceIOs } = tree;
  const flags: ValidationFlag[] = [];

  // Build outgoing/incoming edge counts per step
  const outgoing = new Map<string, number>();
  const incoming = new Map<string, number>();
  for (const s of steps) {
    outgoing.set(s.id, 0);
    incoming.set(s.id, 0);
  }
  for (const e of edges) {
    outgoing.set(e.source, (outgoing.get(e.source) ?? 0) + 1);
    incoming.set(e.target, (incoming.get(e.target) ?? 0) + 1);
  }

  // --- Structural: empty fields ---
  for (const step of steps) {
    const label = truncate(step.action || step.need || step.expectedEffect || step.id, 30);
    if (!step.need.trim()) {
      flags.push({
        id: `empty-need-${step.id}`,
        category: 'structural',
        message: `Step "${label}": Need is empty`,
        targetId: step.id,
      });
    }
    if (!step.action.trim()) {
      flags.push({
        id: `empty-action-${step.id}`,
        category: 'structural',
        message: `Step "${label}": Action is empty`,
        targetId: step.id,
      });
    }
    if (!step.expectedEffect.trim()) {
      flags.push({
        id: `empty-effect-${step.id}`,
        category: 'structural',
        message: `Step "${label}": Expected Effect is empty`,
        targetId: step.id,
      });
    }
  }

  // --- Structural: disconnected steps (no edges at all, only flagged when tree has multiple steps) ---
  if (steps.length > 1) {
    for (const step of steps) {
      const out = outgoing.get(step.id) ?? 0;
      const inc = incoming.get(step.id) ?? 0;
      if (out === 0 && inc === 0) {
        flags.push({
          id: `disconnected-${step.id}`,
          category: 'structural',
          message: `Step "${truncate(step.action || step.id, 40)}" is disconnected`,
          targetId: step.id,
        });
      }
    }
  }

  // --- Completeness: no entry step ---
  const entrySteps = steps.filter((s) => (incoming.get(s.id) ?? 0) === 0);
  if (steps.length > 0 && entrySteps.length === 0) {
    flags.push({
      id: 'no-entry-step',
      category: 'completeness',
      message: 'No entry step — every step has an incoming edge (possible cycle or disconnected graph)',
    });
  }

  // --- Completeness: unaddressed sourceIOs ---
  const terminalSteps = steps.filter((s) => (outgoing.get(s.id) ?? 0) === 0);
  for (const io of sourceIOs) {
    const ioNorm = io.trim().toLowerCase();
    if (!ioNorm) continue;
    const addressed = terminalSteps.some(
      (s) => s.expectedEffect.trim().toLowerCase() === ioNorm
    );
    if (!addressed) {
      flags.push({
        id: `unaddressed-io-${ioNorm.slice(0, 30).replace(/\s+/g, '-')}`,
        category: 'completeness',
        message: `Source IO not addressed: "${truncate(io, 50)}"`,
      });
    }
  }

  // --- Advisory: steps without notes ---
  for (const step of steps) {
    if (!step.notes.trim()) {
      flags.push({
        id: `no-notes-${step.id}`,
        category: 'advisory',
        message: `Step "${truncate(step.action || step.id, 40)}" has no notes`,
        targetId: step.id,
      });
    }
  }

  // --- Stats ---
  const stats: ValidationStats = {
    stepCount: steps.length,
    edgeCount: edges.length,
    branchPoints: steps.filter((s) => (outgoing.get(s.id) ?? 0) >= 2).length,
    convergencePoints: steps.filter((s) => (incoming.get(s.id) ?? 0) >= 2).length,
    entryPoints: entrySteps.length,
    terminalPoints: terminalSteps.length,
  };

  return { flags, stats };
}
