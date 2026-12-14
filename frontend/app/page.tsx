import Link from "next/link";
import { Landing, metadataFor } from "@/components/tools/landing";
import { tools } from "@/components/tools/projects";
import { reelId } from "@/components/tools/reel-motion";
import styles from "./home.module.css";

export const metadata = metadataFor();

const picks = [
  { id: "year-in-seasons", name: "2026 in Four Seasons", type: "Carousel · 6 slides", art: styles.year },
  { id: reelId, name: "Zoom Out Reel", type: "Video · 2–10 photos", art: styles.reel },
  { id: "vision-2027", name: "2027 Vision Board", type: "Carousel · 5 slides", art: styles.board },
];

const formats = [
  ["Collage", "Put a favourite shot and its details together in one frame.", "PNG or JPG", tools.collage.path],
  ["Carousel", "Tell a story across 2–10 slides. Select the files in ascending order.", "ZIP of slides", tools.carousel.path],
  ["Profile grid", "Split a panorama across three columns. Start with tile 01, the bottom-right corner.", "ZIP of tiles", tools.grid.path],
  ["Zoom Out Reel", "Reveal a new scene with each zoom. Choose smooth motion or a stepped frame rate.", "Silent MP4", tools.carousel.path + "#template=" + reelId],
  ["Image to ASCII Art", "Turn one photo into moving characters, a still image or plain text.", "MP4, PNG or text", "/image-to-ascii-art"],
];

const questions = [
  ["Can I export for free?", "Yes. You can edit and download your work without an account. Redwell adds no watermark."],
  ["Where do my photos go?", "Your browser processes the photos on this device. Redwell doesn’t upload them. If you use a shared device, delete your local drafts when you finish."],
  ["Can I come back to a design?", "Wait for “Saved locally”, then open Local drafts in the same browser on this device. Clearing site data or closing a private session can erase drafts. Download a copy before you leave."],
  ["Which photos can I use?", "Choose JPG, PNG or WebP files up to 30 MB and 40 megapixels each. For an HEIC photo, export a JPEG copy from your photo library first."],
  ["How do I keep a profile grid lined up?", "Match the tile ratio to the crop on your profile. Check the preview for seams across faces or text, then post in numbered order. Pinned posts and later uploads can shift the tiles."],
  ["Why won’t my reel export?", "MP4 export needs a supported video encoder in your browser. Try a recent version of Chrome or Edge and choose 30 fps. The reel exports without sound, so you can add music when you post."],
];

export default function HomePage() {
  return (
    <Landing>
      <div className={styles.journal}>
        <section id="layouts" aria-labelledby="picks-title">
          <div className={styles.heading}>
            <h2 id="picks-title">Featured templates</h2>
            <Link href={tools.carousel.path} prefetch={false}>All templates <span aria-hidden="true">→</span></Link>
          </div>
          <div className={styles.picks}>
            {picks.map(({ id, name, type, art }) => (
              <Link key={id} href={tools.carousel.path + "#template=" + id} prefetch={false}>
                <div aria-hidden="true" className={art}>
                  {id === reelId ? <i /> : (
                    <>
                      <small>{id === "vision-2027" ? "MY 2027" : "MY YEAR IN PHOTOS"}</small>
                      {id === "vision-2027" ? "Vision board" : "2026"}
                      <div>{id === "vision-2027" && <i />}</div>
                    </>
                  )}
                </div>
                <span aria-hidden="true">↗</span>
                <h3>{name}</h3>
                <p>{type}</p>
              </Link>
            ))}
          </div>
        </section>
        <section id="features" className={styles.guide}>
          <h2>What are you making?</h2>
          <div>
            {formats.map(([name, tip, output, href]) => (
              <Link href={href} key={name} prefetch={false}>
                <strong>{name}</strong><p>{tip}</p><span>{output}</span>
              </Link>
            ))}
          </div>
        </section>
        <aside hidden className={styles.banner} data-ad-slot="after-guide" aria-label="Advertisement" />
        <section className={styles.faq}>
          <div>
            <h2>Common questions</h2>
            <Link href="/help">Visit Help <span aria-hidden="true">→</span></Link>
          </div>
          <div>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </Landing>
  );
}
