export const asciiWidth = 720;
export const asciiHeight = 1280;
export const asciiDuration = 6;
export const asciiStill = 3;
export const asciiFps = 30;
const rows = 64;
const columns = 54;
const ramp = " .:-=+*#%@";

export const asciiLooks = {
  terminal: { label: "Terminal green", background: "#10150e", low: [68, 95, 58], high: [227, 255, 170] },
  paper: { label: "Warm paper", background: "#191410", low: [125, 89, 71], high: [255, 226, 186] },
  original: { label: "Original colors", background: "#080e14", low: [76, 95, 113], high: [235, 247, 255] },
} as const;

export const asciiMotions = { scatter: "Assemble & scatter", scan: "Scanning reveal" } as const;
export type AsciiLook = keyof typeof asciiLooks;
export type AsciiMotion = keyof typeof asciiMotions;

function noise(seed: number) {
  const value = Math.sin(seed * 91.345 + 17.315) * 43758.5453;
  return value - Math.floor(value);
}

export function sampleAscii(image: HTMLImageElement) {
  if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("Choose a photo up to 40 megapixels.");
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not open a drawing surface. Try reloading the page.");
  const scale = Math.max(asciiWidth / image.naturalWidth, asciiHeight / image.naturalHeight);
  const cropWidth = asciiWidth / scale;
  const cropHeight = asciiHeight / scale;
  context.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2,
    cropWidth, cropHeight, 0, 0, columns, rows);
  const { data } = context.getImageData(0, 0, columns, rows);
  return Array.from({ length: rows * columns }, (_, i) => {
    const [r, g, b, alpha] = data.subarray(i * 4, i * 4 + 4);
    return { r, g, b, light: ((.2126 * r + .7152 * g + .0722 * b) / 255 * (alpha / 255)) ** .76 };
  });
}

export function makeAscii(samples: ReturnType<typeof sampleAscii>, alphabet: string, look: AsciiLook) {
  const palette = asciiLooks[look];
  const letters = Array.from(alphabet.normalize().replace(/[^\p{L}\p{N}\p{P}\p{S}]/gu, ""));
  const cells = samples.map(({ r, g, b, light }, i) => {
    const x = (i % columns + .5) * asciiWidth / columns;
    const y = (Math.floor(i / columns) + .5) * asciiHeight / rows;
    const angle = Math.atan2(y - asciiHeight / 2, x - asciiWidth / 2) + (noise(i) - .5) * 1.7;
    const distance = 100 + noise(i + 103) * 260;
    const color = look === "original"
      ? [r, g, b].map(channel => Math.round(channel * .76 + 46))
      : palette.low.map((channel, j) => Math.round(channel + (palette.high[j] - channel) * light));
    const glyph = light < .13 ? " " : letters.length ? letters[i % letters.length] : ramp[Math.round(light * (ramp.length - 1))];
    return { x, y, light, glyph, color: `rgb(${color.join(",")})`, dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance, delay: noise(i + 37) * .26 };
  });
  return { cells, background: palette.background, custom: letters.length > 0 };
}

export type AsciiScene = ReturnType<typeof makeAscii>;

export function asciiText(scene: AsciiScene) {
  return Array.from({ length: rows }, (_, row) =>
    scene.cells.slice(row * columns, (row + 1) * columns).map(cell => cell.glyph).join("")
  ).join("\n");
}

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function drawAscii(context: CanvasRenderingContext2D, scene: AsciiScene, motion: AsciiMotion, seconds: number) {
  const progress = (seconds % asciiDuration) / asciiDuration;
  context.globalAlpha = 1;
  context.fillStyle = scene.background;
  context.fillRect(0, 0, asciiWidth, asciiHeight);
  context.font = "bold 18px Consolas, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const cell of scene.cells) {
    if (cell.glyph === " ") continue;
    const scanDelay = cell.y / asciiHeight * .26;
    const arrive = motion === "scan" ? ease((progress - scanDelay) / .055) : ease((progress - cell.delay * .35) / .31);
    const leave = motion === "scan" ? ease((progress - .66 - scanDelay) / .055) : ease((progress - .65 - cell.delay * .18) / .27);
    const visible = arrive * (1 - leave);
    if (visible < .028) continue;
    const drift = motion === "scan" ? 0 : 1 - visible;
    context.globalAlpha = visible * (scene.custom ? .23 + cell.light * .77 : 1);
    context.fillStyle = cell.color;
    context.fillText(cell.glyph, cell.x + cell.dx * drift, cell.y + cell.dy * drift, asciiWidth / columns - .4);
  }
  context.globalAlpha = 1;
}
