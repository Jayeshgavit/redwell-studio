import Link from "next/link";
import { SiteFrame } from "@/components/public/site";
import AsciiEditor from "@/components/tools/ascii-editor";
import { publicMetadata } from "@/lib/public-site";
import styles from "@/components/tools/ascii-editor.module.css";

const path = "/image-to-ascii-art";
const title = "Free Image to ASCII Art Converter";
const intro = "Turn a photo into text art, a still image, or a six-second vertical reel. Use symbols or try your own letters.";

export const metadata = publicMetadata(title, intro, path);

export default function AsciiPage() {
  return (
    <SiteFrame currentPath={path}>
      <main id="main-content" tabIndex={-1} className={`site-container site-information ${styles.page}`}>
        <header className="site-information-heading">
          <h1>{title}</h1>
          <p className="site-lead">{intro}</p>
        </header>
        <AsciiEditor />
        <div className={`site-prose ${styles.guide}`}>
          <section>
            <h2>How to make an ASCII reel</h2>
            <ol>
              <li>Try the sample, or add a JPG, PNG, or WebP. Portraits and photos with clear light and shadow work well.</li>
              <li>Pick an ink color and a motion style. Add a name or short word to replace the default symbols.</li>
              <li>Download the silent 9:16 MP4 for a reel. Use PNG for a still or save the character grid as a text file.</li>
            </ol>
          </section>
          <section>
            <h2>Common questions</h2>
            <details>
              <summary>Is it free?</summary>
              <p>Yes. There is no account requirement or watermark.</p>
            </details>
            <details>
              <summary>Where does my photo go?</summary>
              <p>The converter reads your photo in this browser. It stays on your device and the converter does not save a draft.</p>
            </details>
            <details>
              <summary>Why can’t I download an MP4?</summary>
              <p>MP4 needs a supported browser video encoder. Try a current version of Chrome or Edge. You can still save PNG and ASCII text.</p>
            </details>
          </section>
          <p>Want to move between several photos? Try the <Link href="/instagram-carousel-maker#template=nested-zoom">Zoom Out Reel Maker</Link>.</p>
        </div>
      </main>
    </SiteFrame>
  );
}
