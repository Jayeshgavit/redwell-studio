"use client";

import { IconBrandInstagram, IconCheck, IconChevronDown } from "@tabler/icons-react";
import { resolveCreativeLayout } from "./carousel-composition";
import { cardStyle, collageCard } from "@/types/new-year";

import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import {
  CANVAS_FORMATS,
  COLLAGE_LAYOUTS,
  DEFAULT_COLLAGE_STYLE,
  type CanvasFormat,
  type CarouselSlide,
  type CarouselStoryLayoutCategory,
  type CarouselStoryLayoutDefinition,
  type CollageStyle,
  type LayoutDefinition,
  type Photo,
} from "@/types/editor";
import { CarouselSlideArtwork } from "./carousel-slide-artwork";
import { CanvasBackground } from "./canvas-background";
import { getPhotoCssFilter } from "./photo-filters";
import { constrainCarouselTextPlacement } from "./carousel-story-templates";

interface LayoutPickerProps {
  availableLayouts: LayoutDefinition[];
  carouselStoryLayouts?: CarouselStoryLayoutDefinition[];
  carouselStyle?: CollageStyle;
  previewPhotos: Photo[];
  photoCount: number;
  selectedLayoutId: string | null;
  selectedStoryLayoutId?: string | null;
  isCollage?: boolean;
  isCarousel?: boolean;
  onSelect: (layoutId: string) => void;
  onSelectStoryLayout?: (layoutId: CarouselStoryLayoutDefinition["id"]) => void;
  embedded?: boolean;
  previewFormat?: CanvasFormat;
}

const CAROUSEL_LAYOUT_CATEGORIES: CarouselStoryLayoutCategory[] = [
  "Featured",
  "Editorial",
  "Photo Dump",
  "Scrapbook",
  "Cinematic",
  "Minimal",
  "Seamless",
  "Travel",
];

const FEATURED_LAYOUT_IDS = new Set([
  "1-full", "1-gallery-card",
  "2-large-left", "2-large-right", "3-large-left", "3-large-right", "3-top-and-pair",
  "4-large-left", "4-large-right", "4-large-top", "5-feature-left", "5-feature-top",
  "6-grid", "6-feature-left", "6-feature-top", "7-editorial-mosaic", "8-hero-mosaic",
  "8-hero-supporting-grid",
]);

export function LayoutPicker({
  availableLayouts,
  carouselStoryLayouts = [],
  carouselStyle,
  previewPhotos,
  photoCount,
  selectedLayoutId,
  selectedStoryLayoutId,
  onSelect,
  isCollage = false,
  isCarousel = false,
  embedded = false,
  onSelectStoryLayout,
  previewFormat = CANVAS_FORMATS[0],
}: LayoutPickerProps) {
  const [filter, setFilter] = useState(isCollage ? "All" : "Featured");
  const [countFilter, setCountFilter] = useState("all");
  const [carouselCategory, setCarouselCategory] = useState<CarouselStoryLayoutCategory>("Featured");
  const [carouselView, setCarouselView] = useState<"story" | "photos">("story");
  const carouselTabs = isCarousel && <fieldset className="mb-4 flex gap-1 border-b border-brand-border pb-2" aria-label="Composition type">{(["story", "photos"] as const).map((view) => <button key={view} type="button" aria-pressed={carouselView === view} onClick={() => setCarouselView(view)} className={`h-9 whitespace-nowrap rounded px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${carouselView === view ? "bg-brand-ink text-brand-surface" : "text-brand-muted hover:bg-brand-neutral"}`}>{view === "story" ? "Story compositions" : "Photo layouts"}</button>)}</fieldset>;
  const isPhotoComposition = isCollage || isCarousel;
  const filters = ["All", ...(isCollage ? ["Scrapbook", "New Year"] : []), "Instagram", "Featured", "Hero", "Grid", "Editorial", "Creative"];
  const carouselLayouts = useMemo(
    () => carouselStoryLayouts.filter((layout) => layout.category === carouselCategory),
    [carouselCategory, carouselStoryLayouts]
  );
  const layouts = useMemo(() => {
    const compatibleLayouts = isCollage || isCarousel
      ? availableLayouts
      : availableLayouts.filter((layout) => layout.photoCount === photoCount || layout.id === selectedLayoutId);
    if (!isCollage && !isCarousel) return compatibleLayouts;

    const results = compatibleLayouts.filter((layout) =>
      (isCollage || !collageCard(layout.id)) &&
      (countFilter === "all" || layout.photoCount === Number(countFilter)) && matchesFilter(layout, filter)
    );
    if (isCollage) {
      const distance = (layout: LayoutDefinition) => photoCount > 0 ? Math.abs(layout.photoCount - photoCount) : 0;
      results.sort((a, b) => distance(a) - distance(b) ||
        Number(matchesFilter(b, "Scrapbook")) - Number(matchesFilter(a, "Scrapbook")) ||
        Number(matchesFilter(b, "Instagram")) - Number(matchesFilter(a, "Instagram")));
    }
    return results;
  }, [availableLayouts, countFilter, filter, isCollage, isCarousel, photoCount, selectedLayoutId]);

  if (isCarousel && carouselView === "story") {
    return (
      <section
        aria-label="Choose carousel composition"
        className={embedded ? "w-full min-w-0" : "absolute bottom-20 right-3 z-30 w-[calc(100%-1.5rem)] rounded-lg border border-brand-border bg-brand-surface p-3 shadow-md md:bottom-4 md:right-4 md:w-auto md:max-w-[min(560px,calc(100%-2rem))]"}
      >
        {carouselTabs}
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-brand-ink">Story compositions</h2>
            <p className="mt-0.5 text-[10px] text-brand-muted">Choose a visual direction for this slide</p>
          </div>
          <p className="shrink-0 text-[11px] text-brand-muted">
            {photoCount} {photoCount === 1 ? "photo" : "photos"}
          </p>
        </div>

        <nav aria-label="Carousel composition families" className="mb-2 flex gap-1 overflow-x-auto pb-1">
          {CAROUSEL_LAYOUT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={carouselCategory === category}
              onClick={() => setCarouselCategory(category)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
                carouselCategory === category
                  ? "bg-brand-accent text-white"
                  : "bg-brand-neutral text-brand-muted hover:bg-brand-border"
              }`}
            >
              {category}
            </button>
          ))}
        </nav>

        <div
          className="grid min-w-0 gap-2"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))" }}
        >
          {carouselLayouts.map((layout) => {
            const selected = layout.id === selectedStoryLayoutId;
            const previewSlide = createCarouselLayoutPreview(layout, previewPhotos, carouselStyle);
            if (!previewSlide) return null;

            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onSelectStoryLayout?.(layout.id)}
                aria-pressed={selected}
                aria-label={`Use ${layout.name} carousel layout`}
                className={`group min-w-0 rounded-lg border p-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
                  selected
                    ? "border-brand-accent bg-brand-accent-soft ring-1 ring-brand-accent"
                    : "border-brand-border bg-brand-surface hover:border-brand-muted/50"
                }`}
              >
                <span className="flex aspect-[4/5] items-center justify-center overflow-hidden bg-brand-neutral">
                  <CarouselSlideArtwork
                    slide={previewSlide}
                    maxWidth={100}
                    maxHeight={125}
                    className="rounded-none shadow-none"
                  />
                </span>
                <span className="mt-1 block truncate text-[10px] font-semibold text-brand-ink" title={layout.name}>
                  {layout.name}
                </span>
                <span className="block text-[9px] text-brand-muted">
                  {resolveCreativeLayout(layout.photoLayoutId)?.photoCount ?? 1} frames
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Choose collage layout"
      className={embedded
        ? "w-full min-w-0"
        : "absolute bottom-20 right-3 z-30 w-[calc(100%-1.5rem)] rounded-lg border border-brand-border bg-brand-surface p-3 shadow-md md:bottom-4 md:right-4 md:w-auto md:max-w-[min(560px,calc(100%-2rem))]"}
    >
      {carouselTabs}
      {isCollage && (
        <div className="layout-collections">
          {["Scrapbook", "New Year"].map(name => (
            <button key={name} type="button" aria-pressed={filter === name}
              onClick={() => {
                setFilter(filter === name ? "All" : name);
                setCountFilter("all");
              }}>
              {name === "New Year" ? "New Year ’27" : name}
            </button>
          ))}
        </div>
      )}
      {isPhotoComposition ? (
        <div className="layout-filters">
          <label className="studio-select">
            <select aria-label="Photo slots" value={countFilter} onChange={event => setCountFilter(event.target.value)}>
              <option value="all">All counts</option>
              {[...new Set(availableLayouts.map(layout => layout.photoCount))].sort((a,b)=>a-b).map(count => (
                <option key={count} value={count}>{count} {count === 1 ? "photo" : "photos"}</option>
              ))}
            </select>
            <IconChevronDown size={14} />
          </label>
          <label className="studio-select">
            <select aria-label="Layout style" value={filter} onChange={event => setFilter(event.target.value)}>
              {filters.map(option => <option key={option} value={option}>{option === "All" ? "All styles" : option}</option>)}
            </select>
            <IconChevronDown size={14} />
          </label>
        </div>
      ) : <h2 className="mb-3 text-sm font-semibold">Layouts · {photoCount} photos</h2>}
      <div
        className={embedded ? "layout-previews grid min-w-0" : "flex snap-x gap-2 overflow-x-auto pb-1"}
        style={embedded ? { gridTemplateColumns: `repeat(auto-fill, minmax(${isPhotoComposition ? 104 : 76}px, 1fr))` } : undefined}
      >
        {layouts.map((layout) => {
          const isSelected = layout.id === selectedLayoutId;
          const card = collageCard(layout.id);
          const style = carouselStyle && isCollage
            ? cardStyle(carouselStyle, collageCard(selectedLayoutId), card) : carouselStyle;
          const tightestCell = Math.min(...layout.cells.map((cell) => Math.min(cell.width * previewFormat.width, cell.height * previewFormat.height)));
          const renderedSpacing = Math.min(carouselStyle?.spacing ?? DEFAULT_COLLAGE_STYLE.spacing, Math.max(0, tightestCell - 2));
          const heroIndex = layout.cells.reduce((largest, cell, index, cells) => {
            const area = cell.width * cell.height;
            const largestArea = cells[largest].width * cells[largest].height;
            return area > largestArea ? index : largest;
          }, 0);

          return (
            <button
              key={layout.id}
              type="button"
              onClick={() => onSelect(layout.id)}
              aria-pressed={isSelected}
              aria-label={`Use ${layout.name} layout, ${layout.photoCount} photo ${layout.photoCount === 1 ? "slot" : "slots"}`}
              className={embedded ? "layout-option" : "layout-option w-36 shrink-0 snap-start"}
            >
              <span className={isPhotoComposition ? "layout-sample" : "block"}>
              <span className={`relative block min-w-0 overflow-hidden border border-brand-border ${isPhotoComposition ? "shadow-sm" : "aspect-[4/3] rounded bg-brand-surface"}`} style={isPhotoComposition ? { width: `min(100%, ${132 * previewFormat.ratio}px)`, aspectRatio: previewFormat.ratio, containerType: "inline-size", backgroundColor: style?.backgroundColor ?? "var(--rw-surface)" } : undefined}>
                {isPhotoComposition && style && <CanvasBackground style={style} width={previewFormat.width} height={previewFormat.height} />}
                {card?.accents?.map(item => (
                  <img key={item.id} src={item.src} alt="" loading="lazy" draggable={false}
                    className="absolute z-20 object-contain" style={{
                      left: `${item.x * 100}%`, top: `${item.y * 100}%`,
                      width: `${item.width * 100}%`, height: `${item.height * 100}%`,
                      transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                    }} />
                ))}
                {card?.captions.map(item => (
                  <span key={item.id} className="absolute text-center" style={{
                    top: `${item.y * 100}%`, left: `${item.x * 100}%`, width: `${item.width * 100}%`,
                    fontFamily: item.fontFamily === "serif" ? "Georgia, serif" : "system-ui",
                    fontWeight: item.fontWeight, fontSize: `${100 * item.fontSize / previewFormat.width}cqw`,
                    lineHeight: item.lineHeight, color: item.color,
                    letterSpacing: `${100 * item.letterSpacing / previewFormat.width}cqw`,
                  }}>{item.text}</span>
                ))}
                {layout.cells
                  .map((cell, index) => ({ cell, index }))
                  .sort((first, second) =>
                    (first.cell.zIndex ?? first.index) - (second.cell.zIndex ?? second.index)
                  )
                  .map(({ cell, index }) => {
                  const spacing = cell.isBackground ? 0 : renderedSpacing;
                  const gapX = spacing / previewFormat.width * 100;
                  const gapY = spacing / previewFormat.height * 100;
                  const cellStyle: CSSProperties = {
                    left: `calc(${cell.x * 100}% + ${isPhotoComposition ? `${gapX / 2}%` : "2px"})`,
                    top: `calc(${cell.y * 100}% + ${isPhotoComposition ? `${gapY / 2}%` : "2px"})`,
                    width: `calc(${cell.width * 100}% - ${isPhotoComposition ? `${gapX}%` : "4px"})`,
                    height: `calc(${cell.height * 100}% - ${isPhotoComposition ? `${gapY}%` : "4px"})`,
                  };
                  const photo = previewPhotos[index];

                  return (
                    <span
                      key={`${layout.id}-thumbnail-${index}`}
                      className={`absolute overflow-hidden border ${cell.frameStyle ? "border-white shadow-sm" : "rounded-[2px] border-white/80"}`}
                      style={{
                        ...cellStyle,
                        zIndex: cell.zIndex ?? index,
                        transform: cell.rotation ? `rotate(${cell.rotation}deg)` : undefined,
                        background: cell.frameStyle ? cell.frameColor ?? "var(--rw-surface)" : !photo && index === heroIndex
                          ? "var(--rw-ink)"
                          : !photo && index % 2 === 0
                            ? "var(--rw-muted)"
                            : !photo ? "var(--rw-border)" : undefined,
                      }}
                    >
                      {photo && (
                        <img
                          src={photo.src}
                          alt=""
                          draggable={false}
                          loading="lazy"
                          className="absolute h-full w-full object-cover"
                          style={{
                            left: cell.frameStyle === "polaroid" ? "7%" : cell.frameStyle ? "5%" : 0,
                            top: cell.frameStyle === "polaroid" ? "6%" : cell.frameStyle ? "5%" : 0,
                            width: cell.frameStyle === "polaroid" ? "86%" : cell.frameStyle ? "90%" : "100%",
                            height: cell.frameStyle === "polaroid" ? "72%" : cell.frameStyle ? "90%" : "100%",
                            objectFit: photo.displayMode === "fit" ? "contain" : photo.displayMode === "stretch" ? "fill" : "cover",
                            objectPosition: `${photo.positionX * 100}% ${photo.positionY * 100}%`,
                            filter: getPhotoCssFilter(photo.filters, isPhotoComposition ? 128 / previewFormat.height : 68 / 1080),
                            transform: `rotate(${photo.rotation}deg) scale(${photo.zoom}) scale(${photo.flipX ? -1 : 1}, ${photo.flipY ? -1 : 1})`,
                          }}
                        />
                      )}
                      {!photo && (
                        <span
                          className={`absolute flex items-center justify-center text-[10px] font-medium ${cell.frameStyle ? "bg-brand-muted text-brand-surface" : index === heroIndex || index % 2 === 0 ? "text-brand-surface" : "text-brand-ink"}`}
                          style={cell.frameStyle === "polaroid"
                            ? { left: "7%", top: "6%", width: "86%", height: "72%" }
                            : cell.frameStyle ? { left: "5%", top: "5%", width: "90%", height: "90%" } : { inset: 0 }}
                        >{index + 1}</span>
                      )}
                    </span>
                  );
                })}
              </span>
              </span>
              <span className="layout-caption">
                <span title={layout.name}>{shortLayoutName(layout.name)}</span>
                <span className="inline-flex items-center gap-1">
                  {matchesFilter(layout, "Instagram") && <IconBrandInstagram size={13} aria-label="Instagram" />}
                  {layout.photoCount}
                </span>
              </span>
              {isSelected && <span className="layout-check"><IconCheck size={13} stroke={3} /></span>}
            </button>
          );
        })}
      </div>
      {layouts.length === 0 && <div className="rounded-md border border-brand-border bg-brand-surface p-4 text-xs leading-relaxed text-brand-muted"><p>No layouts match these filters.</p><button type="button" onClick={() => { setFilter("All"); setCountFilter("all"); }} className="mt-2 rounded px-1 py-1 font-semibold text-brand-ink underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">Show all layouts</button></div>}
    </section>
  );
}

function createCarouselLayoutPreview(
  layout: CarouselStoryLayoutDefinition,
  previewPhotos: Photo[],
  carouselStyle?: CollageStyle
): CarouselSlide | null {
  const photoLayout = resolveCreativeLayout(layout.photoLayoutId);
  if (!photoLayout || !CANVAS_FORMATS.some((format) => format.id === layout.formatId)) return null;

  const sampleText: Record<CarouselStoryLayoutDefinition["textPlacements"][number]["role"], string> = {
    eyebrow: "FIELD NOTES",
    title: layout.name,
    subtitle: "A story in frames",
    body: "Room to look a little closer.",
    metadata: "01 / 08",
    location: "Somewhere worth remembering",
    quote: "Stay a little longer.",
    cta: "Save this story",
  };
  if (layout.id === "number-note") {
    sampleText.title = "01";
    sampleText.subtitle = "One useful measure";
    sampleText.metadata = "SOURCE / DATE";
  }
  if (layout.id === "checklist") {
    sampleText.body = "01  First idea\n02  Next step\n03  Takeaway";
  }
  const storyText = layout.textPlacements.filter((placement) =>
    placement.role !== "quote" || !layout.textPlacements.some((item) => item.role === "title")
  ).map((placement, index) => ({
    ...constrainCarouselTextPlacement(placement),
    id: `preview-${layout.id}-${index}`,
    text: sampleText[placement.role],
    textBox: true,
  }));

  return {
    id: `preview-${layout.id}`,
    order: 0,
    photos: previewPhotos,
    slotAssignments: Object.fromEntries(
      previewPhotos.slice(0, photoLayout.cells.length).map((photo, index) => [index, photo.id])
    ),
    canvasFormatId: layout.formatId,
    selectedLayoutId: layout.photoLayoutId,
    elements: [],
    collageStyle: { ...DEFAULT_COLLAGE_STYLE, ...carouselStyle, backgroundColor: layout.backgroundColor },
    storyLayoutId: layout.id,
    storySlideType: "gallery",
    storyText,
  };
}

function matchesFilter(layout: LayoutDefinition, filter: string) {
  if (filter === "Scrapbook") return Boolean(collageCard(layout.id)?.accents);
  if (filter === "All") return true;
  if (filter === "Instagram" || filter === "New Year") return layout.categories?.includes(filter) ?? false;
  if (layout.categories) return layout.categories.some((category) => category === filter);
  const id = layout.id.toLowerCase();
  const name = layout.name.toLowerCase();
  if (filter === "Featured") {
    return FEATURED_LAYOUT_IDS.has(layout.id);
  }
  if (filter === "Hero") return /hero|feature|large|cinema/i.test(`${id} ${name}`);
  if (filter === "Grid") return /grid|balanced|corner|split/i.test(`${id} ${name}`);
  if (filter === "Editorial") return /editorial|mosaic|magazine|columns|ledger|cinema|story|cross/i.test(`${id} ${name}`);
  if (filter === "Creative") return /scrapbook|film|polaroid|overlap|layered|full-bleed|strip|cards/i.test(`${id} ${name}`);
  return true;
}

function shortLayoutName(name: string) {
  return name
    .replace(/^(One|Two|Three|Four|Five|Six|Seven|Eight)\s*[·-]\s*/i, "")
    .replace(/Feature left \+ three/i, "Hero + Stack")
    .replace(/Three \+ feature right/i, "Stack + Hero")
    .replace(/Feature top \+ three/i, "Top Hero + Strip");
}
