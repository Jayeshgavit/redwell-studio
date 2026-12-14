import type { Tool } from "./projects";

const guides = {
  collage: {
    title: "How to make a photo collage",
    steps: [
      ["Pick a lead photo", "Start with the shot you want people to notice first. Add a few details that tell the rest of the story. For a weekend away, try a wide view, a portrait and a close-up."],
      ["Choose a layout", "Open Layouts and filter by the number of photos. Equal frames work well for a comparison. For a travel diary, try Scrapbook and choose Air mail to give one photo more space."],
      ["Check the crop", "Select each photo to adjust its position. Use Style to set the gaps and Design to edit the words. Open Preview to check faces, edges and spelling before you export."],
    ],
    questions: [
      ["How many photos can I add?", "Start with up to 12 photos. Choose JPG, PNG or WebP files up to 30 MB and 40 megapixels each. If your phone saves HEIC photos, export a JPEG copy first."],
      ["Why is one of my pictures missing?", "A layout with fewer frames leaves extra photos in your project. Open Layouts and choose a design with enough slots. Check the filled count before downloading, since only placed photos appear in the collage."],
      ["How do I show the whole photo without cropping?", "Select the photo and choose Fit. You may see space along two edges if the frame and photo have different shapes. Fill covers the frame by cropping the edges. The Fit button beside the canvas zoom controls only changes your view."],
      ["Which size should I use for a post or story?", "Try Square for a balanced grid, Portrait for a 4:5 post or Story for a full-height 9:16 design. Set the shape before adjusting individual crops. Switching formats changes the shape of each frame."],
      ["Should I download a PNG or a JPG?", "PNG keeps fine lettering and illustrations sharp. JPG usually makes a smaller file for a collage made mostly of photos. On a square canvas, 2× gives you 2,160 × 2,160 pixels. A larger export cannot recover missing detail in a blurry original."],
      ["Can I save my collage and finish it later?", "Wait for “Saved locally”, then open Drafts in the same browser on this device. Your photos stay on the device. Clearing site data can remove drafts, so keep your originals and download a finished copy."],
    ],
  },
  grid: {
    title: "How to split a photo for your profile",
    steps: [
      ["Choose the shape", "Try one row for a wide landscape, two for a group shot or three for a square composition with square tiles. Four rows give tall subjects more room. Each row adds three separate posts."],
      ["Check the seams", "Drag the image or use Horizontal and Vertical to move faces and lettering clear of the dividing lines. Check the profile preview at the ratio you see on your phone."],
      ["Post from the bottom right", "Unzip the download. Publish 01 as its own post, then 02, then 03. Continue in numerical order. The last file belongs in the top-left corner."],
    ],
    questions: [
      ["What size photo should I start with?", "Each tile is 1,080 pixels wide. For a 3 × 3 grid of square tiles, try a 3,240 × 3,240 pixel original. For three rows of 4:5 tiles, aim for 3,240 × 4,050 pixels after cropping. Zooming further in uses less of the original detail."],
      ["Why are there two ratio settings?", "Export ratio sets each JPG’s dimensions. Square gives 1,080 × 1,080 pixels, 4:5 gives 1,080 × 1,350 and 3:4 gives 1,080 × 1,440. Profile preview ratio lets you check a different thumbnail crop without changing the files."],
      ["Why is a position slider disabled?", "The photo already fits that axis exactly. Moving it would leave an empty edge. Zoom in a little to create room to move, or use Reset to centre the original crop."],
      ["Why does my grid look different after posting?", "Pinned posts, a different thumbnail crop or another post between tiles can break the alignment. Check your profile before publishing. A new post can shift every tile by one place until you complete another row."],
      ["Can I publish all the tiles as one carousel?", "A carousel occupies one profile position. Publish each tile separately for a connected grid. If you want one swipeable post, use the Carousel Maker instead."],
    ],
  },
  carousel: {
    title: "How to make a swipeable carousel",
    steps: [
      ["Plan the sequence", "For a weekend trip, open with a wide view, follow with a portrait and a close-up, then finish with a favourite moment. Pick a template to preview every slide, or choose Start blank."],
      ["Fill the frames", "Choose photos in the order you want them to appear. A slide can hold several photos. Check each frame, replace the sample copy and use the timeline to rearrange slides."],
      ["Check the swipe", "Use Preview to read the slides in order. Keep titles clear of the edges and check that each slide makes sense on its own. Export all slides, unzip the folder and select the numbered images in ascending order for one post."],
    ],
    questions: [
      ["How many photos do I need?", "A carousel has 2–10 slides here. One image per slide works well for a simple sequence. A template with paired frames may need more photos than slides, while a text-only slide needs none. You can fill empty frames in the editor."],
      ["Will the sample photos appear in my download?", "Gallery photos demonstrate the layout. Add your own images and check for empty frames in Preview. Template headings and captions are editable, so replace any example text before exporting."],
      ["Which slide shape should I choose?", "Portrait gives vertical photos and captions more space. Square works well for a mix of close-ups and short text. Use one format throughout the sequence and review each crop after changing it."],
      ["Can I turn photos into a zoom video?", "Choose Zoom Out Reel above the gallery. Add 2–10 photos and position each reveal. Pick smooth motion or a lower motion frame rate for a stepped effect. The reel downloads as a silent MP4 in supported browsers."],
      ["Why did I get a ZIP instead of a video?", "A swipeable carousel uses separate still images. Extract the ZIP before selecting them for your post. If you only exported the current slide, reopen Export and choose all slides."],
    ],
  },
};

export function ToolGuide({ tool }: { tool: Tool }) {
  const guide = guides[tool];
  return (
    <section id="features" className="rw-notes rw-guide" aria-labelledby="guide-title">
      <span>Studio guide</span>
      <h2 id="guide-title">{guide.title}</h2>
      <ol>
        {guide.steps.map(([title, copy], index) => (
          <li key={title}>
            <h3><span aria-hidden="true">0{index + 1}</span>{title}</h3>
            <p>{copy}</p>
          </li>
        ))}
      </ol>
      {tool === "collage" && (
        <figure>
          <div className="rw-collage-example" aria-hidden="true">
            <img loading="lazy" alt="" src="/assets/studio/1568282167464-cb0d811b05c2.webp" />
            <img loading="lazy" alt="" src="/assets/studio/1490750967868-88aa4486c946.webp" />
            <img loading="lazy" alt="" src="/assets/studio/1518837695005-2083093ee35b.webp" />
          </div>
          <figcaption>
            <strong>Three photos, one afternoon</strong>
            <p>Place the coastline in the large frame on the left. Stack two details on the right, like the flowers along the path and the water below. A narrow gap keeps the three photos together without cutting across the view.</p>
          </figcaption>
        </figure>
      )}
      {tool === "grid" && (
        <figure>
          <div aria-hidden="true">
            {[9,8,7,6,5,4,3,2,1].map(n => <span key={n}>0{n}</span>)}
          </div>
          <figcaption>
            <strong>Posting order for a 3 × 3 grid</strong>
            <p>Read the finished profile from left to right. The top row shows 09, 08, 07. The middle shows 06, 05, 04. The bottom shows 03, 02, 01.</p>
          </figcaption>
        </figure>
      )}
      <aside hidden data-ad-slot="after-guide" aria-label="Advertisement" />
      <div className="rw-guide-faq">
        <h2>Common questions</h2>
        <div>
          {guide.questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
