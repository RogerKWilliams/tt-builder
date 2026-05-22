import { useCallback, useMemo, useRef, useEffect, useState } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  useReactFlow,
  BackgroundVariant,
  MarkerType,
} from '@xyflow/react';
import type {
  Node,
  Edge,
  NodeChange,
  EdgeChange,
  Connection,
  NodeMouseHandler,
  EdgeMouseHandler,
} from '@xyflow/react';
import { v4 as uuidv4 } from 'uuid';
import '@xyflow/react/dist/style.css';
import { useTreeStore } from '../state/treeStore.tsx';
import { TTStepComponent } from './TTStepComponent.tsx';
import { StepEditor } from './StepEditor.tsx';
import { LayoutControls } from './LayoutControls.tsx';
import { computeLayout } from '../utils/layout.ts';
import type { TTStep } from '../types/tt.ts';

interface CanvasProps {
  selectedStepId: string | null;
  onStepSelect: (stepId: string | null) => void;
  editingStepId: string | null;
  onEditStep: (stepId: string) => void;
  onCloseEditor: () => void;
}

const nodeTypes = { step: TTStepComponent };

interface CanvasContextMenu {
  position: { x: number; y: number };
  flowPosition: { x: number; y: number };
}

function CanvasInner({ selectedStepId, onStepSelect, editingStepId, onEditStep, onCloseEditor }: CanvasProps) {
  const { state, dispatch } = useTreeStore();
  const { screenToFlowPosition, setCenter, fitView } = useReactFlow();

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [edgeContextMenu, setEdgeContextMenu] = useState<{
    edgeId: string;
    position: { x: number; y: number };
  } | null>(null);
  const [canvasContextMenu, setCanvasContextMenu] = useState<CanvasContextMenu | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const prevSelectedRef = useRef<string | null>(null);
  const didInitialLayoutRef = useRef(false);

  // --- Apply layout to current state ---
  const applyLayout = useCallback(
    (stepsOverride?: TTStep[]) => {
      if (!state) return;
      const stepsToUse = stepsOverride ?? state.steps;
      const { positions } = computeLayout(stepsToUse, state.edges);
      for (const [stepId, pos] of positions) {
        dispatch({
          type: 'UPDATE_STEP',
          payload: {
            stepId,
            updates: {
              position: pos,
              ...(stepsOverride !== undefined ? { manuallyPositioned: false } : {}),
            },
          },
        });
      }
      setTimeout(() => fitView({ padding: 0.2, duration: 300 }), 100);
    },
    [state, dispatch, fitView]
  );

  // --- Initial layout on build phase entry ---
  useEffect(() => {
    if (!state || didInitialLayoutRef.current) return;
    didInitialLayoutRef.current = true;
    if (state.steps.length === 0) return;
    applyLayout();
  // applyLayout is intentionally excluded: we only want this to fire once on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // --- Layout control handlers ---
  const handleFitView = useCallback(() => {
    fitView({ padding: 0.2, duration: 300 });
  }, [fitView]);

  const handleRelayout = useCallback(() => {
    applyLayout();
  }, [applyLayout]);

  const handleResetLayout = useCallback(() => {
    if (!state) return;
    // Clear all manual flags so computeLayout sees every step as auto
    const resetSteps = state.steps.map((s) => ({ ...s, manuallyPositioned: false }));
    applyLayout(resetSteps);
  }, [state, applyLayout]);

  // --- Center on selected step when triggered from sidebar ---
  useEffect(() => {
    if (!selectedStepId || selectedStepId === prevSelectedRef.current || !state) return;
    prevSelectedRef.current = selectedStepId;
    const step = state.steps.find((s) => s.id === selectedStepId);
    if (!step) return;
    setCenter(step.position.x + 130, step.position.y + 80, { duration: 300, zoom: 1 });
  }, [selectedStepId, state, setCenter]);

  // --- Entry step computation: steps with no incoming edges ---
  const entryStepIds = useMemo<Set<string>>(() => {
    if (!state) return new Set();
    const targetIds = new Set(state.edges.map((e) => e.target));
    return new Set(state.steps.map((s) => s.id).filter((id) => !targetIds.has(id)));
  }, [state]);

  // --- Step field/delete callbacks ---
  const handleFieldChange = useCallback(
    (stepId: string, field: keyof Pick<TTStep, 'need' | 'action' | 'expectedEffect' | 'notes'>, value: string) => {
      const updates: Partial<Pick<TTStep, 'need' | 'action' | 'expectedEffect' | 'notes'>> = {};
      updates[field] = value;
      dispatch({ type: 'UPDATE_STEP', payload: { stepId, updates } });
    },
    [dispatch]
  );

  const handleDelete = useCallback(
    (stepId: string) => {
      dispatch({ type: 'REMOVE_STEP', payload: { stepId } });
      if (selectedStepId === stepId) onStepSelect(null);
    },
    [dispatch, selectedStepId, onStepSelect]
  );

  const handleAddNextStep = useCallback(
    (sourceId: string) => {
      if (!state) return;
      const source = state.steps.find((s) => s.id === sourceId);
      if (!source) return;
      const existingOutgoing = state.edges.filter((e) => e.source === sourceId).length;
      const newX = source.position.x + existingOutgoing * 300;
      const newY = source.position.y + 200;
      const newId = uuidv4();
      dispatch({
        type: 'ADD_STEP',
        payload: {
          id: newId,
          need: source.expectedEffect,
          position: { x: newX, y: newY },
          manuallyPositioned: true,
        },
      });
      dispatch({ type: 'ADD_EDGE', payload: { source: sourceId, target: newId } });
      onStepSelect(newId);
      onEditStep(newId);
    },
    [state, dispatch, onStepSelect, onEditStep]
  );

  // --- Convert store → ReactFlow nodes ---
  const rfNodes: Node[] = useMemo(() => {
    if (!state) return [];
    return state.steps.map((s) => ({
      id: s.id,
      type: 'step',
      position: s.position ?? { x: 0, y: 0 },
      selected: s.id === selectedStepId,
      data: {
        need: s.need,
        action: s.action,
        expectedEffect: s.expectedEffect,
        notes: s.notes,
        isEntry: entryStepIds.has(s.id),
        onFieldChange: handleFieldChange,
        onDelete: handleDelete,
        onAddNextStep: handleAddNextStep,
      },
    }));
  }, [state, selectedStepId, entryStepIds, handleFieldChange, handleDelete, handleAddNextStep]);

  // --- Convert store → ReactFlow edges ---
  const rfEdges: Edge[] = useMemo(() => {
    if (!state) return [];
    return state.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
      selected: e.id === selectedEdgeId,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: 'var(--tt-edge-color)',
        width: 16,
        height: 16,
      },
      style: {
        stroke: 'var(--tt-edge-color)',
        strokeWidth: 2,
      },
    }));
  }, [state, selectedEdgeId]);

  const [nodes, setNodes, onNodesChange] = useNodesState(rfNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges);

  // Keep ReactFlow in sync with store
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => { setNodes(rfNodes); }, [rfNodes]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => { setEdges(rfEdges); }, [rfEdges]);

  // --- Position sync on drag end ---
  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes);
      for (const change of changes) {
        if (change.type === 'position' && change.dragging === false && change.position) {
          dispatch({
            type: 'UPDATE_STEP',
            payload: {
              stepId: change.id,
              updates: {
                position: { x: change.position.x, y: change.position.y },
                manuallyPositioned: true,
              },
            },
          });
        }
      }
    },
    [onNodesChange, dispatch]
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      // Route all edge removal through the store
      const filtered = changes.filter((c) => c.type !== 'remove');
      onEdgesChange(filtered);
    },
    [onEdgesChange]
  );

  // --- Edge creation ---
  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!state) return;
      const { source, target, sourceHandle, targetHandle } = connection;
      if (!source || !target) return;
      if (source === target) return;
      const duplicate = state.edges.some((e) => e.source === source && e.target === target);
      if (duplicate) return;
      dispatch({ type: 'ADD_EDGE', payload: { source, target, sourceHandle, targetHandle } });
    },
    [state, dispatch]
  );

  // --- Edge interaction ---
  const handleEdgeClick: EdgeMouseHandler = useCallback(
    (_event, edge) => {
      setSelectedEdgeId(edge.id);
      setEdgeContextMenu(null);
      setCanvasContextMenu(null);
      onStepSelect(null);
    },
    [onStepSelect]
  );

  const handleEdgeContextMenu: EdgeMouseHandler = useCallback(
    (event, edge) => {
      event.preventDefault();
      const canvasEl = containerRef.current;
      if (!canvasEl) return;
      const rect = canvasEl.getBoundingClientRect();
      setEdgeContextMenu({
        edgeId: edge.id,
        position: { x: event.clientX - rect.left, y: event.clientY - rect.top },
      });
      setSelectedEdgeId(edge.id);
      setCanvasContextMenu(null);
      onStepSelect(null);
    },
    [onStepSelect]
  );

  // --- Canvas right-click ---
  const handlePaneContextMenu = useCallback(
    (event: React.MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('.react-flow__node')) return;
      if (target.closest('.react-flow__edge')) return;
      const onPaneOrBg =
        target.closest('.react-flow__pane') || target.closest('.react-flow__background');
      if (!onPaneOrBg) return;

      event.preventDefault();
      const canvasEl = containerRef.current;
      if (!canvasEl) return;
      const rect = canvasEl.getBoundingClientRect();
      const flowPos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      setCanvasContextMenu({
        position: { x: event.clientX - rect.left, y: event.clientY - rect.top },
        flowPosition: flowPos,
      });
      setEdgeContextMenu(null);
      onStepSelect(null);
      setSelectedEdgeId(null);
    },
    [screenToFlowPosition, onStepSelect]
  );

  const addStepFromMenu = useCallback(() => {
    if (!canvasContextMenu) return;
    dispatch({ type: 'ADD_STEP', payload: { position: canvasContextMenu.flowPosition } });
    setCanvasContextMenu(null);
  }, [canvasContextMenu, dispatch]);

  // --- Node / pane click ---
  const handleNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      onStepSelect(node.id);
      setSelectedEdgeId(null);
      setEdgeContextMenu(null);
      setCanvasContextMenu(null);
    },
    [onStepSelect]
  );

  const handlePaneClick = useCallback(() => {
    onStepSelect(null);
    setSelectedEdgeId(null);
    setEdgeContextMenu(null);
    setCanvasContextMenu(null);
  }, [onStepSelect]);

  // --- Keyboard shortcuts ---
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const active = document.activeElement;
      if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) return;

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedEdgeId) {
          dispatch({ type: 'REMOVE_EDGE', payload: { edgeId: selectedEdgeId } });
          setSelectedEdgeId(null);
        } else if (selectedStepId) {
          dispatch({ type: 'REMOVE_STEP', payload: { stepId: selectedStepId } });
          onStepSelect(null);
        }
      }
      if (event.key === 'Escape') {
        if (editingStepId) {
          onCloseEditor();
        } else {
          onStepSelect(null);
          setSelectedEdgeId(null);
          setEdgeContextMenu(null);
          setCanvasContextMenu(null);
        }
      }
    },
    [selectedStepId, selectedEdgeId, editingStepId, dispatch, onStepSelect, onCloseEditor]
  );

  // --- Close context menus on outside click ---
  useEffect(() => {
    if (!edgeContextMenu && !canvasContextMenu) return;
    const close = () => {
      setEdgeContextMenu(null);
      setCanvasContextMenu(null);
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [edgeContextMenu, canvasContextMenu]);

  return (
    <div
      className="canvas-reactflow"
      ref={containerRef}
      onKeyDown={handleKeyDown}
      onContextMenu={handlePaneContextMenu}
      tabIndex={0}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeClick={handleNodeClick}
        onEdgeClick={handleEdgeClick}
        onEdgeContextMenu={handleEdgeContextMenu}
        onPaneClick={handlePaneClick}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{ interactionWidth: 20 }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        zoomOnDoubleClick={false}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode={null}
        panOnScroll={false}
        zoomOnScroll
        minZoom={0.1}
        maxZoom={2}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e2e8f0" />
        <Controls showInteractive={false} />
      </ReactFlow>

      <LayoutControls
        onFitView={handleFitView}
        onRelayout={handleRelayout}
        onResetLayout={handleResetLayout}
      />

      {state && state.steps.length === 0 && (
        <div className="canvas-empty-hint">
          Right-click to add a step, or go back to Setup to import from a PRT.
        </div>
      )}

      {edgeContextMenu && (
        <div
          className="tt-context-menu"
          style={{
            position: 'absolute',
            left: edgeContextMenu.position.x,
            top: edgeContextMenu.position.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="tt-context-menu__btn tt-context-menu__btn--danger"
            onClick={() => {
              dispatch({ type: 'REMOVE_EDGE', payload: { edgeId: edgeContextMenu.edgeId } });
              setSelectedEdgeId(null);
              setEdgeContextMenu(null);
            }}
          >
            Delete edge
          </button>
        </div>
      )}

      {canvasContextMenu && (
        <div
          className="tt-context-menu"
          style={{
            position: 'absolute',
            left: canvasContextMenu.position.x,
            top: canvasContextMenu.position.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="tt-context-menu__btn" onClick={addStepFromMenu}>
            Add Step
          </button>
        </div>
      )}

      {editingStepId && (
        <StepEditor stepId={editingStepId} onClose={onCloseEditor} />
      )}
    </div>
  );
}

export function Canvas(props: CanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}

