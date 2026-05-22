import { useMemo } from 'react';
import { useTreeStore } from '../state/treeStore.tsx';
import { validateTree } from '../utils/validation.ts';
import type { ValidationFlag, FlagCategory } from '../utils/validation.ts';

interface ValidationPanelProps {
  onClose: () => void;
}

const CATEGORY_ORDER: FlagCategory[] = ['structural', 'completeness', 'advisory'];

const CATEGORY_LABELS: Record<FlagCategory, string> = {
  structural: 'Structural',
  completeness: 'Completeness',
  advisory: 'Advisory',
};

function groupFlags(flags: ValidationFlag[]): Map<FlagCategory, ValidationFlag[]> {
  const grouped = new Map<FlagCategory, ValidationFlag[]>();
  for (const flag of flags) {
    const list = grouped.get(flag.category) ?? [];
    list.push(flag);
    grouped.set(flag.category, list);
  }
  return grouped;
}

export function ValidationPanel({ onClose }: ValidationPanelProps) {
  const { state } = useTreeStore();

  const result = useMemo(() => {
    if (!state) return null;
    return validateTree(state);
  }, [state]);

  if (!result) return null;

  const { flags, stats } = result;
  const grouped = groupFlags(flags);

  const structuralCount = grouped.get('structural')?.length ?? 0;
  const completenessCount = grouped.get('completeness')?.length ?? 0;
  const advisoryCount = grouped.get('advisory')?.length ?? 0;

  return (
    <div className="validation-panel">
      <div className="validation-panel__header">
        <h2>Validation</h2>
        <button className="validation-panel__close" onClick={onClose} aria-label="Close">&times;</button>
      </div>

      {/* Summary bar */}
      <div className="validation-panel__summary">
        <span className={structuralCount > 0 ? 'validation-panel__warn' : 'validation-panel__ok'}>
          {structuralCount} structural
        </span>
        <span className="validation-panel__sep">&middot;</span>
        <span className={completenessCount > 0 ? 'validation-panel__warn' : 'validation-panel__ok'}>
          {completenessCount} completeness
        </span>
        <span className="validation-panel__sep">&middot;</span>
        <span className={advisoryCount > 0 ? 'validation-panel__info' : 'validation-panel__ok'}>
          {advisoryCount} advisory
        </span>
      </div>

      {/* Flags grouped by category */}
      {flags.length === 0 ? (
        <div className="validation-panel__section">
          <p className="validation-panel__all-ok">No issues found</p>
        </div>
      ) : (
        <>
          {CATEGORY_ORDER.map((cat) => {
            const catFlags = grouped.get(cat);
            if (!catFlags || catFlags.length === 0) return null;
            return (
              <div key={cat} className="validation-panel__section">
                <h3>{CATEGORY_LABELS[cat]}</h3>
                <ul className="validation-panel__list">
                  {catFlags.map((f) => (
                    <li
                      key={f.id}
                      className={`validation-panel__list-item${cat === 'advisory' ? ' validation-panel__list-item--advisory' : ''}`}
                    >
                      {f.message}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </>
      )}

      {/* Tree statistics */}
      <div className="validation-panel__section">
        <h3>Tree Statistics</h3>
        <table className="validation-panel__stats">
          <tbody>
            <tr><td>Steps</td><td>{stats.stepCount}</td></tr>
            <tr><td>Edges</td><td>{stats.edgeCount}</td></tr>
            <tr><td>Entry points</td><td>{stats.entryPoints}</td></tr>
            <tr><td>Terminal points</td><td>{stats.terminalPoints}</td></tr>
            <tr><td>Branch points</td><td>{stats.branchPoints}</td></tr>
            <tr><td>Convergence points</td><td>{stats.convergencePoints}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
