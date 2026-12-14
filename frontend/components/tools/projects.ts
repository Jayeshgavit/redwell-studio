export const tools = {
  collage: {
    path: "/photo-collage-maker",
    name: "Photo Collage Maker",
    summary: "Combine photos in a single frame.",
    guide:
      "Choose a layout with a slot for each photo. Use a larger frame for a favourite shot, then adjust the crops, spacing and text. Preview the composition and export PNG or JPG at up to 3× resolution.",
  },
  carousel: {
    path: "/instagram-carousel-maker",
    name: "Instagram Carousel Maker",
    summary: "Choose a template, add photos and edit each slide.",
    guide:
      "Browse templates by category or start with one photo per slide. Photos fill the frames in selection order. Add more photos in the editor to complete empty frames. Pick a consistent format, edit the text and rearrange the sequence. Swipe through Preview, then export all slides in a ZIP. Unzip the files and select them in ascending order.",
  },
  grid: {
    path: "/instagram-grid-maker",
    name: "Instagram Grid Maker",
    summary: "Split one photo into profile tiles.",
    guide:
      "Choose one to four rows of three. Match the tile shape to your profile and keep faces away from seams. Post file 01 first, starting at the bottom right. Pinned posts, later uploads and Instagram cropping can change the result.",
  },
};
export type Tool = keyof typeof tools;
export const keys = Object.keys(tools) as Tool[];
export interface Project {
  id: string;
  tool: Tool | "selection";
  files: Blob[];
  data?: string;
  templateId?: string;
  updated: number;
}
export interface Session {
  project: Project;
  sources: Map<string, Blob>;
  report: (project: Project) => void;
}
export function project(tool: Project["tool"], files: Blob[]): Project {
  return { tool, files, id: crypto.randomUUID(), updated: Date.now() };
}
export function pack(base: Project, state: unknown, sources: Map<string, Blob>): Project {
  const files: Blob[] = [],
    indexes = new Map<string, number>();
  const data = JSON.stringify(state, (key, value) => {
    if (key !== "src" || typeof value !== "string" || !value.startsWith("blob:")) return value;
    const blob = sources.get(value);
    if (!blob) throw Error("Missing image data");
    if (!indexes.has(value)) indexes.set(value, files.push(blob) - 1);
    return { local: indexes.get(value) };
  });
  return { ...base, files, data, updated: Date.now() };
}
export function unpack(data: string, urls: string[]) {
  return JSON.parse(data, (key, value) => {
    if (key !== "src" || typeof value !== "object" || !value) return value;
    if (!urls[value.local]) throw Error("Incomplete draft");
    return urls[value.local];
  });
}
async function transaction<T>(action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("redwell-projects", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("Local storage blocked"));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("drafts", "readwrite");
      const result = action(tx.objectStore("drafts"));
      tx.oncomplete = () => resolve(result.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export const drafts = (): Promise<Project[]> => transaction((store) => store.getAll());
export const erase = (id: string) => transaction((store) => store.delete(id));
export const save = (draft: Project) => transaction((store) => store.put(draft));

// Pass File references across client navigation without exposing them in URLs.
export const handoff: { current?: Project } = {};
export async function checkImage(file: Blob) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error("Choose a JPG, PNG or WebP.");
  if (!file.size || file.size > 30000000) throw Error("Choose a non-empty file up to 30 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw Error("Could not decode this image. Try a new JPEG.");
    });
    if (img.naturalWidth * img.naturalHeight > 40000000) throw Error("Resize to 40 megapixels or less.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
