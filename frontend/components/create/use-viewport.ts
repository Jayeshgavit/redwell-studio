/**
 * use-viewport.ts
 *
 * Viewport-only zoom and pan state.  Nothing here touches document data,
 * undo/redo history, or export output.  The canvas document is always
 * rendered and exported at its natural coordinate size; this hook only
 * controls the CSS transform applied to the visual container.
 */

import { useCallback, useState } from "react";

export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 4;
export const ZOOM_STEP = 0.25;
export const ZOOM_DEFAULT = 1;

export interface ViewportState {
  zoom: number;
  panX: number;
  panY: number;
  /** Follow workspace changes until the user manually zooms or pans. */
  isFitted: boolean;
}

export interface ViewportControls {
  state: ViewportState;
  /** Set an absolute zoom level, clamped to [ZOOM_MIN, ZOOM_MAX]. */
  setZoom: (zoom: number) => void;
  /** Set absolute pan coordinates. */
  setPan: (x: number, y: number) => void;
  /** Zoom in by one ZOOM_STEP. */
  zoomIn: () => void;
  /** Zoom out by one ZOOM_STEP. */
  zoomOut: () => void;
  /** Zoom in/out centred on the given viewport-relative point. */
  zoomAround: (delta: number, cx: number, cy: number, containerWidth: number, containerHeight: number) => void;
  /** Move the pan offset by (dx, dy) pixels. */
  pan: (dx: number, dy: number) => void;
  /** Fit the canvas to the available container and reset pan. */
  fitToContainer: (containerWidth: number, containerHeight: number, canvasWidth: number, canvasHeight: number) => void;
  /** Reset zoom to 100 % and centre pan. */
  resetZoom: () => void;
}

function clampZoom(z: number, max = ZOOM_MAX) {
  return Math.max(ZOOM_MIN, Math.min(max, z));
}

function snapNearOne(z: number): number {
  // Snap to exactly 1.0 when within a tiny epsilon so the display always
  // shows "100 %" rather than "99 %" / "101 %".
  return Math.abs(z - 1) < 0.01 ? 1 : z;
}

export function getFitZoom(containerWidth: number, containerHeight: number, canvasWidth: number, canvasHeight: number): number | null {
  if (![containerWidth, containerHeight, canvasWidth, canvasHeight].every((value) => Number.isFinite(value) && value > 0)) return null;
  // The measured stage already excludes editor chrome. Reserve only 16 CSS px
  // per edge for handles/shadows, reducing that margin for very small stages.
  const inset = (size: number) => Math.min(size / 4, 16);
  return Math.min(
    (containerWidth - inset(containerWidth) * 2) / canvasWidth,
    (containerHeight - inset(containerHeight) * 2) / canvasHeight
  );
}

/** Normalize wheel lines/pages and bound large mouse-wheel ticks at low zoom. */
export function wheelScale(delta: number, mode: number) {
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? 240 : 1);
  return Math.exp(-Math.max(-180, Math.min(180, pixels)) * 0.0016);
}

function centerZoom(prev: ViewportState, zoom: number): ViewportState {
  if (prev.zoom === zoom) return prev;
  const ratio = zoom / prev.zoom;
  return { zoom, panX: prev.panX * ratio, panY: prev.panY * ratio, isFitted: false };
}

export function useViewport(): ViewportControls {
  const [state, setState] = useState<ViewportState>({
    zoom: ZOOM_DEFAULT,
    panX: 0,
    panY: 0,
    isFitted: true,
  });

  const setZoom = useCallback((zoom: number) => {
    setState((prev) => centerZoom(prev, snapNearOne(clampZoom(zoom))));
  }, []);

  const setPan = useCallback((x: number, y: number) => {
    setState((prev) => ({ ...prev, panX: x, panY: y, isFitted: false }));
  }, []);

  const zoomIn = useCallback(() => {
    setState((prev) => {
      const next = Math.max(prev.zoom, snapNearOne(clampZoom(prev.zoom + ZOOM_STEP)));
      return centerZoom(prev, next);
    });
  }, []);

  const zoomOut = useCallback(() => {
    setState((prev) => {
      const next = Math.min(prev.zoom, snapNearOne(clampZoom(prev.zoom - ZOOM_STEP, Math.max(ZOOM_MAX, prev.zoom))));
      return centerZoom(prev, next);
    });
  }, []);

  /**
   * Zoom centred on a point (cx, cy) relative to the top-left of the
   * scrollable container.  The viewport transform origin is always
   * "center center", so we first convert (cx, cy) to be relative to the
   * container centre, then adjust pan so that point stays fixed.
   */
  const zoomAround = useCallback(
    (delta: number, cx: number, cy: number, containerWidth: number, containerHeight: number) => {
      setState((prev) => {
        // Do not snap continuous gestures. Small trackpad deltas must cross 100%.
        const requestedZoom = clampZoom(prev.zoom + delta, Math.max(ZOOM_MAX, prev.zoom));
        const nextZoom = delta < 0 ? Math.min(prev.zoom, requestedZoom) : Math.max(prev.zoom, requestedZoom);
        if (nextZoom === prev.zoom) return prev;

        // Offset from container centre in CSS pixels
        const ox = cx - containerWidth / 2;
        const oy = cy - containerHeight / 2;

        // Adjust pan so the point under the cursor stays fixed
        const scale = nextZoom / prev.zoom;
        const nextPanX = ox + (prev.panX - ox) * scale;
        const nextPanY = oy + (prev.panY - oy) * scale;

        return { zoom: nextZoom, panX: nextPanX, panY: nextPanY, isFitted: false };
      });
    },
    []
  );

  const pan = useCallback((dx: number, dy: number) => {
    setState((prev) => ({ ...prev, panX: prev.panX + dx, panY: prev.panY + dy, isFitted: false }));
  }, []);

  const fitToContainer = useCallback(
    (containerWidth: number, containerHeight: number, canvasWidth: number, canvasHeight: number) => {
      const zoom = getFitZoom(containerWidth, containerHeight, canvasWidth, canvasHeight);
      if (zoom === null) return;
      // Fit may go below the manual zoom minimum so short windows never clip.
      // Do not snap near 100%: rounding upward can exceed the measured fit.
      setState((prev) => prev.isFitted && prev.zoom === zoom && prev.panX === 0 && prev.panY === 0
        ? prev
        : { zoom, panX: 0, panY: 0, isFitted: true });
    },
    []
  );

  const resetZoom = useCallback(() => {
    setState({ zoom: ZOOM_DEFAULT, panX: 0, panY: 0, isFitted: false });
  }, []);

  return { state, setZoom, setPan, zoomIn, zoomOut, zoomAround, pan, fitToContainer, resetZoom };
}
