interface LayoutControlsProps {
  onFitView: () => void;
  onRelayout: () => void;
  onResetLayout: () => void;
}

export function LayoutControls({ onFitView, onRelayout, onResetLayout }: LayoutControlsProps) {
  return (
    <div className="layout-controls">
      <button
        className="layout-controls__btn"
        onClick={onFitView}
        title="Fit all steps in viewport"
      >
        Fit
      </button>
      <button
        className="layout-controls__btn"
        onClick={onRelayout}
        title="Re-layout tree (preserves manually dragged steps)"
      >
        Re-layout
      </button>
      <button
        className="layout-controls__btn"
        onClick={onResetLayout}
        title="Clear all manual positions and re-layout everything"
      >
        Reset
      </button>
    </div>
  );
}
