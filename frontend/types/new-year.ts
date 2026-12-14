import type { CanvasElement, CarouselStoryTextItem, CollageStyle, LayoutCell, LayoutDefinition } from "./editor";
import { instagramCards } from "./instagram";

export interface Card extends LayoutDefinition {
  paper: string;
  captions: CarouselStoryTextItem[];
  accents?: CanvasElement[];
}

function heading(text: string, y: number, fontSize: number, color: string, label = false): CarouselStoryTextItem {
  return {
    id: label ? "label" : "headline", role: label ? "eyebrow" : "title", text,
    x: 0.025, y, width: 0.95, height: fontSize * 1.1 / 1080,
    fontSize, color, textBox: true, textAlign: "center", lineHeight: 1.06,
    fontFamily: label ? "sans" : "serif", fontWeight: label ? 600 : 400,
    letterSpacing: label ? 5 : -1,
  };
}

function card(id: string, name: string, paper: string, cells: LayoutCell[], ...captions: CarouselStoryTextItem[]): Card {
  return {
    id, name, paper, cells, photoCount: cells.length, categories: ["New Year"],
    captions: captions.map(item => ({ ...item, id: id + "-" + item.id })),
  };
}

function rows(columns: number, count: number, top: number, height: number): LayoutCell[] {
  const width = 0.92 / columns;
  return Array.from({ length: columns * count }, (_, i) => ({
    x: 0.04 + (i % columns) * width, y: top + Math.floor(i / columns) * height, width, height,
  }));
}

export const newYearCards = [
  card("ny-midnight", "Midnight", "#101c32", [
    { x: 0.045, y: 0.048, width: 0.91, height: 0.66 },
  ], heading("Happy New Year", 0.735, 118, "#fee3af"), heading("✦   2 0 2 7   ✦", 0.89, 36, "#fff8ec", true)),
  card("ny-toast", "A toast", "#822b36", [
    { x: 0.09, y: 0.29, width: 0.82, height: 0.62, rotation: -3, frameStyle: "card", frameColor: "#fff4dc" },
  ], heading("Cheers to 2027", 0.055, 125, "#fff1d6"), heading("01  /  01  /  27", 0.207, 27, "#ffe3c0", true)),
  card("ny-together", "Together", "#f7ecdb", [
    { x: 0.075, y: 0.1, width: 0.45, height: 0.56, rotation: -6, frameStyle: "polaroid", frameColor: "#fffdf9" },
    { x: 0.48, y: 0.14, width: 0.445, height: 0.56, rotation: 5, frameStyle: "polaroid", frameColor: "#fffdf9" },
  ], heading("Another year with you", 0.76, 91, "#843d32"), heading("HELLO, 2027", 0.892, 29, "#673f31", true)),
  card("ny-first-light", "First light", "#e1e8de", [
    { x: 0.04, y: 0.04, width: 0.92, height: 0.38 },
    { x: 0.04, y: 0.59, width: 0.46, height: 0.37 },
    { x: 0.5, y: 0.59, width: 0.46, height: 0.37 },
  ], heading("First light of 2027", 0.45, 100, "#203f35")),
  card("ny-seasons", "Four seasons", "#fbf4e8", [
    ...rows(2, 1, 0.04, 0.34), ...rows(2, 1, 0.62, 0.34),
  ], heading("2026", 0.385, 148, "#962f27"), heading("FOUR SEASONS IN PHOTOS", 0.55, 26, "#58312a", true)),
  card("ny-highlights", "Highlights", "#211d1b", [
    { x: 0.04, y: 0.23, width: 0.56, height: 0.73 },
    ...[0, 1, 2, 3].map(i => ({ x: 0.6 + (i % 2) * 0.18, y: 0.23 + Math.floor(i / 2) * 0.365, width: 0.18, height: 0.365 })),
  ], heading("My 2026 highlights", 0.06, 100, "#f6e8cb")),
  card("ny-six", "Six moments", "#f6eee9", rows(3, 2, 0.04, 0.345),
    heading("Six moments to keep", 0.765, 92, "#42243a"), heading("THE BEST OF 2026", 0.893, 28, "#853d4d", true)),
  card("ny-nine", "Best of 2026", "#193831", rows(3, 3, 0.21, 0.25),
    heading("Best of 2026", 0.038, 121, "#f4e5bd")),
  card("ny-calendar", "Year in photos", "#f2ebe1", rows(4, 3, 0.055, 0.245),
    heading("2026 in twelve frames", 0.828, 90, "#472d21")),
];

const cards = [...newYearCards, ...instagramCards];

export function collageCard(id: string | null) {
  return cards.find(item => item.id === id);
}

export function switchAccents(elements: CanvasElement[], next: Card | undefined, layerOrder: number) {
  const kept = elements.filter(item => !cards.some(card => card.accents?.some(original =>
    original.id === item.id && (Object.keys(item) as (keyof CanvasElement)[])
      .every(key => key === "layerOrder" || item[key] === original[key])
  )));
  const additions = next?.accents?.filter(item => !kept.some(other => other.id === item.id)) ?? [];
  return [...kept, ...additions.map(item => ({ ...item, layerOrder: layerOrder + item.zIndex }))];
}

export function cardStyle(style: CollageStyle, previous: Card | undefined, next: Card | undefined): CollageStyle {
  const { cardPaper, ...base } = style;
  const original = previous && cardPaper && style.backgroundColor === previous.paper && style.backgroundType === "color"
    ? { ...base, ...cardPaper } : base;
  if (!next) return original;
  return {
    ...original, backgroundType: "color", backgroundColor: next.paper,
    cardPaper: { backgroundType: original.backgroundType ?? "color", backgroundColor: original.backgroundColor },
  };
}

// Remove only untouched preset layers. Preserve any personal edits on layout changes.
export function switchCaptions(items: CarouselStoryTextItem[], next: Card | undefined, layerOrder: number) {
  const kept = items.filter(item => !cards.some(card => card.captions.some(original =>
    original.id === item.id && (Object.keys(item) as (keyof CarouselStoryTextItem)[])
      .every(key => key === "layerOrder" || item[key] === original[key])
  )));
  const additions = next?.captions.filter(item => !kept.some(other => other.id === item.id || other.role === item.role)) ?? [];
  return [...kept, ...additions.map((item, index) => ({ ...item, layerOrder: layerOrder + index }))];
}
