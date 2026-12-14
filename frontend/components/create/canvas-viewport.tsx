"use client";

import {
  useCallback, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type ReactNode, type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { CanvasViewportControls } from "./canvas-viewport-controls";
import { useViewport, wheelScale } from "./use-viewport";

interface CanvasViewportProps {
  children: ReactNode;
  controlsHost: HTMLDivElement | null;
  width: number;
  height: number;
  onDeselect: () => void;
}

type Point = { x: number; y: number };

function focus(points: Map<number, Point>) {
  const [a, b] = points.values();
  if (!b) return { ...a, distance: 0 };
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.hypot(b.x - a.x, b.y - a.y),
  };
}

// Keep view state below the editor. Zooming only updates the stage and its
// controls, leaving the artwork, inspector and slide thumbnails mounted as-is.
export function CanvasViewport({ children, controlsHost, width, height, onDeselect }: CanvasViewportProps) {
  const container = useRef<HTMLElement>(null);
  const viewport = useViewport();
  const { state, fitToContainer, zoomAround, pan, zoomIn, zoomOut } = viewport;
  const { zoom, panX, panY, isFitted } = state;
  const [hand, setHand] = useState(false);
  const [space, setSpace] = useState(false);
  const [panning, setPanning] = useState(false);
  const points = useRef(new Map<number, Point>());
  const gesture = useRef<ReturnType<typeof focus> | null>(null);
  const suppressClick = useRef(false);
  const zoomRef = useRef(zoom);
  useLayoutEffect(() => { zoomRef.current = zoom; }, [zoom]);

  const fit = useCallback(() => {
    const stage = container.current;
    if (stage) fitToContainer(stage.clientWidth, stage.clientHeight, width, height);
  }, [fitToContainer, width, height]);

  useLayoutEffect(() => { fit(); }, [fit]);
  useLayoutEffect(() => {
    if (!isFitted || !container.current) return;
    const observer = new ResizeObserver(fit);
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [isFitted, fit]);

  useEffect(() => {
    const stage = container.current;
    if (!stage) return;
    let frame = 0;
    let factor = 1;
    let x = 0;
    let y = 0;
    function wheel(event: WheelEvent) {
      if (!stage || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (points.current.size) return;
      x = event.clientX;
      y = event.clientY;
      factor *= wheelScale(event.deltaY || event.deltaX, event.deltaMode);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = stage.getBoundingClientRect();
        zoomAround(zoomRef.current * (factor - 1), x - rect.left, y - rect.top, rect.width, rect.height);
        factor = 1;
      });
    }
    stage.addEventListener("wheel", wheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", wheel);
      cancelAnimationFrame(frame);
    };
  }, [zoomAround]);

  useEffect(() => {
    const reset = () => {
      points.current.clear();
      gesture.current = null;
      setSpace(false);
      setPanning(false);
    };
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || event.isComposing) return;
      if (event.target instanceof HTMLElement &&
        (event.target.isContentEditable || event.target.closest("input,textarea,select,dialog,[role=dialog]"))) return;
      if (event.key === "Escape") setHand(false);
      if (event.code === "Space") {
        const overStage = container.current?.matches(":hover");
        if (!overStage && event.target instanceof HTMLElement && event.target.closest("button,a,[role=button],[data-slot-index]")) return;
        if (event.target === document.body || event.target === container.current) event.preventDefault();
        setSpace(true);
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space") setSpace(false);
    };
    // A click on a locked layer may finish outside the stage without capture.
    const release = (event: PointerEvent) => {
      if (!gesture.current) points.current.delete(event.pointerId);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);

  function start(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 && event.button !== 1) return;
    const stage = event.currentTarget;
    const active = points.current;
    if (!active.size) suppressClick.current = false;
    active.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const background = event.target === stage;
    if (!hand && !space && !background && event.button !== 1 && active.size === 1) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick.current = true;
    if (background && !hand && !space && active.size === 1 && event.button === 0) onDeselect();
    for (const id of active.keys()) stage.setPointerCapture(id);
    gesture.current = focus(active);
    setPanning(true);
  }

  function move(event: ReactPointerEvent<HTMLElement>) {
    const active = points.current;
    if (!active.has(event.pointerId)) return;
    active.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const previous = gesture.current;
    if (!previous) return;
    event.stopPropagation();
    const next = focus(active);
    if (previous.distance > 1 && next.distance > 1) {
      const rect = event.currentTarget.getBoundingClientRect();
      zoomAround(zoomRef.current * (next.distance / previous.distance - 1),
        previous.x - rect.left, previous.y - rect.top, rect.width, rect.height);
    }
    pan(next.x - previous.x, next.y - previous.y);
    gesture.current = next;
  }

  function end(event: ReactPointerEvent<HTMLElement>) {
    const active = points.current;
    if (!active.delete(event.pointerId) || !gesture.current) return;
    gesture.current = active.size ? focus(active) : null;
    if (!active.size) setPanning(false);
  }

  const step = 20 * (zoom / Math.pow(2, Math.floor(Math.log2(zoom))));
  const style = {
    "--canvas-zoom": zoom,
    backgroundSize: `${step}px ${step}px`,
    backgroundPosition: `calc(50% + ${panX}px) calc(50% + ${panY}px)`,
  } as CSSProperties;

  return (
    <>
      {controlsHost && createPortal(
        <CanvasViewportControls viewport={viewport} onFit={fit} hand={hand} onHand={() => setHand(value => !value)} />,
        controlsHost
      )}
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: The keyboard pan and zoom shortcuts require a focused stage. */}
      <section ref={container} tabIndex={0}
        aria-label="Canvas workspace. Scroll or pinch to zoom. Hold Space and drag to pan."
        className="studio-stage relative flex h-full w-full items-center justify-center overflow-hidden"
        style={style} data-pan={panning ? "active" : hand || space ? "ready" : undefined}
        onPointerDownCapture={start} onPointerMoveCapture={move}
        onPointerUpCapture={end} onPointerCancelCapture={end}
        onLostPointerCapture={event => { if (event.target === event.currentTarget) end(event); }}
        onClickCapture={event => {
          if (suppressClick.current && event.detail) event.stopPropagation();
        }}
        onKeyDown={event => {
          if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
          const shortcuts: Record<string, () => void> = {
            "+": zoomIn, "=": zoomIn, "-": zoomOut, "0": fit,
            ArrowLeft: () => pan(40, 0), ArrowRight: () => pan(-40, 0),
            ArrowUp: () => pan(0, 40), ArrowDown: () => pan(0, -40),
          };
          if (Object.hasOwn(shortcuts, event.key)) {
            event.preventDefault();
            shortcuts[event.key]();
          }
        }}>
        <div className="flex shrink-0 items-center justify-center"
          style={{ transform: `translate(${panX}px, ${panY}px) scale(${zoom})` }}>
          {children}
        </div>
      </section>
    </>
  );
}
