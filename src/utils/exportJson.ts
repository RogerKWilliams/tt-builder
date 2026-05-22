import type { TTTree } from '../types/tt.ts';

/**
 * Exports a TTTree as a downloadable JSON file.
 */
export function exportTreeAsJson(tree: TTTree): void {
  const versioned: TTTree = { ...tree, schemaVersion: 1 };
  const json = JSON.stringify(versioned, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().slice(0, 10);
  const safeName = tree.title
    .replace(/[^a-zA-Z0-9_\- ]/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
  const filename = `${safeName || 'tt-export'}-tt-${timestamp}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
