"use client";

import { useEffect, useRef, useState } from "react";
import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { drawReel, duration, sizes, type Frames, type Reel } from "./reel-motion";

// Decode one file at a time, then retain only bounded rasters for playback.
export function useReelFrames(urls: string[], maxSide: number) {
  const [frames, setFrames] = useState<Frames>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const loaded: Frames = new Map();
    setFrames(undefined);
    setError("");
    async function prepare() {
      for (const url of urls) {
        const img = new Image();
        img.src = url;
        await img.decode();
        if (!active) return;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) throw Error();
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        loaded.set(url, canvas);
      }
      setFrames(loaded);
    }
    prepare().catch(() => {
      if (active) setError(`Could not prepare photo ${loaded.size + 1}. Try a smaller JPG or PNG.`);
    });
    return () => {
      active = false;
      loaded.forEach(canvas => { canvas.width = canvas.height = 0; });
    };
  }, [urls, maxSide]);
  return { frames, error };
}

export function ReelPlayer({ reel, frames, playing, play, time, seek }: {
  reel: Reel; frames: Frames; playing: boolean; play: (value: boolean) => void;
  time: number; seek: (time: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const label = useRef<HTMLOutputElement>(null);
  const position = useRef(time);
  const total = duration(reel);
  const [width, height] = sizes[reel.format];
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d", { alpha: false });
    if (!ctx) return;
    let id = 0;
    const start = performance.now();
    const offset = time >= total && playing ? 0 : Math.min(time, total);
    function paint(now: number) {
      const elapsed = offset + (playing ? Math.max(0, now - start) / 1000 : 0);
      const t = playing && reel.loop ? elapsed % total : Math.min(total, elapsed);
      position.current = t;
      drawReel(ctx!, reel, frames, t);
      if (slider.current) slider.current.value = String(t);
      if (label.current) label.current.value = `${t.toFixed(1)} / ${total.toFixed(1)} s`;
      if (playing && t < total) id = requestAnimationFrame(paint);
      else if (playing) { play(false); seek(total); }
    }
    paint(start);
    return () => cancelAnimationFrame(id);
  }, [playing, reel, frames, time, total, play, seek]);
  return (
    <div className="reel-player">
      <div className="reel-mat">
        <canvas ref={canvas} width={width / 2} height={height / 2} aria-label="Nested photo zoom preview" />
      </div>
      <div className="reel-transport">
        <button type="button" aria-label={playing ? "Pause Reel" : "Play Reel"} onClick={() => {
          seek(position.current);
          play(!playing);
        }}>
          {playing ? <IconPlayerPauseFilled size={17} /> : <IconPlayerPlayFilled size={17} />}
        </button>
        <input type="range" aria-label="Reel playhead" ref={slider} min={0} max={total} step={0.001}
          onChange={event => { play(false); seek(+event.target.value); }} />
        <output ref={label} aria-live="off" />
      </div>
    </div>
  );
}

export function ReelDemo({ reel }: { reel: Reel }) {
  const [urls] = useState(() => reel.clips.map(clip => clip.src));
  const { frames, error } = useReelFrames(urls, 800);
  const [playing, play] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [time, seek] = useState(0);
  return frames ? <ReelPlayer {...{ reel, frames, playing, play, time, seek }} /> :
    <p role="status">{error || "Preparing preview…"}</p>;
}
