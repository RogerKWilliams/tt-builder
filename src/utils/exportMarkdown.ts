import type { TTTree } from '../types/tt.ts';

/**
 * Exports a TTTree as a human-readable Markdown string.
 */
export function exportTreeAsMarkdown(tree: TTTree): string {
  const lines: string[] = [];

  lines.push(...renderHeader(tree));
  lines.push(...renderSourceIOs(tree));
  lines.push(...renderSteps(tree));
  lines.push(...renderSummary(tree));

  return lines.join('\n');
}

// --- Section renderers ---

function renderHeader(tree: TTTree): string[] {
  const lines: string[] = [];
  lines.push(`# TT: ${tree.title}`);
  if (tree.goal) {
    lines.push(`**Goal:** ${tree.goal}`);
  }
  lines.push('');
  return lines;
}

function renderSourceIOs(tree: TTTree): string[] {
  if (tree.sourceIOs.length === 0) return [];
  const lines: string[] = [];
  lines.push('## Source IOs');
  for (const io of tree.sourceIOs) {
    lines.push(`- ${io}`);
  }
  lines.push('');
  return lines;
}

function renderSteps(tree: TTTree): string[] {
  if (tree.steps.length === 0) return [];

  // Build successor/predecessor maps
  const successors = new Map<string, string[]>();
  const predecessors = new Map<string, string[]>();
  for (const step of tree.steps) {
    successors.set(step.id, []);
    predecessors.set(step.id, []);
  }
  for (const edge of tree.edges) {
    successors.get(edge.source)?.push(edge.target);
    predecessors.get(edge.target)?.push(edge.source);
  }

  // BFS from entry steps (no incoming edges) — cycle guard via visited set
  const entryIds = tree.steps
    .filter((s) => (predecessors.get(s.id) ?? []).length === 0)
    .map((s) => s.id);

  const visited = new Set<string>();
  const orderedIds: string[] = [];
  const queue: string[] = [...entryIds];

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    orderedIds.push(id);
    for (const succId of successors.get(id) ?? []) {
      if (!visited.has(succId)) {
        queue.push(succId);
      }
    }
  }

  // Append any steps not reached (e.g., cycles with no external entry)
  for (const step of tree.steps) {
    if (!visited.has(step.id)) {
      orderedIds.push(step.id);
    }
  }

  // Assign step numbers
  const stepNumbers = new Map<string, number>();
  orderedIds.forEach((id, idx) => stepNumbers.set(id, idx + 1));

  const stepMap = new Map(tree.steps.map((s) => [s.id, s]));

  const lines: string[] = [];
  lines.push('## Implementation Steps');

  for (const id of orderedIds) {
    const step = stepMap.get(id);
    if (!step) continue;
    const n = stepNumbers.get(id)!;

    lines.push('');
    lines.push(
      `**Step ${n}:** Need: ${step.need} → Action: ${step.action} → Expected Effect: ${step.expectedEffect}`
    );

    if (step.notes) {
      lines.push(`*Notes:* ${step.notes}`);
    }
    if (step.sourceIOText) {
      lines.push(`*Source IO:* ${step.sourceIOText}`);
    }

    const succs = successors.get(id) ?? [];
    const preds = predecessors.get(id) ?? [];

    if (succs.length > 1) {
      const branchNums = succs
        .map((sid) => `Step ${stepNumbers.get(sid) ?? '?'}`)
        .join(', ');
      lines.push(`*(Branches to: ${branchNums})*`);
    }
    if (preds.length > 1) {
      const convNums = preds
        .map((pid) => `Step ${stepNumbers.get(pid) ?? '?'}`)
        .join(', ');
      lines.push(`*(Converges from: ${convNums})*`);
    }
  }

  lines.push('');
  return lines;
}

function renderSummary(tree: TTTree): string[] {
  const successors = new Map<string, string[]>();
  const predecessors = new Map<string, string[]>();
  for (const step of tree.steps) {
    successors.set(step.id, []);
    predecessors.set(step.id, []);
  }
  for (const edge of tree.edges) {
    successors.get(edge.source)?.push(edge.target);
    predecessors.get(edge.target)?.push(edge.source);
  }

  const entryCount = tree.steps.filter(
    (s) => (predecessors.get(s.id) ?? []).length === 0
  ).length;
  const terminalCount = tree.steps.filter(
    (s) => (successors.get(s.id) ?? []).length === 0
  ).length;
  const branchCount = tree.steps.filter(
    (s) => (successors.get(s.id) ?? []).length > 1
  ).length;
  const convergeCount = tree.steps.filter(
    (s) => (predecessors.get(s.id) ?? []).length > 1
  ).length;

  const lines: string[] = [];
  lines.push('## Summary');
  lines.push(`- **Steps:** ${tree.steps.length}`);
  lines.push(`- **Edges:** ${tree.edges.length}`);
  lines.push(`- **Entry points:** ${entryCount}`);
  lines.push(`- **Terminal points:** ${terminalCount}`);
  lines.push(`- **Branch points:** ${branchCount}`);
  lines.push(`- **Convergence points:** ${convergeCount}`);
  lines.push('');
  return lines;
}

/**
 * Triggers a Markdown file download.
 */
export function downloadMarkdown(tree: TTTree): void {
  const md = exportTreeAsMarkdown(tree);
  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);

  const safeName = tree.title
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `${safeName || 'tt'}-${timestamp}.md`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
