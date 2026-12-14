import type { DocumentMode } from "@/types/editor";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconChevronDown,
  IconDownload,
  IconEye,
  IconPlus,
} from "@tabler/icons-react";

interface TopBarProps {
  documentMode: DocumentMode;
  onModeChange: (mode: DocumentMode) => void;
  saveNotice?: React.ReactNode;
  onPreview: () => void;
  onExport: () => void;
  onNew: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export function TopBar({
  documentMode,
  onModeChange,
  saveNotice,
  onPreview,
  onExport,
  onNew,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: TopBarProps) {
  const previewTitle = documentMode === "carousel" ? "Preview story" : "Preview in a new tab";
  return (
    <header className="editor-header">
      <div className="studio-identity">
        <a href="/" aria-label="Return to tools and drafts" title="Redwell Studio home">
          <svg width="29" height="29" viewBox="0 0 30 30" aria-hidden="true">
            <rect width="30" height="30" rx="9" fill="var(--rw-accent-hover)" />
            <rect x="8" y="8" width="14" height="14" rx="3.5" stroke="white" strokeWidth="2" fill="none" />
          </svg>
          <span>Redwell Studio</span>
        </a>
        <label className="studio-select studio-mode">
          <select
            aria-label="Editor mode"
            value={documentMode}
            onChange={(event) => onModeChange(event.target.value as DocumentMode)}
          >
            <option value="collage">Collage</option>
            <option value="carousel">Carousel</option>
          </select>
          <IconChevronDown size={14} aria-hidden="true" />
        </label>
        {saveNotice}
      </div>
      <div className="studio-actions">
        <fieldset aria-label="Edit history">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl/⌘ Z)"
          >
            <IconArrowBackUp size={19} />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl/⌘ Shift Z)"
          >
            <IconArrowForwardUp size={19} />
          </button>
        </fieldset>
        <button type="button" onClick={onNew} aria-label="New project" title="New project">
          <IconPlus size={17} />
          <span>New</span>
        </button>
        <button
          type="button"
          className="studio-preview"
          onClick={onPreview}
          aria-label={previewTitle}
          title={previewTitle}
        >
          <IconEye size={17} />
          <span>Preview</span>
        </button>
        <button type="button" onClick={onExport} className="studio-export">
          <IconDownload size={17} />
          Export
        </button>
      </div>
    </header>
  );
}
