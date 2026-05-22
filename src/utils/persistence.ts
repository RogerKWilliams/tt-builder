import type { TTTree } from '../types/tt.ts';

export type ImportResult =
  | { ok: true; tree: TTTree }
  | { ok: false; error: string };

export type SchemaCheckResult =
  | { ok: true; version: 1 }
  | { ok: false; error: string };

/**
 * Validates the schemaVersion field. Missing → treated as v1 (back-compat for
 * pre-versioning user data). Present and 1 → accepted. Anything else → rejected.
 */
export function checkSchemaVersion(obj: unknown): SchemaCheckResult {
  if (!obj || typeof obj !== 'object') {
    return { ok: false, error: 'Not a valid object.' };
  }
  const t = obj as Record<string, unknown>;
  if (t.schemaVersion === undefined) return { ok: true, version: 1 };
  if (typeof t.schemaVersion !== 'number') {
    return { ok: false, error: 'schemaVersion must be a number.' };
  }
  if (t.schemaVersion > 1) {
    return {
      ok: false,
      error: 'This file was created with a newer version of the tool. Please update.',
    };
  }
  if (t.schemaVersion < 1) {
    return { ok: false, error: 'schemaVersion must be >= 1.' };
  }
  return { ok: true, version: 1 };
}

/**
 * Validates a parsed object as a valid TTTree.
 */
export function validateTTTree(obj: unknown): obj is TTTree {
  if (!obj || typeof obj !== 'object') return false;
  const t = obj as Record<string, unknown>;

  const schema = checkSchemaVersion(obj);
  if (!schema.ok) return false;

  // Required top-level string fields
  if (typeof t.id !== 'string' || t.id === '') return false;
  if (typeof t.title !== 'string') return false;
  if (typeof t.goal !== 'string') return false;
  if (typeof t.createdAt !== 'string') return false;
  if (typeof t.updatedAt !== 'string') return false;

  // sourceIOs must be an array of strings
  if (!Array.isArray(t.sourceIOs)) return false;
  for (const io of t.sourceIOs) {
    if (typeof io !== 'string') return false;
  }

  if (!Array.isArray(t.steps)) return false;
  if (!Array.isArray(t.edges)) return false;

  // Collect step IDs for edge reference validation
  const stepIds = new Set<string>();

  for (const step of t.steps) {
    if (!step || typeof step !== 'object') return false;
    const s = step as Record<string, unknown>;
    if (typeof s.id !== 'string' || s.id === '') return false;
    if (typeof s.need !== 'string') return false;
    if (typeof s.action !== 'string') return false;
    if (typeof s.expectedEffect !== 'string') return false;
    if (typeof s.notes !== 'string') return false;
    if (typeof s.sourceIOText !== 'string') return false;
    // position is required
    if (!s.position || typeof s.position !== 'object') return false;
    const pos = s.position as Record<string, unknown>;
    if (typeof pos.x !== 'number' || typeof pos.y !== 'number') return false;
    // manuallyPositioned is required
    if (typeof s.manuallyPositioned !== 'boolean') return false;

    stepIds.add(s.id as string);
  }

  for (const edge of t.edges) {
    if (!edge || typeof edge !== 'object') return false;
    const e = edge as Record<string, unknown>;
    if (typeof e.id !== 'string' || e.id === '') return false;
    if (typeof e.source !== 'string') return false;
    if (typeof e.target !== 'string') return false;

    // Edge references must point to existing steps
    if (!stepIds.has(e.source as string)) return false;
    if (!stepIds.has(e.target as string)) return false;
  }

  return true;
}

/**
 * Reads a File object and parses/validates it as a TTTree.
 */
export function importTreeFromFile(file: File): Promise<ImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        const schema = checkSchemaVersion(parsed);
        if (!schema.ok) {
          resolve({ ok: false, error: schema.error });
          return;
        }
        if (!validateTTTree(parsed)) {
          resolve({
            ok: false,
            error: 'File does not contain a valid TT tree. Expected fields: id, title, goal, sourceIOs, steps, edges, createdAt, updatedAt. Check that step fields are complete (need, action, expectedEffect, notes, sourceIOText, position, manuallyPositioned) and edge references point to existing steps.',
          });
          return;
        }
        resolve({ ok: true, tree: { ...parsed, schemaVersion: 1 } as TTTree });
      } catch {
        resolve({ ok: false, error: 'File is not valid JSON.' });
      }
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Failed to read file.' });
    };
    reader.readAsText(file);
  });
}
