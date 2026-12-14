"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconLock, IconUpload, IconFolder } from "@tabler/icons-react";
import { GridLayouts } from "./grid-layouts";
import { gridDefaults } from "./geometry";
import { reelId, validReel } from "./reel-motion";
import {
  unpack,
  checkImage,
  keys,
  tools,
  drafts,
  erase,
  save,
  project,
  handoff,
  type Tool,
  type Project,
  type Session,
} from "./projects";
const Editor = dynamic(() => import("../create/editor-shell").then((m) => m.EditorShell), {
  ssr: false,
  loading: () => <p role="status">Opening studio…</p>,
});
const Grid = dynamic(() => import("./grid"), {
  ssr: false,
  loading: () => <p role="status">Opening grid…</p>,
});
const ReelEditor = dynamic(() => import("./reel-editor"), {
  ssr: false,
  loading: () => <p role="status">Opening Reel editor…</p>,
});
const Gallery = dynamic(() => import("./template-gallery"), {
  loading: () => <p role="status">Loading templates…</p>,
});
const samples = [
  "1568282167464-cb0d811b05c2",
  "1490750967868-88aa4486c946",
  "1470770841072-f978cf4d019e",
  "1518837695005-2083093ee35b",
  "1476514525535-07fb3b4ae5f1",
  "1500530855697-b586d89ba3ee",
];
function sample(i: number, key: number) {
  return <span key={key} style={{ backgroundImage: "url(/assets/studio/" + samples[i] + ".webp)" }} />;
}
export function Launcher({ tool }: { tool?: Tool }) {
  const router = useRouter();
  const [active, setActive] = useState<Project>();
  const [gridRows, setGridRows] = useState(gridDefaults.rows);
  const [session, setSession] = useState<Session>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState<Project[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const uploadLimit = !tool || tool === "collage" ? 12 : 10;
  const latest = useRef<Project | null>(null);
  const queue = useRef(Promise.resolve());
  const report = useCallback((value: Project) => {
    latest.current = value;
    setStatus("Saving…");
    queue.current = queue.current.then(async () => {
      if (latest.current !== value) return;
      try {
        await save(value);
        if (latest.current === value) setStatus("Saved locally");
      } catch {
        if (latest.current === value) setStatus("Not saved · Free storage and retry");
      }
    });
  }, []);
  useEffect(() => {
    if (!active) return;
    const sources = new Map(active.files.map((file) => [URL.createObjectURL(file), file]));
    setSession({ project: active, sources, report });
    return () => {
      for (const url of sources.keys()) URL.revokeObjectURL(url);
    };
  }, [active, report]);
  useEffect(() => {
    const pending = handoff.current;
    if (pending && pending.tool === (tool || "selection")) {
      setActive(pending);
      handoff.current = undefined;
      if (tool === "carousel" && !pending.data && !pending.templateId) return;
      if (!pending.data) report(pending);
      else setStatus("Saved locally");
    }
  }, [tool, report]);
  useEffect(() => {
    if (!busy && (!status || status === "Saved locally")) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [busy, status]);
  useEffect(() => {
    if (!active || tool) return;
    function carry(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || event.ctrlKey || event.metaKey) return;
      const key = link.pathname === "/create" ? "collage" : keys.find((k) => tools[k].path === link.pathname);
      if (!key || link.closest(".rw-choices") || !active) return;
      event.preventDefault();
      if (!busy) {
        if (key === "carousel" && active.files.length > 10) {
          setError("Carousel accepts up to 10 photos. Remove some photos or choose Collage.");
          return;
        }
        handoff.current = project(key, active.files);
        router.push(tools[key].path + link.search + link.hash);
      }
    }
    document.addEventListener("click", carry, true);
    return () => document.removeEventListener("click", carry, true);
  }, [active, busy, router, tool]);
  function open(value: Project) {
    if (value.tool === "carousel" && !value.data && value.files.length > 10) {
      setError("Carousel accepts up to 10 photos. Remove some photos or choose Collage.");
      return;
    }
    dialog.current?.close();
    if (value.tool === (tool || "selection")) {
      setActive(value);
      setError("");
      if (!value.data || value.tool === "grid") report(value);
      else setStatus("Saved locally");
      return;
    }
    handoff.current = value;
    router.push(value.tool === "selection" ? "/" : tools[value.tool].path);
  }
  async function upload(files: File[], templateId?: string) {
    if (!files.length || busy) return;
    setBusy(true);
    const accepted = [...(active?.files || [])],
      errors: string[] = [];
    for (const file of files) {
      try {
        if (accepted.length >= uploadLimit) throw Error(`Maximum ${uploadLimit} photos. Choose a smaller selection.`);
        await checkImage(file);
        accepted.push(file);
      } catch (e) {
        errors.push(file.name + " — " + (e instanceof Error ? e.message : "Cannot open photo."));
      }
    }
    setBusy(false);
    if (templateId === reelId && accepted.length < 2) {
      setError([...errors, "Select at least two valid photos together to make a Reel."].join("\n"));
      return;
    }
    if (accepted.length > (active?.files.length || 0)) {
      const value = project(tool || "selection", accepted);
      if (tool === "grid") value.data = JSON.stringify({ ...gridDefaults, rows: gridRows });
      if (active) value.id = active.id;
      if (templateId) value.templateId = templateId;
      if (tool && errors.length && !confirm(errors.join("\n") + "\nOpen the remaining photos?")) {
        setError(errors.join("\n"));
        return;
      }
      open(value);
    }
    setError(errors.join("\n"));
  }
  function resume(value: Project) {
    try {
      if (value.data) {
        const state = unpack(
          value.data,
          value.files.map((_, i) => String(i)),
        );
        if (value.templateId === reelId) {
          if (!validReel(state, value.files.map((_, i) => String(i)))) throw Error();
        } else if (value.tool === "grid") {
          if (
            !value.files[state.source] ||
            ![1080, 1350, 1440].includes(state.height) ||
            ![1, 2, 3, 4].includes(state.rows)
          )
            throw Error();
        } else if (
          !state.collage?.photos ||
          (state.documentMode === "carousel" &&
            !state.carousel?.slides?.some((s: { id: string }) => s.id === state.carousel.activeSlideId))
        )
          throw Error();
      }
      if (
        status.startsWith("Not") &&
        !confirm("Your current selection is not saved. Open this draft anyway?")
      )
        return;
      open(value);
    } catch {
      dialog.current?.close();
      setError(
        "This draft is incomplete. The saved copy has been kept. Try another draft or reopen your originals.",
      );
    }
  }
  async function showDrafts() {
    try {
      await queue.current;
      setSaved((await drafts()).sort((a, b) => b.updated - a.updated));
      dialog.current?.showModal();
    } catch {
      setError("Cannot access drafts. Allow site storage in this browser.");
    }
  }
  async function remove(id: string) {
    if (!confirm("Permanently delete this local draft?")) return;
    try {
      await queue.current;
      await erase(id);
      setSaved((rows) => rows.filter((row) => row.id !== id));
      if (active?.id === id) {
        latest.current = null;
        setActive(undefined);
        setSession(undefined);
        setStatus("");
      }
    } catch {
      dialog.current?.close();
      setError("Could not delete this draft. Check site storage.");
    }
  }
  const notice = (
    <button
      data-saved={status === "Saved locally"}
      title={status.startsWith("Not") ? "Retry saving locally" : status}
      className={status.startsWith("Not") ? "rw-save rw-failed" : "rw-save"}
      type="button"
      onClick={() => latest.current && report(latest.current)}
      aria-live="polite"
    >
      {status}
    </button>
  );
  const browsing = tool === "carousel" && !session?.project.data && !session?.project.templateId;
  if (tool && session && !browsing) {
    return createPortal(
      <div className="rw-live">
        {session.project.templateId === reelId ? (
          <ReelEditor session={session} saveNotice={notice} />
        ) : tool === "grid" ? (
          <Grid session={session} saveNotice={notice} />
        ) : (
          <Editor session={session} saveNotice={notice} />
        )}
      </div>,
      document.body,
    );
  }
  const urls = session ? [...session.sources.keys()] : [];
  return (
    <>
      {browsing ? (
        <Gallery
          samples={samples}
          photos={urls}
          busy={busy}
          error={error}
          onDrafts={showDrafts}
          onChoose={(id, files) => {
            if (files.length) void upload(files, id);
            else if (active?.files.length) open({ ...active, templateId: id });
          }}
        />
      ) : (
        <div className={"rw-work" + (tool === "grid" ? " grid-start" : tool ? " rw-single" : "")}>
          {tool === "grid" && (
            <div className="grid-example" aria-label={`Example split into ${gridRows * 3} tiles`} role="img">
              <div style={{ aspectRatio: `3 / ${gridRows}`, backgroundImage: `url(/assets/studio/${samples[0]}.webp)`, ...{ "--grid-ratio": 3 / gridRows } }}>
                {Array.from({ length: gridRows * 3 }, (_, index) => index + 1).map(tile => <span key={tile} />)}
              </div>
            </div>
          )}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: The native picker button provides the keyboard equivalent to dropping files. */}
          <section
            className="rw-drop"
            aria-label="Add photos"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void upload([...e.dataTransfer.files]);
            }}
          >
            {tool === "grid" ? (
              <>
                <h2>Choose your grid</h2>
                <GridLayouts rows={gridRows} choose={setGridRows} />
              </>
            ) : urls.length ? (
              <div className="rw-strip">
                {urls.map((url, i) => (
                  <button
                    type="button"
                    key={url}
                    aria-label={"Remove photo " + (i + 1)}
                    style={{ backgroundImage: "url(" + url + ")" }}
                    onClick={() => {
                      if (!active) return;
                      if (urls.length === 1) {
                        void remove(active.id);
                        return;
                      }
                      if (confirm("Remove photo " + (i + 1) + "?"))
                        open({
                          ...active,
                          updated: Date.now(),
                          files: active.files.filter((_, index) => index !== i),
                        });
                    }}
                  >
                    ×
                  </button>
                ))}
              </div>
            ) : (
              <div className="rw-prints" aria-hidden="true">
                {[1, 0, 3].map(sample)}
              </div>
            )}
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                void upload(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
            <button
              type="button"
              className="site-button site-button-red"
              disabled={busy || urls.length >= uploadLimit}
              onClick={() => picker.current?.click()}
            >
              <IconUpload size={20} />
              {busy ? "Opening…" : tool === "grid" ? "Choose a photo" : urls.length ? "Add more photos" : "Add photos"}
            </button>
            <p>{urls.length ? urls.length + " selected · Choose a tool" : "or drag and drop here"}</p>
            {urls.length ? notice : <small>JPG, PNG, WebP · 30 MB each</small>}
          </section>
          {!tool && (
            <section className="rw-choices">
              {keys.map((key, i) => (
                <Link
                  className="rw-choice"
                  prefetch={false}
                  key={key}
                  href={tools[key].path}
                  onClick={(event) => {
                    if (busy) {
                      event.preventDefault();
                      return;
                    }
                    if (active) {
                      event.preventDefault();
                      open(project(key, active.files));
                    }
                  }}
                >
                  <span aria-hidden="true" className={"rw-sample rw-s" + i}>
                    {[[2, 4, 5], [0, 3, 0], [5]][i].map(sample)}
                  </span>
                  <span>
                    <strong>{tools[key].name}</strong>
                    {tools[key].summary}
                  </span>
                  <b aria-hidden="true">↗</b>
                </Link>
              ))}
            </section>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="rw-error">
          {error}
        </p>
      )}
      {!browsing && (
        <div className="rw-private">
          <IconLock size={16} /> Photos stay on your device{" "}
          <button type="button" onClick={showDrafts}>
            <IconFolder size={17} />
            Drafts
          </button>
        </div>
      )}
      <dialog onClose={() => setSaved([])} ref={dialog} className="rw-dialog" aria-label="Local drafts">
        <div>
          <strong>Local drafts</strong>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <p>{saved.length ? "Stored only in this browser." : "No saved drafts yet."}</p>
        {saved.map((value) => (
          <div key={value.id}>
            <button type="button" onClick={() => resume(value)}>
              {value.templateId === reelId ? "Zoom Out Reel" : value.tool === "selection" ? "Photo selection" : tools[value.tool].name}
              <br />
              {new Date(value.updated).toLocaleString()} · {value.files.length} photos
            </button>
            <button type="button" className="text-red-700" onClick={() => remove(value.id)}>
              Delete
            </button>
          </div>
        ))}
      </dialog>
    </>
  );
}
