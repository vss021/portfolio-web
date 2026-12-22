import portrait from "../assets/vijay.png";

/**
 * Presentation-only content of THIS portfolio site that is not part of the
 * tenant's API data. Everything else (name, bio, links, projects, coding platforms, …) comes
 * from the dashboard through the public API.
 */
export const personal = {
  /** Rotating titles under the name. The profile headline is shown first. */
  typewriterWords: [
    "Full-stack developer",
    "Software engineer",
    "Freelancer",
    "Problem solver",
    "Continuous learner",
  ],
  /** Used when the profile has no avatar yet. */
  fallbackPortrait: portrait,
} as const;
