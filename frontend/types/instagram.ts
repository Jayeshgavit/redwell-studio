import type { CanvasElement, CarouselStoryTextItem, LayoutCell } from "./editor";
import type { Card } from "./new-year";

function print(x: number, y: number, width: number, height: number, rotation = 0, frameStyle?: LayoutCell["frameStyle"]): LayoutCell {
  return { x, y, width, height, rotation, frameStyle, frameColor: "#fffcf3" };
}

export function accent(assetId: "washi" | "postmark" | "bow" | "barcode", x: number, y: number, width: number, rotation = 0): CanvasElement {
  const ratio = { washi: 108 / 480, postmark: 244 / 420, bow: 280 / 350, barcode: 80 / 360 };
  return {
    id: assetId, assetId, type: "doodle", src: "/assets/elements/doodles/custom/" + assetId + ".svg",
    x, y, width, height: width * ratio[assetId], rotation, opacity: 1, scaleX: 1, scaleY: 1,
    flipX: false, flipY: false, zIndex: 0, supportsColor: false,
  };
}

function title(text: string, y: number, fontSize: number, color: string, label = false): CarouselStoryTextItem {
  const role = label ? "eyebrow" : "title";
  return {
    id: role, role, text, x: .025, y, width: .95, height: fontSize * 1.1 / 1080,
    fontSize, color, textBox: true, textAlign: "center", lineHeight: 1.04,
    fontFamily: label ? "sans" : "serif", fontWeight: label ? 700 : 400, letterSpacing: label ? 4 : -2,
  };
}

function spread(id: string, name: string, paper: string, cells: LayoutCell[], captions: CarouselStoryTextItem[], accents: CanvasElement[]): Card {
  return {
    id, name, paper, cells, photoCount: cells.length, categories: ["Instagram", "Creative"],
    captions: captions.map(item => ({ ...item, id: id + "-" + item.id })),
    accents: accents.map((item, i) => ({ ...item, id: id + "-detail-" + i, zIndex: i })),
  };
}

export const instagramCards = [
  spread("ig-cover", "Cover story", "#f7f5eb", [
    print(.035, .188, .93, .772),
  ], [
    title("OFF DUTY", .008, 165, "#ba2826"),
  ], [accent("barcode", .82, .905, .205)]),

  spread("ig-ribbon", "Love notes", "#f5dce0", [
    print(.078, .135, .44, .61, -7, "card"), print(.474, .175, .44, .61, 6, "card"),
  ], [
    title("You & me", .816, 123, "#8d1737"),
  ], [accent("bow", .5, .146, .265, -9)]),

  spread("ig-mail", "Air mail", "#f6efdb", [
    print(.045, .225, .625, .72, -2, "card"), print(.637, .257, .308, .287, 6, "card"),
    print(.614, .565, .335, .325, -7, "card"),
  ], [
    title("Wish you were here", .044, 98, "#184579"),
  ], [accent("postmark", .722, .558, .33, -14)]),

  spread("ig-diary", "Sunday diary", "#fff4d9", [
    print(.056, .096, .54, .645, -5, "card"), print(.557, .077, .378, .396, 5, "card"),
    print(.516, .465, .416, .436, -6, "polaroid"),
  ], [
    { ...title("Sunday", .788, 105, "#a02924"), x: .045, width: .45 },
    { ...title("SLOW MORNINGS", .91, 22, "#543526", true), x: .045, width: .45 },
  ], [accent("washi", .303, .096, .245, -10), accent("washi", .73, .478, .218, 12)]),

  spread("ig-booth", "Date night", "#511225", [
    print(.15, .19, .342, .353), print(.507, .19, .342, .353),
    print(.15, .557, .342, .353), print(.507, .557, .342, .353),
  ], [
    title("After hours", .027, 123, "#fbdabf"), title("PHOTO BOOTH   /   04", .934, 22, "#fbdabf", true),
  ], [accent("bow", .502, .548, .224, 6)]),

  spread("ig-receipt", "Trip ticket", "#f3f0dc", [
    print(.05, .206, .9, .396),
    ...[0, 1, 2].map(i => print(.05 + .3 * i, .608, .3, .232)),
  ], [
    title("BOARDING PASS", .022, 27, "#171f21", true), title("One way out", .059, 118, "#171f21"),
  ], [accent("barcode", .5, .914, .33), accent("postmark", .831, .852, .267, -18)]),

  spread("ig-picnic", "Little things", "#f4e7ba", [
    print(.053, .17, .37, .385, -6, "card"), print(.57, .155, .36, .385, 5, "card"),
    print(.08, .543, .39, .394, 4, "card"), print(.55, .52, .386, .404, -4, "card"),
    print(.317, .282, .385, .456, -3, "polaroid"),
  ], [
    title("Little things", .016, 112, "#9b2d17"),
  ], [accent("washi", .49, .293, .205, -5), accent("washi", .8, .908, .205, -19)]),

  spread("ig-index", "Photo index", "#172c2c", [
    ...[0, 1, 2, 3, 4, 5].map(i => print(.04 + i % 3 * .308, .06 + Math.floor(i / 3) * .367, .302, .355)),
  ], [
    title("From the archive", .806, 108, "#fbe6af"), title("CONTACT SHEET   /   01 – 06", .935, 21, "#fbe6af", true),
  ], [accent("washi", .357, .409, .18, -24)]),
];
