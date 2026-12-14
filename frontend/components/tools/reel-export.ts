import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, canEncodeVideo } from "mediabunny";
import { drawReel, duration, sizes, type Frames, type Reel } from "./reel-motion";

export async function encodeReel(reel: Reel, frames: Frames, signal: AbortSignal, progress: (percent: number) => void) {
  const [width, height] = sizes[reel.format];
  const fps = reel.fps;
  const bitrate = fps === 60 ? 16_000_000 : 10_000_000;
  if (!await canEncodeVideo("avc", { width, height, bitrate })) {
    throw new Error("MP4 encoding is unavailable here. Try a recent Chrome or Edge browser on HTTPS or localhost.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Cannot allocate the export canvas. Close other tabs and try again.");
  const target = new BufferTarget();
  const output = new Output({ target, format: new Mp4OutputFormat({ fastStart: "in-memory" }) });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: fps });
  const total = Math.round(duration(reel) * fps);
  try {
    await output.start();
    // Encode offline. A slow device takes longer, but never skips timeline frames.
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted();
      drawReel(ctx, reel, frames, i / fps);
      await video.add(i / fps, 1 / fps);
      if (i % 5 === 0) progress(Math.floor(i * 100 / total));
    }
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw new Error("No video was produced. Try again at 30 fps.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (error) {
    if (output.state === "started") await output.cancel();
    throw error;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
