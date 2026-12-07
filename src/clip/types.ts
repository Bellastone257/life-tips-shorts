/** One word with timing, relative to the clip start. Compact so props stay small. [startMs, endMs, text] */
export type Word = [number, number, string];

/** Props of the "Clip" composition: one vertical clip cut from a brand's long video. */
export type ClipProps = {
  src: string; // file inside public/ (the pre-cut segment, made by scripts/campaign/run.mjs)
  durationMs: number;
  srcWidth: number;
  srcHeight: number;
  hook: string; // big title at the top. Words in CAPS get the accent color.
  words: Word[]; // captions
  layout?: 'blur' | 'crop'; // blur = whole frame + blurred fill (default); crop = fill the screen
  focusX?: number; // crop mode: 0 = left, 0.5 = center, 1 = right
  accent?: string;
  tag?: string; // small handle shown under the video, e.g. "@brand"
};
