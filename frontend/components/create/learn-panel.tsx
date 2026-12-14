import { IconHandStop, IconKeyboard, IconLayoutDashboard, IconMaximize, IconPhoto, IconStack, IconTypography } from "@tabler/icons-react";

export function LearnPanel({ isCollage }: { isCollage: boolean }) {
  const lessons = [
    {
      icon: IconMaximize, title: "Fit & zoom",
      copy: "Fit centres the entire canvas in your window. Use + and − to inspect details or choose a percentage. These controls only change your view. Export size stays the same.",
    },
    {
      icon: IconHandStop, title: "Move around with Hand",
      copy: "Turn on the hand beside the zoom controls, then drag to pan. Turn it off to select a photo again. On a keyboard, hold Space while dragging for a temporary pan.",
    },
    {
      icon: IconLayoutDashboard, title: "Choose a layout",
      copy: isCollage
        ? "Use equal frames for a pair or a grid. Pick one large frame for a lead photo and smaller frames for details. If a photo disappears, choose a layout with more slots. Check the filled count before exporting."
        : "Select a slide first. Open Layouts to change how its photos and text share the frame. Preview the adjacent slides to check the rhythm of your story.",
    },
    {
      icon: IconPhoto, title: "Fit a photo or fill its frame",
      copy: "Select a photo. Fill crops the edges to cover its frame. Fit shows the entire photo and may leave space around it. Use photo zoom to change the crop in your export.",
    },
    {
      icon: IconStack, title: "Select overlapping items",
      copy: "Open Layers to select an item behind another one. Check its lock and visibility before editing. Add shapes in Elements and adjust the background and gaps in Style.",
    },
    {
      icon: IconTypography, title: "Make text easier to read",
      copy: "Use Design to edit text. Put dark lettering on a light, quiet area or reverse the colours. Preview at phone size and check that every word fits. Add a description for screen readers when you publish.",
    },
    {
      icon: IconKeyboard, title: "Keyboard navigation",
      copy: "Tab to a tool, then use arrow keys to move along the rail. Home and End jump to the first and last tools. Press Enter to open a tool, then Tab to reach its controls.",
    },
  ];
  return (
    <div className="divide-y divide-brand-border text-sm text-brand-ink">
      {lessons.map(({ icon: Icon, title, copy }, index) => (
        <details key={title} name="editor-lesson" open={index === 0}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 py-3 font-semibold hover:text-redwell-700 focus-visible:outline-2 focus-visible:outline-redwell-700">
            <Icon size={19} stroke={1.7} className="shrink-0" aria-hidden="true" />
            {title}
            <span aria-hidden="true" className="ml-auto text-lg font-normal">+</span>
          </summary>
          <p className="pb-4 leading-relaxed text-brand-muted">{copy}</p>
        </details>
      ))}
    </div>
  );
}
