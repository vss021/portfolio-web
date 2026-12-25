import type { Plugin } from "vite";

import type { PublicProfile } from "../src/features/portfolio/api";
import { portrait } from "../src/features/portfolio/lib/images";
import { siteDescription, siteTitle, summarize } from "../src/features/portfolio/lib/site-meta";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Puts the owner's name, pitch and photo into index.html for link previews. */
export const withLinkPreview = (html: string, profile: PublicProfile): string => {
  const description = summarize(siteDescription(profile));
  const image = profile.avatar?.url;
  const tags: [attribute: "property" | "name", key: string, value: string][] = [
    ["property", "og:type", "website"],
    ["property", "og:site_name", profile.fullName],
    ["property", "og:title", siteTitle(profile)],
    ["property", "og:description", description],
    ["name", "twitter:card", "summary"],
  ];
  if (image) {
    tags.push(
      ["property", "og:image", portrait(image, 640)],
      ["property", "og:image:alt", `Portrait of ${profile.fullName}`],
    );
  }
  const block = tags
    .map(([attribute, key, value]) => `    <meta ${attribute}="${key}" content="${escape(value)}" />\n`)
    .join("");
  return html
    .replace(/<meta name="description" content="[^"]*" \/>/, () => {
      return `<meta name="description" content="${escape(description)}" />`;
    })
    .replace("  </head>", () => `${block}  </head>`);
};

/**
 * Chat apps and social sites read the HTML without running JavaScript, so
 * these tags are written at build time from the live profile. A profile edit
 * shows up in previews after the next build. If the API can't be reached the
 * build still succeeds, with a warning and no preview tags.
 */
export const linkPreview = (publicApi: string, key: string | undefined): Plugin => ({
  name: "link-preview",
  apply: "build",
  async transformIndexHtml(html) {
    if (!key) return html;
    try {
      const response = await fetch(`${publicApi}/portfolio/profile`, {
        headers: { "X-Portfolio-Key": key },
        // Free hosting tiers can take most of a minute to wake up.
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { data } = (await response.json()) as { data: PublicProfile };
      return withLinkPreview(html, data);
    } catch (error) {
      console.warn(
        `\n[link-preview] No link-preview tags: couldn't load the profile (${error instanceof Error ? error.message : "unknown error"}).`,
      );
      return html;
    }
  },
});
