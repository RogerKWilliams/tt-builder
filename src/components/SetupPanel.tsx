import { useState, useRef } from 'react';
import { useTreeStore } from '../state/treeStore.tsx';
import { importPRTFromFile } from '../utils/importPRT.ts';
import type { PRTImportIO } from '../utils/importPRT.ts';

interface SetupPanelProps {
  onStartBuilding: () => void;
}

export function SetupPanel({ onStartBuilding }: SetupPanelProps) {
  const { state, dispatch } = useTreeStore();

  // --- Goal section ---
  const [goalText, setGoalText] = useState('');
  const [descriptionText, setDescriptionText] = useState('');

  // --- IO References section ---
  const [importedIOs, setImportedIOs] = useState<PRTImportIO[]>([]);
  const [selectedIOIds, setSelectedIOIds] = useState<Set<string>>(new Set());
  const [manualIOText, setManualIOText] = useState('');
  const [prtError, setPrtError] = useState<string | null>(null);
  const prtFileRef = useRef<HTMLInputElement>(null);

  // --- First Step section (optional) ---
  const [firstStepNeed, setFirstStepNeed] = useState('');
  const [firstStepAction, setFirstStepAction] = useState('');
  const [firstStepEffect, setFirstStepEffect] = useState('');

  // --- Derived ---
  const hasGoal = goalText.trim().length > 0;
  const manualIOLines = manualIOText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const hasSourceIO = selectedIOIds.size > 0 || manualIOLines.length > 0;
  const hasFirstStep = firstStepAction.trim().length > 0;
  const canStart = hasGoal && (hasSourceIO || hasFirstStep);

  // --- PRT Import ---
  const handleImportPRT = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPrtError(null);
    const result = await importPRTFromFile(file);
    if (!result.ok) {
      setPrtError(result.error);
    } else {
      setImportedIOs(result.ios);
      setSelectedIOIds(new Set());
      // Pre-fill goal from PRT if goal is currently empty
      if (!goalText.trim() && result.treeGoal) {
        setGoalText(result.treeGoal);
      }
      if (!descriptionText.trim() && result.treeSuccessCriteria) {
        setDescriptionText(result.treeSuccessCriteria);
      }
    }
    if (prtFileRef.current) prtFileRef.current.value = '';
  };

  const handleToggleIO = (ioId: string) => {
    const next = new Set(selectedIOIds);
    if (next.has(ioId)) {
      next.delete(ioId);
    } else {
      next.add(ioId);
    }
    setSelectedIOIds(next);
  };

  // --- Start Building ---
  const handleStartBuilding = () => {
    if (!state || !canStart) return;

    const selectedIOTexts = importedIOs
      .filter((io) => selectedIOIds.has(io.id))
      .map((io) => io.text);
    const allSourceIOs = [...selectedIOTexts, ...manualIOLines];

    dispatch({
      type: 'UPDATE_META',
      payload: { goal: goalText.trim(), sourceIOs: allSourceIOs },
    });

    if (hasFirstStep) {
      dispatch({
        type: 'BATCH_ADD_STEPS',
        payload: {
          steps: [{
            need: firstStepNeed.trim(),
            action: firstStepAction.trim(),
            expectedEffect: firstStepEffect.trim(),
          }],
        },
      });
    }

    onStartBuilding();
  };

  return (
    <div className="setup-panel">

      {/* --- Section 1: Goal --- */}
      <section className="setup-section">
        <h2>Goal</h2>
        <p className="setup-section__hint">
          What outcome will this Transition Tree achieve? Usually one or more PRT intermediate objectives.
        </p>
        <textarea
          className="setup-textarea"
          placeholder="Describe the goal this transition plan will achieve..."
          value={goalText}
          onChange={(e) => setGoalText(e.target.value)}
          rows={3}
        />
        <label className="setup-section__sublabel">
          Description
          <span className="setup-section__sublabel-hint">
            Optional — scope boundaries, constraints, or success indicators.
          </span>
        </label>
        <textarea
          className="setup-textarea"
          placeholder="Optional context, constraints, or success indicators..."
          value={descriptionText}
          onChange={(e) => setDescriptionText(e.target.value)}
          rows={2}
        />
      </section>

      {/* --- Section 2: IO References --- */}
      <section className="setup-section">
        <h2>IO References</h2>
        <p className="setup-section__hint">
          Select the PRT intermediate objectives this TT covers. These appear as reference context
          while you build. Import from a PRT export, or enter manually.
        </p>

        <div className="setup-section__import-row">
          <label className="btn btn--secondary">
            Import from PRT
            <input
              ref={prtFileRef}
              type="file"
              accept=".json"
              onChange={handleImportPRT}
              hidden
            />
          </label>
        </div>
        {prtError && <p className="setup-error">{prtError}</p>}

        {importedIOs.length > 0 && (
          <div className="io-checklist">
            <p className="io-checklist__label">Select IOs this TT covers:</p>
            {importedIOs.map((io) => (
              <label key={io.id} className="io-checklist__item">
                <input
                  type="checkbox"
                  checked={selectedIOIds.has(io.id)}
                  onChange={() => handleToggleIO(io.id)}
                />
                <div className="io-checklist__content">
                  <span className="io-checklist__text">{io.text}</span>
                  {io.notes && (
                    <span className="io-checklist__notes">{io.notes}</span>
                  )}
                  {io.sourceInjectionText && (
                    <span className="io-checklist__source">
                      From FRT: {io.sourceInjectionText}
                    </span>
                  )}
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="setup-section__manual-io">
          <label className="setup-section__sublabel">
            Additional IOs (one per line)
            <span className="setup-section__sublabel-hint">
              IOs not from a PRT import
            </span>
          </label>
          <textarea
            className="setup-textarea"
            placeholder={"Implement cross-functional review process\nEstablish real-time feedback loop\n..."}
            value={manualIOText}
            onChange={(e) => setManualIOText(e.target.value)}
            rows={4}
          />
          {manualIOLines.length > 0 && (
            <p className="setup-section__count">
              {manualIOLines.length} IO{manualIOLines.length === 1 ? '' : 's'} entered
            </p>
          )}
        </div>
      </section>

      {/* --- Section 3: First Step (optional) --- */}
      <section className="setup-section">
        <h2>First Step <span className="setup-section__optional">(optional)</span></h2>
        <p className="setup-section__hint">
          Seed the canvas with a first step before you start building. The action field is
          sufficient — need and expected effect can be filled on the canvas.
        </p>
        <label className="setup-section__sublabel">Need</label>
        <textarea
          className="setup-textarea setup-textarea--compact"
          placeholder="What condition or gap makes this step necessary?"
          value={firstStepNeed}
          onChange={(e) => setFirstStepNeed(e.target.value)}
          rows={2}
        />
        <label className="setup-section__sublabel">Action</label>
        <textarea
          className="setup-textarea setup-textarea--compact"
          placeholder="What specific action will be taken?"
          value={firstStepAction}
          onChange={(e) => setFirstStepAction(e.target.value)}
          rows={2}
        />
        <label className="setup-section__sublabel">Expected effect</label>
        <textarea
          className="setup-textarea setup-textarea--compact"
          placeholder="What will result from this action?"
          value={firstStepEffect}
          onChange={(e) => setFirstStepEffect(e.target.value)}
          rows={2}
        />
      </section>

      {/* --- Start Building --- */}
      <div className="setup-actions">
        <button
          className="btn btn--primary btn--large"
          onClick={handleStartBuilding}
          disabled={!canStart}
        >
          Start Building
        </button>
        {!canStart && (
          <p className="setup-actions__hint">
            {!hasGoal && 'Enter a goal statement. '}
            {hasGoal && !hasSourceIO && !hasFirstStep && 'Select at least one IO or enter a first step.'}
          </p>
        )}
      </div>
    </div>
  );
}
