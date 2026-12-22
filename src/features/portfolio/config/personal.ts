import portrait from "../assets/vijay.png";

/**
 * Presentation-only content of THIS portfolio site that is not part of the
 * tenant's API data. Everything else (name, bio, links, projects, coding platforms, …) comes
 * from the dashboard through the public API.
 */
export const personal = {
  /** One sentence under the name in the hero: what you build, in plain words. */
  heroStatement:
    "I build the backend of multi-tenant SaaS products: APIs, access control, payments and background jobs, in Node.js and TypeScript.",
  /** Shown in the hero's profile response. */
  location: "Noida, India",
  /** Drives the "open to work" line in the hero and contact sections. */
  openToWork: true,
  /** Titles used when the profile has none. */
  typewriterWords: ["Backend developer"],
  /** Used when the profile has no avatar yet. */
  fallbackPortrait: portrait,
} as const;
