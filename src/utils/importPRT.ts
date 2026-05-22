/**
 * Import utility for PRT Builder JSON files.
 * Extracts intermediate-objective nodes as IO references for TT construction.
 */

import { checkSchemaVersion } from './persistence.ts';

export type PRTImportIO = {
  id: string;
  text: string;
  notes: string;
  sourceInjectionText: string;
};

export type PRTImportResult =
  | { ok: true; treeGoal: string; treeSuccessCriteria: string; ios: PRTImportIO[] }
  | { ok: false; error: string };

function validatePRTTree(data: unknown): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.id !== 'string') return false;
  if (!Array.isArray(obj.nodes)) return false;
  for (const node of obj.nodes) {
    if (typeof node !== 'object' || node === null) return false;
    const n = node as Record<string, unknown>;
    if (typeof n.id !== 'string' || typeof n.text !== 'string' || typeof n.type !== 'string') {
      return false;
    }
  }
  return true;
}

export function parsePRTJSON(text: string): PRTImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  const schema = checkSchemaVersion(parsed);
  if (!schema.ok) {
    return { ok: false, error: schema.error };
  }

  if (!validatePRTTree(parsed)) {
    return {
      ok: false,
      error: 'File does not contain a valid PRT. Expected fields: id, nodes (array with id, text, type).',
    };
  }

  const obj = parsed as Record<string, unknown>;
  const nodes = obj.nodes as Array<Record<string, unknown>>;

  const ios: PRTImportIO[] = nodes
    .filter((n) => n.type === 'intermediate-objective')
    .map((n) => ({
      id: n.id as string,
      text: n.text as string,
      notes: typeof n.notes === 'string' ? n.notes : '',
      sourceInjectionText: typeof n.sourceInjectionText === 'string' ? n.sourceInjectionText : '',
    }));

  if (ios.length === 0) {
    return {
      ok: false,
      error: 'PRT file contains no intermediate-objective nodes. Make sure the PRT has at least one IO.',
    };
  }

  return {
    ok: true,
    treeGoal: typeof obj.goal === 'string' ? obj.goal : '',
    treeSuccessCriteria: typeof obj.successCriteria === 'string' ? obj.successCriteria : '',
    ios,
  };
}

export function importPRTFromFile(file: File): Promise<PRTImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(parsePRTJSON(reader.result as string));
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Failed to read file.' });
    };
    reader.readAsText(file);
  });
}
