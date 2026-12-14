export const gridDefaults = { rows: 3, height: 1080, x: 50, y: 50, zoom: 100, source: 0 };

// A profile crops each published tile independently, so the seams can shift.
export function profileTile(width: number, height: number, profileHeight: number) {
  const w = Math.min(width, height * 1080 / profileHeight);
  const h = Math.min(height, width * profileHeight / 1080);
  return [(width - w) / 2, (height - h) / 2, w, h] as const;
}

// Convert a drag measured in preview widths/heights into the crop's available travel.
export function panGrid(position: number, delta: number, imageSize: number, cropSize: number) {
  const travel = imageSize - cropSize;
  if (travel < 0.001) return position;
  return Math.min(100, Math.max(0, position - (100 * delta * cropSize) / travel));
}

export function gridCrop(
  width: number,
  height: number,
  s: { rows: number; height: number; x: number; y: number; zoom: number },
) {
  const w = 3240,
    h = s.rows * s.height,
    scale = (Math.max(w / width, h / height) * s.zoom) / 100;
  return [
    ((width - w / scale) * s.x) / 100,
    ((height - h / scale) * s.y) / 100,
    w / scale,
    h / scale,
  ] as const;
}
export function tilePosition(index: number, rows: number) {
  const position = rows * 3 - index - 1;
  return [position % 3, Math.floor(position / 3)];
}
