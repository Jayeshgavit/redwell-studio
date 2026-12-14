"use client";

import { IconHandStop, IconMinus, IconPlus, IconMaximize } from "@tabler/icons-react";
import { ZOOM_MAX, ZOOM_MIN, type ViewportControls } from "./use-viewport";

interface CanvasViewportControlsProps {
  viewport: ViewportControls;
  onFit: () => void;
  hand: boolean;
  onHand: () => void;
}

export function CanvasViewportControls({ viewport, onFit, hand, onHand }: CanvasViewportControlsProps) {
  const { state, zoomOut, zoomIn } = viewport;
  const pct = Math.round(state.zoom * 100);
  return (
    <>
    <button type="button" className="studio-hand" aria-label="Pan canvas" aria-pressed={hand}
      title="Pan canvas · Hold Space and drag" onClick={onHand}>
      <IconHandStop size={17} />
    </button>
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
      <label className="studio-scale" title="Choose zoom level">
        {pct}%
        <select
          aria-label="Canvas zoom level"
          value="current"
          onChange={event => {
            const value = event.target.value;
            if (value === "fit") onFit();
            else if (value === "100") viewport.resetZoom();
            else viewport.setZoom(Number(value) / 100);
          }}
        >
          <option value="current" disabled hidden>{pct}%</option>
          <option value="fit">Fit to window</option>
          {[10, 25, 50, 75, 100, 125, 150, 200, 300, 400].map(value =>
            <option key={value} value={value}>{value}%</option>
          )}
        </select>
      </label>
      <button
        type="button"
        onClick={zoomIn}
        disabled={state.zoom >= ZOOM_MAX}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <IconPlus size={16} />
      </button>
      <button type="button" onClick={onFit} aria-label="Fit canvas to window" aria-pressed={state.isFitted} title="Fit canvas to window">
        <IconMaximize size={16} />
        <span>Fit</span>
      </button>
    </fieldset>
    </>
  );
}
