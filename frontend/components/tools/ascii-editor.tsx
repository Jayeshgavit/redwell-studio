"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IconDownload, IconPlayerPause, IconPlayerPlay, IconUpload } from "@tabler/icons-react";
import {
  asciiDuration, asciiHeight, asciiLooks, asciiMotions, asciiStill, asciiText, asciiWidth,
  drawAscii, makeAscii, sampleAscii, type AsciiLook, type AsciiMotion, type AsciiScene,
} from "./ascii-motion";
import styles from "./ascii-editor.module.css";

const sample = "/assets/studio/1470770841072-f978cf4d019e.webp";

async function readPhoto(src: string) {
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw new Error("Could not open that photo. Try a different JPG, PNG, or WebP.");
  }
  return sampleAscii(image);
}

function stillPng(scene: AsciiScene, motion: AsciiMotion) {
  const canvas = document.createElement("canvas");
  canvas.width = asciiWidth;
  canvas.height = asciiHeight;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Could not allocate the export canvas.");
  drawAscii(context, scene, motion, asciiStill);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    canvas.width = canvas.height = 0;
    if (blob) resolve(blob);
    else reject(new Error("Could not save the PNG."));
  }, "image/png"));
}

export default function AsciiEditor() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const sourceRevision = useRef(0);
  const playhead = useRef(asciiStill);
  const job = useRef<AbortController | null>(null);
  const [samples, setSamples] = useState<ReturnType<typeof sampleAscii>>();
  const [source, setSource] = useState("Sample photo");
  const [letters, setLetters] = useState("");
  const [look, setLook] = useState<AsciiLook>("terminal");
  const [motion, setMotion] = useState<AsciiMotion>("scatter");
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<number>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const scene = useMemo(() => samples && makeAscii(samples, letters, look), [samples, letters, look]);
  const exporting = progress !== undefined;

  useEffect(() => {
    const revision = ++sourceRevision.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    readPhoto(sample).then(image => {
      if (revision !== sourceRevision.current) return;
      setSamples(image);
      setLoading(false);
      setPlaying(!preference.matches);
    }).catch((reason: Error) => {
      if (revision !== sourceRevision.current) return;
      setLoading(false);
      setError(reason.message);
    });
    return () => {
      sourceRevision.current++;
      job.current?.abort();
    };
  }, []);

  useEffect(() => {
    const context = canvas.current?.getContext("2d", { alpha: false });
    if (!scene || !context) return;
    drawAscii(context, scene, motion, playhead.current);
    if (!playing || exporting) return;
    const origin = performance.now();
    const offset = playhead.current;
    let lastFrame = -1;
    let frame = 0;
    function render(now: number) {
      if (!context || !scene) return;
      const time = (now - origin) / 1000;
      const number = Math.floor(time * 30);
      if (number !== lastFrame) {
        playhead.current = (time + offset) % asciiDuration;
        drawAscii(context, scene, motion, playhead.current);
        lastFrame = number;
      }
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [scene, motion, playing, exporting]);

  async function load(src: string, label: string, release?: () => void) {
    const revision = ++sourceRevision.current;
    setLoading(true);
    setError("");
    setStatus("");
    try {
      const image = await readPhoto(src);
      if (revision !== sourceRevision.current) return;
      playhead.current = asciiStill;
      setSamples(image);
      setSource(label);
    } catch (reason) {
      if (revision === sourceRevision.current) setError(reason instanceof Error ? reason.message : "Could not load the photo.");
    } finally {
      release?.();
      if (revision === sourceRevision.current) setLoading(false);
    }
  }

  function choose(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (!file.size || file.size > 30_000_000) {
      setError("Choose a non-empty file up to 30 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    void load(url, file.name, () => URL.revokeObjectURL(url));
  }

  async function download(format: "mp4" | "png" | "txt") {
    if (!scene || job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setError("");
    setStatus("");
    setProgress(0);
    try {
      const { downloadExport } = await import("../create/export-service");
      let blob: Blob;
      if (format === "mp4") {
        const { exportAsciiReel } = await import("./ascii-export");
        blob = await exportAsciiReel(scene, motion, controller.signal, setProgress);
      } else if (format === "png") {
        blob = await stillPng(scene, motion);
      } else {
        blob = new Blob([asciiText(scene)], { type: "text/plain;charset=utf-8" });
      }
      controller.signal.throwIfAborted();
      downloadExport(blob, `redwell-ascii.${format}`);
      setStatus(`${format.toUpperCase()} download ready.`);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Export failed. Please try again.");
    } finally {
      job.current = null;
      setProgress(undefined);
    }
  }

  return (
    <div className={styles.editor}>
      <figure className={styles.screen}>
        <canvas ref={canvas} width={asciiWidth} height={asciiHeight} aria-label="Portrait ASCII artwork preview" />
        {!scene && <span className={styles.blank}>{loading ? "Opening sample…" : "Add a photo to start"}</span>}
        <button className={styles.play} type="button" disabled={!scene || exporting}
          onClick={() => setPlaying(!playing)}>
          {playing ? <IconPlayerPause size={17} /> : <IconPlayerPlay size={17} />}
          {playing ? "Pause" : "Play"}
        </button>
      </figure>
      <div className={styles.controls}>
        <fieldset disabled={loading || exporting}>
          <input ref={picker} hidden type="file" accept="image/jpeg,image/png,image/webp"
            onChange={event => { choose(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
          <div className={styles.photo}>
            <div><strong>Source photo</strong><p title={source}>{source}</p></div>
            <button type="button" className="site-button site-button-outline"
              onClick={() => picker.current?.click()}><IconUpload size={17} /> Add photo</button>
          </div>
          {source !== "Sample photo" && <button className={styles.sample} type="button"
            onClick={() => void load(sample, "Sample photo")}>Use sample photo</button>}
          <div className={styles.options}>
            <label>Ink color
              <select value={look} onChange={event => setLook(event.target.value as AsciiLook)}>
                {Object.entries(asciiLooks).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
              </select>
            </label>
            <label>Motion
              <select value={motion} onChange={event => setMotion(event.target.value as AsciiMotion)}>
                {Object.entries(asciiMotions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.letters}>Custom characters <span>Optional</span>
            <input type="text" value={letters} maxLength={36} placeholder="Try your name"
              onChange={event => setLetters(event.target.value)} />
          </label>
        </fieldset>
        <div className={styles.download}>
          <button className="site-button site-button-red" type="button" disabled={!scene || loading || exporting}
            onClick={() => void download("mp4")}><IconDownload size={18} /> Download MP4</button>
          <p>6 seconds · 720 × 1280 · Silent video</p>
          <div>
            <button className="site-button site-button-outline" type="button" disabled={!scene || loading || exporting}
              onClick={() => void download("png")}>Save PNG</button>
            <button className="site-button site-button-outline" type="button" disabled={!scene || loading || exporting}
              onClick={() => void download("txt")}>Save ASCII text</button>
          </div>
        </div>
        {exporting && <p role="status">Preparing download… {progress}%</p>}
        {status && <p role="status">{status}</p>}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
