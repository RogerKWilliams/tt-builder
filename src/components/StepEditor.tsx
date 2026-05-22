import { useState, useEffect, useRef, useCallback } from 'react';
import { useTreeStore } from '../state/treeStore.tsx';

interface StepEditorProps {
  stepId: string;
  onClose: () => void;
}

export function StepEditor({ stepId, onClose }: StepEditorProps) {
  const { state, dispatch } = useTreeStore();
  const step = state?.steps.find((s) => s.id === stepId);

  const [needDraft, setNeedDraft] = useState('');
  const [actionDraft, setActionDraft] = useState('');
  const [effectDraft, setEffectDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);

  const actionRef = useRef<HTMLTextAreaElement>(null);

  // Sync drafts when the edited step changes (step ID switch resets all drafts)
  useEffect(() => {
    if (!step) return;
    setNeedDraft(step.need);
    setActionDraft(step.action);
    setEffectDraft(step.expectedEffect);
    setNotesDraft(step.notes);
    setNotesOpen(step.notes.trim().length > 0);
  }, [stepId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus action field on step change
  useEffect(() => {
    const t = setTimeout(() => actionRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [stepId]);

  const commitField = useCallback(
    (field: 'need' | 'action' | 'expectedEffect' | 'notes', value: string) => {
      dispatch({ type: 'UPDATE_STEP', payload: { stepId, updates: { [field]: value } } });
    },
    [stepId, dispatch],
  );

  const handleEscape = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      (e.currentTarget as HTMLTextAreaElement).blur();
      onClose();
    }
  };

  if (!step) return null;

  const hasNotes = notesDraft.trim().length > 0 || step.notes.trim().length > 0;

  return (
    <div className="step-editor">
      <div className="step-editor__header">
        <span className="step-editor__title">Edit Step</span>
        <button className="step-editor__close" onClick={onClose} aria-label="Close editor">
          ✕
        </button>
      </div>

      <div className="step-editor__field">
        <label className="step-editor__label">Need</label>
        <textarea
          className="step-editor__textarea"
          value={needDraft}
          onChange={(e) => setNeedDraft(e.target.value)}
          onBlur={() => commitField('need', needDraft.trim())}
          onKeyDown={handleEscape}
          rows={2}
        />
      </div>

      <div className="step-editor__field">
        <label className="step-editor__label">Action</label>
        <textarea
          ref={actionRef}
          className="step-editor__textarea"
          value={actionDraft}
          onChange={(e) => setActionDraft(e.target.value)}
          onBlur={() => commitField('action', actionDraft.trim())}
          onKeyDown={handleEscape}
          rows={2}
        />
      </div>

      <div className="step-editor__field">
        <label className="step-editor__label">Expected Effect</label>
        <textarea
          className="step-editor__textarea"
          value={effectDraft}
          onChange={(e) => setEffectDraft(e.target.value)}
          onBlur={() => commitField('expectedEffect', effectDraft.trim())}
          onKeyDown={handleEscape}
          rows={2}
        />
      </div>

      <div className="step-editor__notes-section">
        <button
          className="step-editor__notes-toggle"
          onClick={() => setNotesOpen((o) => !o)}
        >
          Notes{hasNotes ? ' ✎' : ''} {notesOpen ? '▾' : '▸'}
        </button>
        {notesOpen && (
          <textarea
            className="step-editor__textarea step-editor__textarea--notes"
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={() => commitField('notes', notesDraft.trim())}
            onKeyDown={handleEscape}
            placeholder="Add notes…"
            rows={3}
          />
        )}
      </div>

      {step.sourceIOText && (
        <div className="step-editor__source-io">
          <span className="step-editor__source-io-label">Source IO:</span>
          <span className="step-editor__source-io-text">{step.sourceIOText}</span>
        </div>
      )}
    </div>
  );
}
