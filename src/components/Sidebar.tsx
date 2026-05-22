import { useMemo } from 'react';
import { useTreeStore } from '../state/treeStore.tsx';

interface SidebarProps {
  selectedStepId: string | null;
  onStepSelect: (stepId: string | null) => void;
}

type StepStatus = 'entry' | 'midchain' | 'terminal' | 'isolated';

function getStepStatus(
  stepId: string,
  incomingIds: Set<string>,
  outgoingIds: Set<string>
): StepStatus {
  const hasIn = incomingIds.has(stepId);
  const hasOut = outgoingIds.has(stepId);
  if (!hasIn && !hasOut) return 'isolated';
  if (!hasIn) return 'entry';
  if (!hasOut) return 'terminal';
  return 'midchain';
}

const STATUS_LABELS: Record<StepStatus, string | null> = {
  entry: 'entry',
  midchain: null,
  terminal: 'terminal',
  isolated: 'isolated',
};

export function Sidebar({ selectedStepId, onStepSelect }: SidebarProps) {
  const { state } = useTreeStore();

  const { incomingIds, outgoingIds } = useMemo(() => {
    if (!state) return { incomingIds: new Set<string>(), outgoingIds: new Set<string>() };
    return {
      incomingIds: new Set(state.edges.map((e) => e.target)),
      outgoingIds: new Set(state.edges.map((e) => e.source)),
    };
  }, [state]);

  const stepStatuses = useMemo<Map<string, StepStatus>>(() => {
    if (!state) return new Map();
    const map = new Map<string, StepStatus>();
    for (const step of state.steps) {
      map.set(step.id, getStepStatus(step.id, incomingIds, outgoingIds));
    }
    return map;
  }, [state, incomingIds, outgoingIds]);

  if (!state) return null;

  const totalSteps = state.steps.length;
  const connectedCount = state.steps.filter((s) => stepStatuses.get(s.id) !== 'isolated').length;
  const entryCount = state.steps.filter((s) => {
    const st = stepStatuses.get(s.id);
    return st === 'entry' || st === 'isolated';
  }).length;
  const terminalCount = state.steps.filter((s) => {
    const st = stepStatuses.get(s.id);
    return st === 'terminal' || st === 'isolated';
  }).length;

  return (
    <div className="tt-sidebar">
      <div className="tt-sidebar__summary">
        <div>{totalSteps} step{totalSteps !== 1 ? 's' : ''}</div>
        <div>
          {connectedCount} connected &middot; {entryCount} entr{entryCount !== 1 ? 'ies' : 'y'} &middot; {terminalCount} terminal
        </div>
      </div>

      <div className="tt-sidebar__section">
        <h3 className="tt-sidebar__section-title">Steps</h3>
        {state.steps.length === 0 ? (
          <p className="tt-sidebar__empty">No steps yet</p>
        ) : (
          <ul className="tt-sidebar__list">
            {state.steps.map((step) => {
              const status = stepStatuses.get(step.id) ?? 'isolated';
              const tag = STATUS_LABELS[status];
              return (
                <li
                  key={step.id}
                  className={`tt-sidebar__item ${selectedStepId === step.id ? 'tt-sidebar__item--selected' : ''}`}
                  onClick={() => onStepSelect(step.id)}
                >
                  <span className={`tt-sidebar__dot tt-sidebar__dot--${status}`} />
                  <div className="tt-sidebar__item-body">
                    <span className="tt-sidebar__item-action">
                      {step.action || <em>no action</em>}
                    </span>
                    {step.need && (
                      <span className="tt-sidebar__item-need">{step.need}</span>
                    )}
                    {tag && (
                      <span className={`tt-sidebar__tag tt-sidebar__tag--${status}`}>{tag}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {state.sourceIOs.length > 0 && (
        <div className="tt-sidebar__section">
          <h3 className="tt-sidebar__section-title">Source IOs</h3>
          <ul className="tt-sidebar__io-list">
            {state.sourceIOs.map((io, i) => (
              <li key={i} className="tt-sidebar__source-io">
                {io}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
