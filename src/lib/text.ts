const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

/** Counts characters as a person sees them, so an emoji counts as one. */
export function countCharacters(text: string) {
  return Array.from(segmenter.segment(text)).length;
}
