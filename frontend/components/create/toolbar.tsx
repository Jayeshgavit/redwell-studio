import { EDITOR_TOOLS, type EditorTool } from "@/types/editor";
import {
  IconLibraryPhoto,
  IconLayoutDashboard,
  IconTriangleSquareCircle,
  IconStack,
  IconTextSize,
  IconColorSwatch,
  IconBook2,
  type TablerIcon,
} from "@tabler/icons-react";

const TOOL_ICONS: Record<EditorTool, TablerIcon> = {
  photos: IconLibraryPhoto,
  layouts: IconLayoutDashboard,
  elements: IconTriangleSquareCircle,
  layers: IconStack,
  design: IconTextSize,
  style: IconColorSwatch,
  learn: IconBook2,
};

interface ToolbarProps {
  activeTool: EditorTool | null;
  onToolSelect: (tool: EditorTool) => void;
}

export function Toolbar({ activeTool, onToolSelect }: ToolbarProps) {
  return (
    <nav aria-label="Editor tools" className="editor-tool-rail">
      {EDITOR_TOOLS.map(({ id, label }, index) => {
        const Icon = TOOL_ICONS[id];
        return (
          <button
            type="button"
            key={id}
            id={`dock-tab-${id}`}
            draggable
            onClick={() => onToolSelect(id)}
            onDragStart={(event) => startPanelDrag(event, id)}
            aria-expanded={activeTool === id}
            aria-controls={`dock-panel-${id}`}
            title={activeTool === id ? `Close ${label}` : label}
            onKeyDown={(event) => {
              const keys = ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight", "Home", "End"];
              if (!keys.includes(event.key)) return;
              event.preventDefault();
              const count = EDITOR_TOOLS.length;
              const next =
                event.key === "Home"
                  ? 0
                  : event.key === "End"
                    ? count - 1
                    : (index + (keys.indexOf(event.key) < 2 ? -1 : 1) + count) % count;
              document.getElementById(`dock-tab-${EDITOR_TOOLS[next].id}`)?.focus();
            }}
          >
            <Icon size={23} stroke={1.75} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function startPanelDrag(event: React.DragEvent<HTMLButtonElement>, toolId: EditorTool) {
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("application/x-redwell-editor-tool", toolId);
}
