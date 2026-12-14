import { BufferTarget, CanvasSource, Mp4OutputFormat, Output, canEncodeVideo } from "mediabunny";
import { asciiDuration, asciiFps, asciiHeight, asciiWidth, drawAscii, type AsciiMotion, type AsciiScene } from "./ascii-motion";

export async function exportAsciiReel(scene: AsciiScene, motion: AsciiMotion, signal: AbortSignal, progress: (percent: number) => void) {
  const bitrate = 4_000_000;
  if (!await canEncodeVideo("avc", { width: asciiWidth, height: asciiHeight, bitrate })) {
    throw new Error("MP4 encoding is unavailable here. Try a current version of Chrome or Edge. PNG and text downloads still work.");
  }
  signal.throwIfAborted();
  const canvas = document.createElement("canvas");
  canvas.width = asciiWidth;
  canvas.height = asciiHeight;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Could not allocate the export canvas.");
  const target = new BufferTarget();
  const output = new Output({ target, format: new Mp4OutputFormat({ fastStart: "in-memory" }) });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate, keyFrameInterval: 2 });
  output.addVideoTrack(video, { frameRate: asciiFps });
  const frames = asciiDuration * asciiFps;
  try {
    await output.start();
    for (let frame = 0; frame < frames; frame++) {
      signal.throwIfAborted();
      const time = frame / asciiFps;
      drawAscii(context, scene, motion, time);
      await video.add(time, 1 / asciiFps);
      if (frame % 6 === 0) progress(Math.round(frame / frames * 100));
    }
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer?.byteLength) throw new Error("No video was produced. Try exporting again.");
    return new Blob([target.buffer], { type: "video/mp4" });
  } catch (error) {
    if (output.state === "started") await output.cancel();
    throw error;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
