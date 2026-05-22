import { useState, useEffect, useCallback } from 'react';
import { TreeProvider, useTreeStore, saveToLocalStorage } from '../state/treeStore.tsx';
import { SetupPanel } from './SetupPanel.tsx';
import { Canvas } from './Canvas.tsx';
import { Sidebar } from './Sidebar.tsx';
import { FileControls } from './FileControls.tsx';
import { ValidationPanel } from './ValidationPanel.tsx';
import type { TTTree } from '../types/tt.ts';
import '../styles/app.css';

type Phase = 'setup' | 'build';

function AppContent() {
  const { state, dispatch, lastSaved } = useTreeStore();
  const [phase, setPhase] = useState<Phase>('setup');
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);

  // Auto-create tree on mount if none exists
  useEffect(() => {
    if (!state) {
      dispatch({ type: 'CREATE_TREE', payload: { title: 'Transition Tree', goal: '' } });
    }
  }, [state, dispatch]);

  // Auto-skip to build when localStorage has steps
  useEffect(() => {
    if (state && state.steps.length > 0 && phase === 'setup') {
      setPhase('build');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveNow = useCallback(() => {
    if (state) saveToLocalStorage(state);
  }, [state]);

  const handleStepSelect = useCallback((id: string | null) => {
    setSelectedStepId(id);
    if (!id) setEditingStepId(null);
  }, []);

  const handleEditStep = useCallback((id: string) => setEditingStepId(id), []);
  const handleCloseEditor = useCallback(() => setEditingStepId(null), []);

  const handleCloseValidation = useCallback(() => setShowValidation(false), []);

  const handleNew = useCallback(() => {
    dispatch({ type: 'CREATE_TREE', payload: { title: 'Transition Tree', goal: '' } });
    setPhase('setup');
    setSelectedStepId(null);
    setEditingStepId(null);
    setShowValidation(false);
  }, [dispatch]);

  const handleImport = useCallback((tree: TTTree) => {
    dispatch({ type: 'SET_TREE', payload: { tree } });
    setPhase('build');
    setSelectedStepId(null);
    setEditingStepId(null);
    setShowValidation(false);
  }, [dispatch]);

  // Global keyboard handler (capture phase — fires before Canvas)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSaveNow();
        return;
      }
      // Escape priority chain: validation panel → editor → deselect (handled in Canvas)
      if (e.key === 'Escape' && showValidation) {
        e.stopPropagation();
        setShowValidation(false);
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [handleSaveNow, showValidation]);

  if (!state) return null;

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'UPDATE_META', payload: { title: e.target.value } });
  };

  const handleStartBuilding = () => setPhase('build');
  const handleBackToSetup = () => setPhase('setup');

  if (phase === 'setup') {
    return (
      <div className="app-layout app-layout--setup">
        <div className="topbar">
          <h1 className="topbar__brand">TT Builder</h1>
          <input
            className="topbar__input topbar__input--title"
            type="text"
            placeholder="Tree title..."
            value={state.title}
            onChange={handleTitleChange}
          />
          <FileControls
            tree={state}
            lastSaved={lastSaved}
            onNew={handleNew}
            onImport={handleImport}
            onSaveNow={handleSaveNow}
          />
        </div>
        <div className="setup-main">
          <SetupPanel onStartBuilding={handleStartBuilding} />
        </div>
      </div>
    );
  }

  // Build phase
  return (
    <div className="app-layout app-layout--build">
      <div className="topbar">
        <h1 className="topbar__brand">TT Builder</h1>
        <input
          className="topbar__input topbar__input--title"
          type="text"
          placeholder="Tree title..."
          value={state.title}
          onChange={handleTitleChange}
        />
        <FileControls
          tree={state}
          lastSaved={lastSaved}
          onNew={handleNew}
          onImport={handleImport}
          onSaveNow={handleSaveNow}
        />
        <button
          className={`btn btn--small${showValidation ? ' btn--primary' : ' btn--secondary'}`}
          onClick={() => setShowValidation((v) => !v)}
        >
          Validate
        </button>
        <button className="btn btn--secondary btn--small" onClick={handleBackToSetup}>
          Setup
        </button>
      </div>
      <div className="build-area">
        <Canvas
          selectedStepId={selectedStepId}
          onStepSelect={handleStepSelect}
          editingStepId={editingStepId}
          onEditStep={handleEditStep}
          onCloseEditor={handleCloseEditor}
        />
        <Sidebar selectedStepId={selectedStepId} onStepSelect={handleStepSelect} />
        {showValidation && <ValidationPanel onClose={handleCloseValidation} />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TreeProvider>
      <div className="app-shell">
        <AppContent />
        <footer className="app-disclaimer">
          Personal educational project. Not affiliated with Gartner; views are my own.{' '}
          {/* placeholder REPO_URL — fill in when GitHub repo is published */}
          <a href="<REPO_URL>" target="_blank" rel="noopener noreferrer">
            Source on GitHub →
          </a>
        </footer>
      </div>
    </TreeProvider>
  );
}
