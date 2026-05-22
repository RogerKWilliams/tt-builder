import { createContext, useContext, useReducer, useEffect, useRef, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { TTTree, TTStep, TTEdge } from '../types/tt.ts';
import { validateTTTree } from '../utils/persistence.ts';

// --- Actions ---

export type TreeAction =
  | { type: 'CREATE_TREE'; payload: { title: string; goal: string; sourceIOs?: string[] } }
  | { type: 'SET_TREE'; payload: { tree: TTTree } }
  | { type: 'UPDATE_META'; payload: { title?: string; goal?: string; sourceIOs?: string[] } }
  | { type: 'ADD_STEP'; payload: { id?: string; need?: string; action?: string; expectedEffect?: string; notes?: string; sourceIOText?: string; position?: { x: number; y: number }; manuallyPositioned?: boolean } }
  | { type: 'REMOVE_STEP'; payload: { stepId: string } }
  | { type: 'UPDATE_STEP'; payload: { stepId: string; updates: Partial<Pick<TTStep, 'need' | 'action' | 'expectedEffect' | 'notes' | 'sourceIOText' | 'position' | 'manuallyPositioned'>> } }
  | { type: 'BATCH_ADD_STEPS'; payload: { steps: Array<{ need?: string; action?: string; expectedEffect?: string; notes?: string; sourceIOText?: string }> } }
  | { type: 'ADD_EDGE'; payload: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null } }
  | { type: 'REMOVE_EDGE'; payload: { edgeId: string } };

// --- Reducer ---

export function treeReducer(state: TTTree | null, action: TreeAction): TTTree | null {
  switch (action.type) {
    case 'CREATE_TREE': {
      const now = new Date().toISOString();
      return {
        schemaVersion: 1,
        id: uuidv4(),
        title: action.payload.title,
        goal: action.payload.goal,
        sourceIOs: action.payload.sourceIOs ?? [],
        steps: [],
        edges: [],
        createdAt: now,
        updatedAt: now,
      };
    }

    case 'SET_TREE':
      return action.payload.tree;

    case 'UPDATE_META': {
      if (!state) return state;
      return {
        ...state,
        ...(action.payload.title !== undefined && { title: action.payload.title }),
        ...(action.payload.goal !== undefined && { goal: action.payload.goal }),
        ...(action.payload.sourceIOs !== undefined && { sourceIOs: action.payload.sourceIOs }),
        updatedAt: new Date().toISOString(),
      };
    }

    case 'ADD_STEP': {
      if (!state) return state;
      const newStep: TTStep = {
        id: action.payload.id ?? uuidv4(),
        need: action.payload.need ?? '',
        action: action.payload.action ?? '',
        expectedEffect: action.payload.expectedEffect ?? '',
        notes: action.payload.notes ?? '',
        sourceIOText: action.payload.sourceIOText ?? '',
        position: action.payload.position ?? { x: 0, y: 0 },
        manuallyPositioned: action.payload.manuallyPositioned ?? false,
      };
      return {
        ...state,
        steps: [...state.steps, newStep],
        updatedAt: new Date().toISOString(),
      };
    }

    case 'REMOVE_STEP': {
      if (!state) return state;
      const { stepId } = action.payload;
      return {
        ...state,
        steps: state.steps.filter((s) => s.id !== stepId),
        edges: state.edges.filter((e) => e.source !== stepId && e.target !== stepId),
        updatedAt: new Date().toISOString(),
      };
    }

    case 'UPDATE_STEP': {
      if (!state) return state;
      return {
        ...state,
        steps: state.steps.map((s) =>
          s.id === action.payload.stepId ? { ...s, ...action.payload.updates } : s
        ),
        updatedAt: new Date().toISOString(),
      };
    }

    case 'BATCH_ADD_STEPS': {
      if (!state) return state;
      const newSteps: TTStep[] = action.payload.steps.map((s, i) => ({
        id: uuidv4(),
        need: s.need ?? '',
        action: s.action ?? '',
        expectedEffect: s.expectedEffect ?? '',
        notes: s.notes ?? '',
        sourceIOText: s.sourceIOText ?? '',
        position: { x: (i % 3) * 400, y: Math.floor(i / 3) * 220 },
        manuallyPositioned: false,
      }));
      return {
        ...state,
        steps: [...state.steps, ...newSteps],
        updatedAt: new Date().toISOString(),
      };
    }

    case 'ADD_EDGE': {
      if (!state) return state;
      const { source, target, sourceHandle, targetHandle } = action.payload;
      // Reject self-loops
      if (source === target) return state;
      // Reject duplicates
      const duplicate = state.edges.some((e) => e.source === source && e.target === target);
      if (duplicate) return state;
      const newEdge: TTEdge = {
        id: uuidv4(),
        source,
        target,
        ...(sourceHandle != null && { sourceHandle }),
        ...(targetHandle != null && { targetHandle }),
      };
      return {
        ...state,
        edges: [...state.edges, newEdge],
        updatedAt: new Date().toISOString(),
      };
    }

    case 'REMOVE_EDGE': {
      if (!state) return state;
      return {
        ...state,
        edges: state.edges.filter((e) => e.id !== action.payload.edgeId),
        updatedAt: new Date().toISOString(),
      };
    }

    default:
      return state;
  }
}

// --- Persistence helpers ---

const STORAGE_KEY = 'tt-builder-tree';
const TIMESTAMP_KEY = 'tt-builder-last-saved';

export function saveToLocalStorage(tree: TTTree): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
  localStorage.setItem(TIMESTAMP_KEY, new Date().toISOString());
}

function loadFromLocalStorage(): TTTree | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!validateTTTree(parsed)) return null;
    return { ...parsed, schemaVersion: 1 } as TTTree;
  } catch {
    return null;
  }
}

function getLastSavedTimestamp(): string | null {
  return localStorage.getItem(TIMESTAMP_KEY);
}

function clearLocalStorage(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(TIMESTAMP_KEY);
}

function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  ms: number,
): [(...args: Parameters<T>) => void, () => void] {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const debounced = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  const cancel = () => {
    if (timer) clearTimeout(timer);
  };
  return [debounced, cancel];
}

// --- Context ---

type TreeContextValue = {
  state: TTTree | null;
  dispatch: React.Dispatch<TreeAction>;
  lastSaved: string | null;
};

const TreeContext = createContext<TreeContextValue | null>(null);

interface TreeProviderProps {
  children: ReactNode;
}

function getInitialState(): TTTree | null {
  return loadFromLocalStorage();
}

export function TreeProvider({ children }: TreeProviderProps) {
  const [state, dispatch] = useReducer(treeReducer, null, getInitialState);
  const [lastSaved, setLastSaved] = useState<string | null>(getLastSavedTimestamp);

  const debouncedSaveRef = useRef<ReturnType<typeof debounce<(tree: TTTree) => void>> | null>(null);
  if (!debouncedSaveRef.current) {
    debouncedSaveRef.current = debounce((tree: TTTree) => {
      saveToLocalStorage(tree);
      setLastSaved(new Date().toISOString());
    }, 2000);
  }

  useEffect(() => {
    if (state) {
      debouncedSaveRef.current![0](state);
    }
    return () => {
      debouncedSaveRef.current![1]();
    };
  }, [state]);

  const wrappedDispatch = useCallback<React.Dispatch<TreeAction>>((action) => {
    if (action.type === 'CREATE_TREE') {
      clearLocalStorage();
      setLastSaved(null);
    }
    dispatch(action);
  }, []);

  return (
    <TreeContext.Provider value={{ state, dispatch: wrappedDispatch, lastSaved }}>
      {children}
    </TreeContext.Provider>
  );
}

export function useTreeStore(): TreeContextValue {
  const ctx = useContext(TreeContext);
  if (!ctx) {
    throw new Error('useTreeStore must be used within a TreeProvider');
  }
  return ctx;
}
