import Link from "next/link";
import { LayoutPreview } from "@/components/public/layout-preview";
import { COLLAGE_LAYOUTS } from "@/types/editor";
import { Landing, metadataFor } from "@/components/tools/landing";

export const metadata = metadataFor();
const layoutNotes: Record<string, string> = {
  "2-vertical": "Give two photos equal space. Useful for pairs, details, and before-and-after compositions.",
  "3-large-left": "Let one photo lead, with two smaller frames to add context.",
  "4-grid": "Keep a set of four balanced. A simple starting point for a collection of moments.",
};
const featuredLayouts = COLLAGE_LAYOUTS.filter((layout) => layout.id in layoutNotes);

export default function HomePage() {
  return (
    <Landing>
      <section id="layouts" className="site-layout-section site-section" aria-labelledby="layouts-title">
        <div className="site-container">
          <div className="site-section-head">
            <h2 id="layouts-title">
              Start with
              <br />
              something good.
            </h2>
            <div>
              <p>
                Pick a layout for the number of photos you want to use. These are three of the actual presets
                available in the collage studio.
              </p>
              <Link href="/photo-collage-maker" className="site-text-link">
                Browse in the studio <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
          <div className="site-layouts">
            {featuredLayouts.map((layout) => (
              <article key={layout.id}>
                <LayoutPreview layout={layout} />
                <h3>{layout.name}</h3>
                <p>
                  {layout.photoCount} photos. {layoutNotes[layout.id]}
                </p>
              </article>
            ))}
          </div>
          <p className="site-layout-caption">
            Diagrams show photo placement. Choose a preset in the studio, then add your own photos and
            styling.
          </p>
        </div>
      </section>
    </Landing>
  );
}
