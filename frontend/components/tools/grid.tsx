"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconArrowLeft, IconDownload, IconHandMove, IconRotate2, IconSquareRounded } from "@tabler/icons-react";
import type { Session } from "./projects";
import { gridCrop, gridDefaults as defaults, panGrid, profileTile, tilePosition } from "./geometry";
import { GridLayouts } from "./grid-layouts";
import { createZipExport, downloadExport } from "../create/export-service";

export default function Grid({ session, saveNotice }: { session: Session; saveNotice: ReactNode }) {
  const { project, sources, report } = session;
  const [settings, set] = useState<typeof defaults>(() =>
    project.data ? JSON.parse(project.data) : defaults,
  );
  const { rows, height, source } = settings;
  const [view, setView] = useState("Crop");
  const [profileHeight, setProfileHeight] = useState(1440);
  const previewHeight = view === "Profile" ? profileHeight : height;
  const drag = useRef<{ id: number; x: number; y: number; start: typeof settings } | null>(null);
  const [progress, show] = useState("");
  const [busy, lock] = useState(false);
  const [image, load] = useState<HTMLImageElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const urls = [...sources.keys()];
  const url = urls[source];
  const ready = image?.src === url && !!image;
  const crop = ready ? gridCrop(image.naturalWidth, image.naturalHeight, settings) : null;
  useEffect(() => {
    let current = true;
    load(undefined);
    if (canvas.current) canvas.current.width = 0;
    const img = new Image();
    img.src = url;
    img.decode().then(
      () => {
        if (current) load(img);
      },
      () => {
        if (current) show("Cannot read this image. Choose another photo.");
      },
    );
    return () => {
      current = false;
    };
  }, [url]);
  useEffect(() => {
    if (!canvas.current || !image) return;
    const c = canvas.current;
    const scale = 1100 / Math.max(3240, rows * previewHeight);
    const tileW = Math.round(1080 * scale);
    const tileH = Math.round(previewHeight * scale);
    c.width = tileW * 3;
    c.height = tileH * rows;
    const ctx = c.getContext("2d");
    if (!ctx) {
      show("Preview unavailable. Try another browser.");
      return;
    }
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    const [x, y, w, h] = gridCrop(image.naturalWidth, image.naturalHeight, settings);
    if (previewHeight === height) {
      ctx.drawImage(image, x, y, w, h, 0, 0, c.width, c.height);
      return;
    }
    const [dx, dy, sw, sh] = profileTile(w / 3, h / rows, previewHeight);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.drawImage(image, x + col * w / 3 + dx, y + row * h / rows + dy, sw, sh,
          col * tileW, row * tileH, tileW, tileH);
      }
    }
  }, [settings, image, rows, height, previewHeight]);
  function change(update: Partial<typeof defaults>, save = true) {
    const next = { ...settings, ...update };
    set(next);
    show("");
    if (save) report({ ...project, data: JSON.stringify(next), updated: Date.now() });
  }
  async function download() {
    if (!image || image.src !== url || busy) return;
    lock(true);
    const part = document.createElement("canvas");
    try {
      part.width = 1080;
      part.height = height;
      const ctx = part.getContext("2d");
      if (!ctx) throw Error();
      const entries = [];
      const [x, y, w, h] = gridCrop(image.naturalWidth, image.naturalHeight, settings);
      for (let i = 0; i < rows * 3; i++) {
        show("Rendering tile " + (i + 1) + " of " + rows * 3);
        const [col, row] = tilePosition(i, rows);
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 1080, height);
        ctx.drawImage(image, x + (w * col) / 3, y + (h * row) / rows, w / 3, h / rows, 0, 0, 1080, height);
        const blob = await new Promise<Blob>((resolve, reject) =>
          part.toBlob((b) => (b ? resolve(b) : reject(Error())), "image/jpeg", 0.96),
        );
        entries.push({ filename: String(i + 1).padStart(2, "0") + "-tile.jpg", blob });
      }
      downloadExport(await createZipExport(entries), "redwell-grid.zip");
      show("✓ ZIP ready. Post 01 first.");
    } catch {
      show("Export failed. Close other tabs or try a smaller image. Your draft is still here.");
    } finally {
      part.width = 0;
      lock(false);
    }
  }
  const ratio = 3240 / (rows * previewHeight);
  const canPanX = !!crop && image && image.naturalWidth - crop[2] > 0.001;
  const canPanY = !!crop && image && image.naturalHeight - crop[3] > 0.001;
  const canDrag = view === "Crop" && !busy && (canPanX || canPanY);
  return (
    <div className="rw-grid">
      <header className="grid-bar">
        <a href="/" aria-label="Back to Redwell Studio">
          <IconArrowLeft size={17} />
          <IconSquareRounded size={31} stroke={2.5} />
          <span>Redwell Studio</span>
        </a>
        <h1>Grid maker</h1>
        {saveNotice}
        <button type="button" className="grid-export" disabled={!ready || busy} onClick={download}>
          <IconDownload size={17} />
          {busy ? "Exporting…" : "Export ZIP"}
        </button>
      </header>
      <main className="grid-workspace">
        <section className="grid-stage" aria-label="Grid preview">
          <fieldset aria-label="Preview mode" className="grid-switch">
            {["Crop", "Profile", "Post order"].map(mode => (
              <button type="button" key={mode} aria-pressed={view === mode} onClick={() => {
                setView(mode);
                if (ready && !busy) show("");
              }}>
                {mode}
              </button>
            ))}
          </fieldset>
          <div className="grid-mat">
            <div
              className="grid-art"
              data-mode={view}
              data-draggable={!!canDrag}
              style={{ aspectRatio: ratio, width: `min(100cqw, ${ratio * 100}cqh)` }}
            >
              <canvas
                ref={canvas}
                aria-label="Photo crop. Use the position sliders or drag the image."
                onPointerDown={event => {
                  if (!canDrag || !event.isPrimary || event.button !== 0) return;
                  drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: settings };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={event => {
                  const d = drag.current;
                  if (!d || event.pointerId !== d.id || !crop || !image || !canDrag) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  change({
                    x: panGrid(d.start.x, (event.clientX - d.x) / rect.width, image.naturalWidth, crop[2]),
                    y: panGrid(d.start.y, (event.clientY - d.y) / rect.height, image.naturalHeight, crop[3]),
                  }, false);
                }}
                onLostPointerCapture={event => {
                  if (drag.current?.id !== event.pointerId) return;
                  drag.current = null;
                  change({});
                }}
              />
              <div className="grid-guides" aria-hidden="true">
                {Array.from({ length: rows * 3 }, (_, index) => rows * 3 - index).map(number => (
                  <span key={number}>
                    {view === "Post order" && <b>{String(number).padStart(2, "0")}</b>}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {view === "Profile" && ready && !progress ? (
            <label className="grid-hint">
              Preview only
              <select aria-label="Profile preview ratio" value={profileHeight}
                onChange={event => setProfileHeight(+event.target.value)}>
                <option value={1440}>3:4 portrait</option>
                <option value={1350}>4:5 portrait</option>
                <option value={1080}>1:1 square</option>
              </select>
            </label>
          ) : <p className="grid-hint" role="status">
            {progress || (!ready ? "Opening photo…" : view === "Post order" ?
              "Post 01 first. Work right to left, starting at the bottom." :
              canDrag ? <><IconHandMove size={16} /> Drag to position your photo</> : "Zoom in to reposition your photo.")}
          </p>}
        </section>
        <fieldset disabled={busy} className="grid-panel" aria-label="Grid settings">
          {urls.length > 1 && (
            <div className="grid-sources">
              {urls.map((item, i) => (
                <button key={item} type="button" aria-label={"Select photo " + (i + 1)}
                  aria-pressed={source === i} onClick={() => change({ source: i })}
                  style={{ backgroundImage: "url(" + item + ")" }} />
              ))}
            </div>
          )}
          <div className="grid-line"><h2>Layout</h2><span>{rows * 3} tiles</span></div>
          <GridLayouts rows={rows} choose={rows => change({ rows })} />
          <h2>Export ratio</h2>
          <fieldset aria-label="Tile ratio" className="grid-ratios">
            {[1080, 1350, 1440].map((size, index) => (
              <button type="button" key={size} aria-pressed={height === size}
                onClick={() => change({ height: size })}>
                <span style={{ aspectRatio: 1080 / size }} />{["1:1", "4:5", "3:4"][index]}
              </button>
            ))}
          </fieldset>
          <div className="grid-line grid-adjust">
            <h2>Position</h2>
            <button type="button" onClick={() => change({ x: 50, y: 50, zoom: 100 })}
              disabled={settings.x === 50 && settings.y === 50 && settings.zoom === 100}>
              <IconRotate2 size={15} /> Reset
            </button>
          </div>
          {(["zoom", "x", "y"] as const).map((key, index) => (
            <label className="grid-slider" key={key}>
              {["Zoom", "Horizontal", "Vertical"][index]}
              <input type="range" min={index ? 0 : 100} max={index ? 100 : 400}
                disabled={index === 1 ? !canPanX : index === 2 ? !canPanY : false}
                value={Math.round(settings[key])}
                onChange={event => change({ [key]: +event.target.value })} />
              <span>{Math.round(settings[key])}%</span>
            </label>
          ))}
          <div className="grid-details">
            <strong>{rows * 3} JPG files</strong> · 1080 × {height} px each
            <p>Numbered in posting order. Guides stay out of the export.</p>
          </div>
        </fieldset>
      </main>
    </div>
  );
}
