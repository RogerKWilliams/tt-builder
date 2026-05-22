export type TTStep = {
  id: string;
  need: string;
  action: string;
  expectedEffect: string;
  notes: string;
  sourceIOText: string;
  position: { x: number; y: number };
  manuallyPositioned: boolean;
};

export type TTEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
};

export type TTTree = {
  schemaVersion: 1;
  id: string;
  title: string;
  goal: string;
  sourceIOs: string[];
  steps: TTStep[];
  edges: TTEdge[];
  createdAt: string;
  updatedAt: string;
};
