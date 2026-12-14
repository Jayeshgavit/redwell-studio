import { SiteFrame } from "@/components/public/site";
import { getSiteOrigin, publicMetadata } from "@/lib/public-site";
import { keys, tools, type Tool } from "./projects";
import { Launcher } from "./launcher";
import "./tools.css";
import "./grid.css";

const home = {
  name: "Collage, Carousel & Grid Maker",
  summary:
    "Make a photo collage, create Instagram carousel slides or split a photo into a profile grid in your browser.",
  path: "/",
};
export function metadataFor(tool?: Tool) {
  const entry = tool ? tools[tool] : home;
  return publicMetadata("Free " + entry.name, entry.summary + " No sign-up or watermark.", entry.path);
}
export function Landing({ tool, children }: { tool?: Tool; children?: React.ReactNode }) {
  const entry = tool ? tools[tool] : home;
  const origin = getSiteOrigin();
  const schema = {
    "@context": "https://schema.org",
    name: tool ? entry.name : "Redwell Studio",
    description: entry.summary,
    url: origin ? origin + entry.path : undefined,
    ...(tool
      ? {
          "@type": "WebApplication",
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
        }
      : { "@type": "WebSite" }),
  };
  return (
    <SiteFrame currentPath={entry.path} className="site-home">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD uses static, escaped public metadata.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
      <main id="main-content" tabIndex={-1}>
        <div className="rw-start">
          <div className={tool === "carousel" ? "rw-intro rw-gallery-intro" : "rw-intro"}>
            <h1>
              {tool ? (
                entry.name
              ) : (
                <>
                  Make more of your <em>photos.</em>
                </>
              )}
            </h1>
            <p>{tool ? entry.summary : "Three free photo tools. No sign-up, no watermarks."}</p>
          </div>
          <Launcher tool={tool} />
          <section id="features" className="rw-notes">
            <span>Studio notes</span>
            {(tool ? [tool] : keys).map((key) => (
              <article key={key}>
                <h2>
                  <a href={tools[key].path}>{tools[key].name}</a>
                </h2>
                <p>{tools[key].guide}</p>
              </article>
            ))}
          </section>
          <aside hidden data-ad-slot="after-guide" aria-label="Advertisement" />
        </div>
        {children}
      </main>
    </SiteFrame>
  );
}
