"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconArrowUpRight, IconFolder, IconPlayerPlayFilled, IconUpload } from "@tabler/icons-react";
import { makeReel, reelId } from "./reel-motion";
import { ReelDemo } from "./reel-player";
import "./reel.css";
import {
  DEFAULT_COLLAGE_STYLE,
  type Photo,
  type CarouselStoryTemplateDefinition as Template,
} from "@/types/editor";
import { CAROUSEL_STORY_TEMPLATES, getCarouselStoryLayout } from "../create/carousel-story-templates";
import { resolveCreativeLayout } from "../create/carousel-composition";
import { TemplatePreview } from "../create/carousel-template-picker";
import "./template-gallery.css";

const groups = [
  "All",
  "Memories",
  "New Year",
  "Travel / Journey",
  "Photography",
  "Creator",
  "Story / Narrative",
  "List / Tips",
  "Minimal",
];
const featured = [
  ...CAROUSEL_STORY_TEMPLATES.filter(t => t.category === "Memories").map(t => t.id),
  ...CAROUSEL_STORY_TEMPLATES.filter(t => t.category === "New Year").map(t => t.id),
  "month-in-photos",
  "print-drop",
  "weekend-budget",
  "behind-the-shot",
  "framing-fixes",
  "event-recap",
  "field-weekend",
  "collected-days",
  "cinematic",
  "travel-diary",
  "working-notes",
  "one-clear-idea",
];
function capacity(template: Template) {
  return template.slides.reduce((sum, slide) => {
    const layout = getCarouselStoryLayout(slide.layoutId);
    return sum + (resolveCreativeLayout(layout?.photoLayoutId)?.cells.length ?? 0);
  }, 0);
}
function templateSize(template: Template) {
  const slides = template.slides.length + " slides";
  return template.category === "Memories" ? capacity(template) + " photos · " + slides : slides;
}
const rank = (t: Template) => (featured.includes(t.id) ? featured.indexOf(t.id) : 100);
const templates: Template[] = CAROUSEL_STORY_TEMPLATES.filter((t) => capacity(t) > 0).sort(
  (a, b) => rank(a) - rank(b),
);
interface Props {
  samples: string[];
  photos: string[];
  busy: boolean;
  error: string;
  onDrafts: () => void;
  onChoose: (id: string, files: File[]) => void;
}
export default function TemplateGallery({ samples, photos, busy, error, onDrafts, onChoose }: Props) {
  const [group, filter] = useState("All");
  const [selection, select] = useState<Template>();
  const [motion, setMotion] = useState(false);
  const demo = useMemo(() => makeReel(samples.slice(0, 5).map(id => "/assets/studio/" + id + ".webp")), [samples]);
  const [showError, setShowError] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const filtered = templates.filter((t) => group === "All" || t.category === group);
  const choose = useCallback((t?: Template, video = false) => {
    setMotion(video);
    select(t);
    setShowError(false);
    modal.current?.showModal();
  }, []);
  useEffect(() => {
    const id = new URLSearchParams(window.location.hash.slice(1)).get("template");
    if (!id) return;
    const picked = templates.find((template) => template.id === id);
    if (picked || id === reelId) choose(picked, id === reelId);
  }, [choose]);
  function step(direction: number) {
    const strip = modal.current?.querySelector<HTMLElement>(".rw-sequence");
    if (!strip || strip.children.length < 2) return;
    const distance =
      strip.children[1].getBoundingClientRect().left - strip.children[0].getBoundingClientRect().left;
    strip.scrollBy({ left: direction * distance });
  }
  function start(files: File[]) {
    if (!files.length && !photos.length) return;
    setShowError(true);
    onChoose(motion ? reelId : selection?.id ?? "plain", files);
  }
  function preview(template: Template, complete = false) {
    const offset = templates.indexOf(template);
    const images = Array.from(
      { length: capacity(template) },
      (_, i): Photo => ({
        id: "sample-" + i,
        src: photos[i] ?? "/assets/studio/" + samples[(offset + i) % samples.length] + ".webp",
        displayMode: "fill",
        positionX: 0.5,
        positionY: 0.5,
        zoom: 1,
        rotation: 0,
        flipX: false,
        flipY: false,
      }),
    );
    return (
      <TemplatePreview
        key={template.id}
        gallery
        complete={complete}
        template={template}
        previewPhotos={images}
        previewStyle={DEFAULT_COLLAGE_STYLE}
      />
    );
  }
  return (
    <section id="catalog" className="rw-gallery" aria-label="Carousel templates">
      <div className="rw-gallery-bar">
        <h2>
          Templates <small>{filtered.length}</small>
        </h2>
        <div>
          <button type="button" onClick={onDrafts}>
            <IconFolder size={18} />
            Drafts
          </button>
          <button type="button" onClick={() => choose()}>
            Start blank
          </button>
        </div>
      </div>
      {photos.length > 0 && (
        <p role="status">
          {photos.length} {photos.length === 1 ? "photo" : "photos"} ready. Choose a template to use your
          selection.
        </p>
      )}
      <button type="button" className="reel-feature" onClick={() => choose(undefined, true)}>
        <span aria-hidden="true" className="reel-cover" style={{backgroundImage: `url(${demo.clips[0].src})`}}>
          <span style={{backgroundImage: `url(${demo.clips[1].src})`}}>
            <span style={{backgroundImage: `url(${demo.clips[2].src})`}} />
          </span>
        </span>
        <span><strong>Zoom Out Reel</strong><small>Motion template · 2–10 photos · MP4</small></span>
        <IconPlayerPlayFilled size={20} aria-hidden="true" />
      </button>
      <a className="rw-guide-link" href="/image-to-ascii-art">Make an ASCII reel from one photo <span aria-hidden="true">↗</span></a>
      <div className="rw-categories">
        <a className="rw-guide-link" href="#features">Guide &amp; FAQs ↓</a>
        {groups.map((label) => (
          <button
            key={label}
            type="button"
            aria-pressed={group === label}
            onClick={() => filter(label)}
          >
            {label === "New Year" ? "New Year ’27" : label.split(" / ")[0]}
          </button>
        ))}
      </div>
      <div className="rw-catalog">
        {filtered.map((t) => (
          <button
            type="button"
            className="rw-template"
            key={t.id}
            onClick={() => choose(t)}
            aria-label={"Preview " + t.name + ", " + templateSize(t)}
          >
            {preview(t)}
            <span className="rw-caption">
              <strong>{t.name}</strong>
              <span>{templateSize(t)}</span>
              <IconArrowUpRight size={21} />
            </span>
          </button>
        ))}
      </div>
      <a href="#catalog" className="rw-guide-link">↑ Back to templates</a>
      <dialog
        ref={modal}
        className="rw-template-dialog"
        onClose={() => setMotion(false)}
        aria-labelledby="rw-selected"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="rw-gallery-bar">
          <h2 id="rw-selected">{motion ? "Zoom Out Reel" : selection?.name ?? "Start blank"}</h2>
          <button disabled={busy} type="button" onClick={() => modal.current?.close()}>
            Back to templates
          </button>
        </div>
        {motion ? (
          <>
            <p>Each photo shrinks into the next. Choose 2–10 photos, set the corners and pace, then export a silent MP4.</p>
            <ReelDemo reel={demo} />
          </>
        ) : selection ? (
          <>
            <div className="rw-gallery-bar rw-sequence-bar">
              <p>
                {selection.slides.length} slides · {capacity(selection)} photo frames · 4:5
              </p>
              <div>
                <button type="button" aria-label="Previous template slide" onClick={() => step(-1)}>
                  ←
                </button>
                <button type="button" aria-label="Next template slide" onClick={() => step(1)}>
                  →
                </button>
              </div>
            </div>
            {preview(selection, true)}
            <p>
              Photos fill frames in order. Add missing photos and edit text in the studio. Sample images stay
              in this preview.
            </p>
          </>
        ) : (
          <p>Start with one photo per slide. Select up to 10 photos.</p>
        )}
        <input
          hidden
          ref={picker}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            if (files.length) start(files);
          }}
        />
        <div className="rw-add">
          {photos.length >= (motion ? 2 : 1) && (
            <button
              type="button"
              className="site-button site-button-red"
              disabled={busy}
              onClick={() => start([])}
            >
              Use {photos.length} {photos.length === 1 ? "photo" : "photos"}
            </button>
          )}
          {photos.length < 10 && (
            <button
              type="button"
              className={"site-button " + (photos.length ? "site-button-outline" : "site-button-red")}
              disabled={busy}
              onClick={() => picker.current?.click()}
            >
              <IconUpload size={18} />
              {busy ? "Opening…" : photos.length ? "Add more photos" : "Add photos"}
            </button>
          )}
        </div>
        {showError && error && (
          <p className="rw-error" role="alert">
            {error}
          </p>
        )}
        <small>JPG, PNG, WebP · 30 MB each · Photos stay on your device</small>
      </dialog>
    </section>
  );
}
