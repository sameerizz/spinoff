/**
 * Single source of truth for branding. Change these and the whole app follows:
 * header, metadata, OG image, poster watermark, admin title.
 */
export const site = {
  name: "Spinoff",
  tagline: "One app goes viral. 500 copies appear overnight.",
  subline:
    "See who made it first, skip the lazy clones, and try the twists that are actually fun.",
  description:
    "A visual map of viral internet apps and the wild variations people build after them. Trace any wave back to its original creator, skip the lazy clones, and try the twists that are actually fun.",
  credit: {
    handle: "@sameerizz",
    label: "curated by",
    url: "https://x.com/sameerizz",
  },
  watermark: "spinoff",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://spinoff.vercel.app",
} as const;

export type Site = typeof site;
