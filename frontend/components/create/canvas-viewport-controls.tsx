"use client";

import { IconMinus, IconPlus, IconMaximize } from "@tabler/icons-react";
import { ZOOM_MAX, ZOOM_MIN, type ViewportControls } from "./use-viewport";

interface CanvasViewportControlsProps {
  viewport: ViewportControls;
  onFit: () => void;
}

export function CanvasViewportControls({ viewport, onFit }: CanvasViewportControlsProps) {
  const { state, zoomOut, zoomIn } = viewport;
  const pct = Math.round(state.zoom * 100);
  return (
    <fieldset
      aria-label="Canvas view zoom controls"
      className="studio-zoom"
      title="Scroll to zoom · Space + drag to pan"
    >
      <button
        type="button"
        onClick={zoomOut}
        disabled={state.zoom <= ZOOM_MIN}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <IconMinus size={16} />
      </button>
      <button
        type="button"
        onClick={() => viewport.resetZoom()}
        title="Reset to 100%"
        aria-label={`Current zoom: ${pct}%. Click to reset to 100%`}
      >
        {pct}%
      </button>
      <button
        type="button"
        onClick={zoomIn}
        disabled={state.zoom >= ZOOM_MAX}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <IconPlus size={16} />
      </button>
      <button type="button" onClick={onFit} aria-label="Fit canvas to window" title="Fit canvas to window">
        <IconMaximize size={16} />
        <span>Fit</span>
      </button>
    </fieldset>
  );
}
