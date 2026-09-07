// Heading anchors: NFKC normalization then GitHub-style slugs, matching the
// previous comrak Anchorizer behavior (e.g. "⾦属" -> "金属", duplicates get
// "-1" suffixes).
import GithubSlugger from "github-slugger";

export type Slugger = (text: string) => string;

export function createSlugger(): Slugger {
  const instance = new GithubSlugger();
  return (text: string) => instance.slug(text.normalize("NFKC"));
}
