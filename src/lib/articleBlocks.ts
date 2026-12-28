import { ArticleBlockType } from "../data/datatypes";

export function isImageLikeBlock(
  block: ArticleBlockType
): block is Extract<ArticleBlockType, { type: "image" | "hero" }> {
  return block.type === "image" || block.type === "hero";
}

/** Ensures at most one hero block exists and that it always sits at index 0. */
export function ensureHeroFirst<T extends ArticleBlockType>(blocks: T[]): T[] {
  let hero: T | null = null;
  const rest: T[] = [];
  for (const block of blocks) {
    if (block.type === "hero") {
      if (!hero) hero = block;
    } else {
      rest.push(block);
    }
  }
  return hero ? [hero, ...rest] : rest;
}
