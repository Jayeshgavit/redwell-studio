export const reelId = "nested-zoom";
export const motionRates = [0, 3, 5, 6, 10, 15] as const;
export const sizes = {
  "9:16": [1080, 1920],
  "4:3": [1440, 1080],
  "1:1": [1080, 1080],
} as const;

export interface Clip {
  src: string;
  x: number;
  y: number;
  // The previous picture lands at this point within this photo.
  anchor: number;
}

export interface Reel {
  clips: Clip[];
  format: keyof typeof sizes;
  fps: 30 | 60;
  motionFps?: (typeof motionRates)[number];
  seconds: number;
  pause: number;
  inset: number;
  loop: boolean;
}

export function makeReel(urls: string[]): Reel {
  return {
    clips: urls.map((src, i) => ({ src, x: 50, y: 50, anchor: i % 2 ? 2 : 0 })),
    format: "9:16", fps: 30, motionFps: 5, seconds: 1.6, pause: 0, inset: 23, loop: true,
  };
}

export function validReel(r: Reel, urls: string[]) {
  return Array.isArray(r?.clips) && urls.length >= 2 && urls.length <= 10 &&
    r.clips.length === urls.length && new Set(r.clips.map(c => c.src)).size === urls.length &&
    r.clips.every(c => urls.includes(c.src) && Number.isInteger(c.anchor) && c.anchor >= 0 && c.anchor <= 8 &&
      [c.x, c.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) &&
    Object.hasOwn(sizes, r.format) && [30, 60].includes(r.fps) && typeof r.loop === "boolean" &&
    motionRates.includes(r.motionFps ?? 0) &&
    [r.seconds, r.pause, r.inset].every(Number.isFinite) && r.seconds >= .6 && r.seconds <= 3 &&
    r.pause >= 0 && r.pause <= .5 && r.inset >= 12 && r.inset <= 45;
}

export function duration(r: Reel) {
  return (r.clips.length - (r.loop ? 0 : 1)) * (r.seconds + r.pause) + (r.loop ? 0 : .8);
}

// At the boundary the outgoing scene is exactly the inset inside the next
// scene. Both layers share a camera transform, including earlier nested photos.
export function layersAt(r: Reel, time: number) {
  const n = r.clips.length;
  const step = r.seconds + r.pause;
  const t = Math.max(0, time);
  const index = Math.min(n - 1, Math.floor(t / step + 1e-9));
  // Quantize only the camera, never the MP4 timestamps. Restart the cadence
  // at each reveal so a fractional pause can't shift the next photo's cue.
  const moving = Math.max(0, t - index * step - r.pause);
  const sampled = r.motionFps ? Math.floor(moving * r.motionFps + 1e-9) / r.motionFps : moving;
  const progress = !r.loop && index === n - 1 ? 0 :
    moving + 1e-9 >= r.seconds ? 1 : sampled / r.seconds;
  const ratio = r.inset / 100;
  const ease = progress * progress * (3 - 2 * progress);
  const next = (index + 1) % n;
  const anchor = (i: number) => {
    const point = r.clips[i].anchor;
    return [.1 + (point % 3) * .4, .1 + Math.floor(point / 3) * .4];
  };
  const [ax, ay] = anchor(next);
  let size = Math.pow(ratio, ease);
  let left = ax * (1 - size);
  let top = ay * (1 - size);
  const layers = [];
  if (progress > 0) {
    const parent = size / ratio;
    layers.push({ index: next, left: ax * (1 - parent), top: ay * (1 - parent), size: parent });
  }
  let i = index;
  while (size >= 1 / 1920) {
    layers.push({ index: i, left, top, size });
    if (!r.loop && i === 0) break;
    const [x, y] = anchor(i);
    left += size * x * (1 - ratio);
    top += size * y * (1 - ratio);
    size *= ratio;
    i = (i + n - 1) % n;
  }
  return layers;
}

export type Frames = Map<string, HTMLCanvasElement>;

export function drawReel(ctx: CanvasRenderingContext2D, r: Reel, frames: Frames, t: number) {
  const { width, height } = ctx.canvas;
  for (const layer of layersAt(r, t)) {
    const clip = r.clips[layer.index];
    const source = frames.get(clip.src);
    if (!source) throw new Error("A photo is missing. Reopen the draft and try again.");
    const scale = Math.max(width / source.width, height / source.height);
    const w = width / scale, h = height / scale;
    ctx.drawImage(source, (source.width - w) * clip.x / 100, (source.height - h) * clip.y / 100, w, h,
      layer.left * width, layer.top * height, layer.size * width, layer.size * height);
  }
}
