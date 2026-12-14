"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IconArrowLeft, IconArrowRight, IconDownload, IconSquareRounded } from "@tabler/icons-react";
import { downloadExport } from "../create/export-service";
import { pack, unpack, type Session } from "./projects";
import { duration, makeReel, motionRates, sizes, type Clip, type Reel } from "./reel-motion";
import { ReelPlayer, useReelFrames } from "./reel-player";
import "./reel.css";

const anchors = ["Top left", "Top center", "Top right", "Middle left", "Center", "Middle right",
  "Bottom left", "Bottom center", "Bottom right"];

export default function ReelEditor({ session, saveNotice }: { session: Session; saveNotice: ReactNode }) {
  const { project, sources, report } = session;
  const urls = useMemo(() => [...sources.keys()], [sources]);
  const [reel, setReel] = useState<Reel>(() => project.data ? unpack(project.data, urls) : makeReel(urls));
  const { frames, error } = useReelFrames(urls, 2160);
  const [selected, select] = useState(0);
  const [playing, play] = useState(false);
  const [time, seek] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [notice, notify] = useState("");
  const controller = useRef<AbortController | null>(null);
  const busy = progress !== null;
  const clip = reel.clips[selected];
  const [width, height] = sizes[reel.format];
  useEffect(() => () => controller.current?.abort(), []);

  function focus(index: number, current = reel) {
    play(false);
    select(index);
    seek(index * (current.seconds + current.pause));
  }
  function change(update: Partial<Reel>, index = selected) {
    const next = { ...reel, ...update };
    setReel(next);
    focus(index, next);
    notify("");
    report(pack(project, next, sources));
  }
  function edit(update: Partial<Clip>) {
    change({ clips: reel.clips.map((item, i) => i === selected ? { ...item, ...update } : item) });
  }
  function move(direction: number) {
    const clips = [...reel.clips];
    const target = selected + direction;
    [clips[selected], clips[target]] = [clips[target], clips[selected]];
    change({ clips }, target);
  }
  async function download() {
    if (!frames || controller.current) return;
    const task = new AbortController();
    controller.current = task;
    play(false);
    notify("");
    setProgress(0);
    try {
      const { encodeReel } = await import("./reel-export");
      const video = await encodeReel(reel, frames, task.signal, setProgress);
      task.signal.throwIfAborted();
      downloadExport(video, "redwell-zoom-out.mp4");
      notify("MP4 ready. Check your downloads.");
    } catch (e) {
      notify(task.signal.aborted ? "Export cancelled." :
        `Export failed. ${e instanceof Error ? e.message : "Try 30 fps or another browser."} Your edits are still here.`);
    } finally {
      controller.current = null;
      setProgress(null);
    }
  }
  return (
    <div className="rw-grid reel-editor">
      <header className="grid-bar">
        <a href="/instagram-carousel-maker" aria-label="Back to templates">
          <IconArrowLeft size={17} /><IconSquareRounded size={31} /><span>Redwell Studio</span>
        </a>
        <h1>Zoom Out Reel</h1>
        {saveNotice}
        <button type="button" className="grid-export" disabled={!frames || busy} onClick={download}>
          <IconDownload size={17} />{busy ? `${progress}%` : "Export MP4"}
        </button>
        {busy && <button type="button" onClick={() => controller.current?.abort()}>Cancel</button>}
      </header>
      <main className="grid-workspace">
        <section className="reel-stage" aria-label="Video preview">
          {frames ? <ReelPlayer {...{ reel, frames, playing, play, time, seek }} /> :
            <p role="status">{error || "Preparing photos…"}</p>}
          <p className="grid-hint" role="status">{notice || `${width} × ${height} · ${reel.fps} fps · ${duration(reel).toFixed(1)} s · Silent MP4`}</p>
        </section>
        <fieldset className="grid-panel" disabled={busy} aria-label="Reel settings">
          <div className="grid-line">
            <h2>Photo {selected + 1} of {reel.clips.length}</h2>
            <button type="button" disabled={!selected} aria-label="Move photo earlier" onClick={() => move(-1)}><IconArrowLeft size={18} /></button>
            <button type="button" disabled={selected === reel.clips.length - 1} aria-label="Move photo later" onClick={() => move(1)}><IconArrowRight size={18} /></button>
          </div>
          <div className="reel-strip">
            {reel.clips.map((item, index) => (
              <button type="button" key={item.src} aria-label={`Edit photo ${index + 1}`} aria-pressed={selected === index}
                style={{ backgroundImage: `url("${item.src}")` }} onClick={() => focus(index)}>{index + 1}</button>
            ))}
          </div>
          <div className="reel-placement">
            <div>
              <h2>Inset position</h2>
              <p>{!reel.loop && !selected ? "The first photo starts full screen." :
                `Photo ${selected || reel.clips.length} shrinks into this frame.`}</p>
            </div>
            <fieldset disabled={!reel.loop && !selected} aria-label="Inset position">
              {anchors.map((name, anchor) => (
                <button key={name} type="button" aria-label={name} title={name}
                  aria-pressed={clip.anchor === anchor} onClick={() => edit({ anchor })} />
              ))}
            </fieldset>
          </div>
          {(["x", "y"] as const).map(axis => (
            <label className="grid-slider" key={axis}>
              {axis === "x" ? "Crop X" : "Crop Y"}
              <input type="range" min="0" max="100" value={clip[axis]} onChange={e => edit({ [axis]: +e.target.value })} />
              <span>{clip[axis]}%</span>
            </label>
          ))}
          <div className="grid-line grid-adjust">
            <h2>Motion</h2>
            <label><input type="checkbox" checked={reel.loop} onChange={e => change({ loop: e.target.checked })} /> Loop</label>
          </div>
          <label className="reel-cadence">Stepped FPS
            <select value={reel.motionFps ?? 0} onChange={e => {
              change({ motionFps: +e.target.value as Reel["motionFps"] });
              if (frames) play(true);
            }}>
              {motionRates.map(rate => (
                <option key={rate} value={rate}>{rate ? `${rate} fps${rate === 5 ? " · Stutter" : ""}` : "Smooth"}</option>
              ))}
            </select>
          </label>
          <p>{reel.motionFps ? `The zoom moves ${reel.motionFps} times per second. Lower rates give bigger jumps.` : "The zoom moves continuously."}</p>
          <label className="grid-slider">Zoom time
            <input type="range" min=".6" max="3" step=".1" value={reel.seconds} onChange={e => change({ seconds: +e.target.value })} />
            <span>{reel.seconds.toFixed(1)}s</span>
          </label>
          <label className="grid-slider">Pause
            <input type="range" min="0" max=".5" step=".05" value={reel.pause} onChange={e => change({ pause: +e.target.value })} />
            <span>{reel.pause.toFixed(2)}s</span>
          </label>
          <label className="grid-slider">Inset size
            <input type="range" min="12" max="45" value={reel.inset} onChange={e => change({ inset: +e.target.value })} />
            <span>{reel.inset}%</span>
          </label>
          <div className="reel-output">
            <label>Format<select value={reel.format} onChange={e => change({ format: e.target.value as Reel["format"] })}>
              <option value="9:16">Reel · 9:16</option><option value="4:3">Classic · 4:3</option><option value="1:1">Square · 1:1</option>
            </select></label>
            <label>Export FPS<select value={reel.fps} onChange={e => change({ fps: +e.target.value as Reel["fps"] })}>
              <option value="30">30 fps</option><option value="60">60 fps</option>
            </select></label>
          </div>
          <p>Export starts at photo 1. Add music when posting your Reel.</p>
        </fieldset>
      </main>
    </div>
  );
}
