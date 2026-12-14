"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { EDITOR_TOOLS, type EditorTool } from "@/types/editor";
import { IconLayoutSidebarLeftCollapse, IconX } from "@tabler/icons-react";
import { ContextPanel } from "./context-panel";

export interface DockPanelContent {
  id: EditorTool;
  content: React.ReactNode;
}

interface ResizableDockProps {
  compact?: boolean;
  focusedChrome?: boolean;
  panels: DockPanelContent[];
  openPanelIds: EditorTool[];
  activePanelId: EditorTool;
  width: number | null;
  onWidthChange: (width: number) => void;
  onCollapse?: () => void;
  onDockPanel: (panelId: EditorTool) => void;
}

const PANEL_DRAG_TYPE = "application/x-redwell-editor-tool";
const MIN_DOCK_WIDTH = 260;
const MIN_CAROUSEL_DOCK_WIDTH = 320;
const MAX_DOCK_WIDTH = 520;
const LEFT_TOOLBAR_WIDTH = 64;
const MIN_CANVAS_WIDTH = 300;

interface ResizeDrag {
  pointerId: number;
  startX: number;
  startWidth: number;
}

export function ResizableDock({
  compact = false,
  focusedChrome = false,
  panels,
  openPanelIds,
  activePanelId,
  width,
  onWidthChange,
  onCollapse,
  onDockPanel,
}: ResizableDockProps) {
  const resizeDragRef = useRef<ResizeDrag | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1024);
  const [resizeWidth, setResizeWidth] = useState<number | null>(null);
  const pendingWidthRef = useRef<number | null>(null);
  const resizeFrameRef = useRef<number | null>(null);
  const activeTool = EDITOR_TOOLS.find((tool) => tool.id === activePanelId) ?? EDITOR_TOOLS[0];
  const isOpen = openPanelIds.length > 0;
  const resolveWidth = (requested = width, screenWidth = viewportWidth) => clampDockWidth(
    requested ?? getAutoDockWidth(screenWidth, activePanelId), screenWidth, compact, activePanelId
  );
  const displayedWidth = resolveWidth(resizeWidth ?? width);

  useEffect(() => () => {
    if (resizeFrameRef.current !== null) window.cancelAnimationFrame(resizeFrameRef.current);
  }, []);

  useEffect(() => {
    if (focusedChrome) document.getElementById(`dock-tab-${activePanelId}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activePanelId, focusedChrome]);

  useEffect(() => {
    const clampToViewport = () => {
      setViewportWidth(window.innerWidth);
    };

    clampToViewport();
    window.addEventListener("resize", clampToViewport);
    return () => window.removeEventListener("resize", clampToViewport);
  }, []);

  const beginResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    resizeDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: resolveWidth(width, window.innerWidth),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizing(true);
  };

  const resize = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = resizeDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const nextWidth = resolveWidth(
      drag.startWidth + event.clientX - drag.startX,
      window.innerWidth
    );
    if (!compact) {
      onWidthChange(nextWidth);
      return;
    }
    // Keep transient drag state in the dock; persist the choice on release.
    pendingWidthRef.current = nextWidth;
    if (resizeFrameRef.current !== null) return;
    resizeFrameRef.current = window.requestAnimationFrame(() => {
      resizeFrameRef.current = null;
      setResizeWidth(pendingWidthRef.current);
    });
  };

  const endResize = () => {
    if (!resizeDragRef.current) return;
    if (resizeFrameRef.current !== null) window.cancelAnimationFrame(resizeFrameRef.current);
    resizeFrameRef.current = null;
    if (compact && pendingWidthRef.current !== null) onWidthChange(pendingWidthRef.current);
    pendingWidthRef.current = null;
    resizeDragRef.current = null;
    setResizeWidth(null);
    setIsResizing(false);
  };

  const finishResize = (event: React.PointerEvent<HTMLDivElement>) => {
    if (resizeDragRef.current?.pointerId !== event.pointerId) return;
    endResize();
  };

  const handleResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    onWidthChange(resolveWidth(resolveWidth(width, window.innerWidth) + direction * 16, window.innerWidth));
  };

  const handleDragOver = (event: React.DragEvent<HTMLElement>) => {
    if (!Array.from(event.dataTransfer.types).includes(PANEL_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setIsDropTarget(true);
  };

  const handleDrop = (event: React.DragEvent<HTMLElement>) => {
    const panelId = event.dataTransfer.getData(PANEL_DRAG_TYPE);
    event.preventDefault();
    setIsDropTarget(false);
    if (isEditorTool(panelId)) onDockPanel(panelId);
  };

  const dockStyle = { "--dock-width": `${displayedWidth}px` } as CSSProperties;

  return (
    <aside
      id="redwell-tool-dock"
      data-compact={compact}
      aria-label="Tool settings"
      aria-hidden={!isOpen}
      onDragOver={handleDragOver}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDropTarget(false);
        }
      }}
      onDrop={handleDrop}
      className={`${isOpen ? "flex" : "hidden"} editor-dock md:order-first relative min-h-0 ${focusedChrome ? "max-h-[34dvh] sm:max-h-[44dvh]" : "max-h-[44dvh]"} w-full shrink-0 flex-col overflow-hidden border-t border-brand-border bg-brand-surface md:h-full md:max-h-none md:w-[var(--dock-width)] md:max-w-[min(48vw,520px)] md:border-r md:border-t-0 ${isDropTarget ? "ring-2 ring-inset ring-redwell-500" : ""} ${isResizing ? "select-none" : ""}`}
      style={dockStyle}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: This is a focusable, draggable window splitter. */}
      <div
        role="separator"
        aria-label="Resize tool panel"
        aria-orientation="vertical"
        aria-valuemin={compact ? MIN_CAROUSEL_DOCK_WIDTH : MIN_DOCK_WIDTH}
        aria-valuemax={getMaxDockWidth(viewportWidth, compact, activePanelId)}
        aria-valuenow={Math.round(displayedWidth)}
        aria-valuetext={`${Math.round(displayedWidth)} pixels wide`}
        aria-controls="redwell-tool-dock"
        tabIndex={0}
        onPointerDown={beginResize}
        onPointerMove={resize}
        onPointerUp={finishResize}
        onPointerCancel={finishResize}
        onLostPointerCapture={endResize}
        onKeyDown={handleResizeKeyDown}
        title="Drag to resize the dock"
        className="group absolute inset-y-0 right-0 z-20 hidden w-2 touch-none cursor-col-resize items-center justify-center bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-redwell-600 md:flex"
      >
        <span className="h-10 w-px rounded-full bg-brand-border transition-colors group-hover:bg-redwell-500 group-focus-visible:bg-redwell-600" />
      </div>

      {isDropTarget && (
        <div className="shrink-0 border-b border-brand-border bg-brand-accent-soft px-3 py-1.5 text-center text-xs font-medium text-redwell-700" aria-live="polite">
          Release to dock this tool
        </div>
      )}

      <div className="studio-panel-heading">
        <h2>{activeTool.label}</h2>
        <button type="button" aria-label="Collapse tool dock" title="Hide panel" onClick={() => {
          onCollapse?.();
          document.getElementById(`dock-tab-${activePanelId}`)?.focus();
        }}>
          <IconLayoutSidebarLeftCollapse className="hidden md:block" size={18} />
          <IconX className="md:hidden" size={18} />
        </button>
      </div>

      {activeTool && (
        <div className="flex min-h-0 flex-1 flex-col">
          {panels.map((panel) => (
            <ContextPanel key={panel.id} panelId={panel.id} isActive={panel.id === activePanelId && isOpen} focusedChrome={focusedChrome}>
              {panel.content}
            </ContextPanel>
          ))}
        </div>
      )}
    </aside>
  );
}

function clampDockWidth(width: number, viewportWidth: number, compact = false, panelId?: EditorTool) {
  return Math.max(compact ? MIN_CAROUSEL_DOCK_WIDTH : MIN_DOCK_WIDTH, Math.min(getMaxDockWidth(viewportWidth, compact, panelId), width));
}

function getMaxDockWidth(viewportWidth: number, compact = false, panelId?: EditorTool) {
  const hasCardGrid = panelId === "photos" || panelId === "layouts" || panelId === "elements";
  return Math.max(
    compact ? MIN_CAROUSEL_DOCK_WIDTH : MIN_DOCK_WIDTH,
    Math.min(
      compact ? (hasCardGrid ? 520 : 420) : MAX_DOCK_WIDTH,
      Math.floor(viewportWidth * 0.32),
      viewportWidth - LEFT_TOOLBAR_WIDTH - (compact ? 380 : MIN_CANVAS_WIDTH)
    )
  );
}

function getAutoDockWidth(viewportWidth: number, panelId: EditorTool) {
  if (viewportWidth < 1440) return 312;
  const hasCardGrid = panelId === "photos" || panelId === "layouts" || panelId === "elements";
  return Math.floor(viewportWidth * (hasCardGrid ? 0.24 : 0.2));
}

function isEditorTool(value: string): value is EditorTool {
  return EDITOR_TOOLS.some((tool) => tool.id === value);
}
