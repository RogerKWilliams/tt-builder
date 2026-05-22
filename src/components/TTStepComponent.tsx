import { useState, useRef, useEffect, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';

type EditableField = 'need' | 'action' | 'expectedEffect';

interface TTStepData {
  need: string;
  action: string;
  expectedEffect: string;
  notes: string;
  isEntry: boolean;
  onFieldChange: (id: string, field: EditableField | 'notes', value: string) => void;
  onDelete: (id: string) => void;
  onAddNextStep: (id: string) => void;
}

export function TTStepComponent({ id, data, selected }: NodeProps) {
  const { need, action, expectedEffect, notes, isEntry, onFieldChange, onDelete, onAddNextStep } =
    data as unknown as TTStepData;

  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [editValue, setEditValue] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu]);

  useEffect(() => {
    if (editingField && textareaRef.current) {
      const ta = textareaRef.current;
      ta.focus();
      ta.selectionStart = ta.value.length;
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    }
  }, [editingField]);

  const startEditing = useCallback((field: EditableField, value: string) => {
    setEditValue(value);
    setEditingField(field);
  }, []);

  const commitEdit = useCallback(() => {
    if (!editingField) return;
    onFieldChange(id, editingField, editValue.trim());
    setEditingField(null);
  }, [editingField, editValue, id, onFieldChange]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitEdit();
    }
    if (e.key === 'Escape') {
      setEditingField(null);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
  };

  const hasNotes = notes && notes.trim().length > 0;

  const renderSection = (field: EditableField, label: string, value: string, sectionClass: string) => {
    const isEditing = editingField === field;
    return (
      <div
        className={`tt-step__section ${sectionClass}`}
        onDoubleClick={(e) => { e.stopPropagation(); startEditing(field, value); }}
      >
        <span className="tt-step__section-label">{label}</span>
        {isEditing ? (
          <textarea
            ref={textareaRef}
            className="tt-step__editor"
            value={editValue}
            onChange={(e) => {
              setEditValue(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = e.target.scrollHeight + 'px';
            }}
            onKeyDown={handleKeyDown}
            onBlur={commitEdit}
            rows={2}
          />
        ) : (
          <div className="tt-step__section-text">
            {value || <span className="tt-step__placeholder">double-click to edit</span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={[
        'tt-step',
        selected ? 'tt-step--selected' : '',
        isEntry ? 'tt-step--entry' : '',
      ].filter(Boolean).join(' ')}
      onContextMenu={handleContextMenu}
    >
      <Handle type="target" position={Position.Top} className="tt-step__handle" />

      {hasNotes && (
        <div className="tt-step__notes-row">
          <span className="tt-step__notes-indicator" title={notes}>📝</span>
        </div>
      )}

      {renderSection('need', 'Need:', need, 'tt-step__section--need')}
      {renderSection('action', 'Action:', action, 'tt-step__section--action')}
      {renderSection('expectedEffect', 'Expected Effect:', expectedEffect, 'tt-step__section--effect')}

      {selected && (
        <button
          className="tt-step__add-next-btn"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onAddNextStep(id); }}
          title="Add connected next step"
        >
          + Add Next Step
        </button>
      )}

      <Handle type="source" position={Position.Bottom} className="tt-step__handle" />

      {contextMenu && (
        <div
          className="tt-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="tt-context-menu__btn tt-context-menu__btn--danger"
            onClick={() => { onDelete(id); setContextMenu(null); }}
          >
            Delete step
          </button>
        </div>
      )}
    </div>
  );
}
