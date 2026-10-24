import codechef from "../assets/codechef.jpg";
import gfg from "../assets/gfg.png";
import leetcode from "../assets/leetcode.png";
import ninja from "../assets/ninja.png";
import portrait from "../assets/vijay.png";

/**
 * Presentation-only content of THIS portfolio site that is not part of the
 * tenant's API data. Everything else (name, bio, links, projects, …) comes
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
  codingPlatforms: [
    {
      name: "GeeksforGeeks",
      icon: gfg,
      profileUrl: "https://www.geeksforgeeks.org/user/saud_vijay_021/",
      highlight: "700+ problems solved",
      description: "Practice platform for programming problems across data structures and algorithms.",
    },
    {
      name: "LeetCode",
      icon: leetcode,
      profileUrl: "https://leetcode.com/u/vijay_singh021/",
      highlight: "600+ problems solved",
      description: "Algorithmic problems and contests for technical interview preparation.",
    },
    {
      name: "CodeChef",
      icon: codechef,
      profileUrl: "https://www.codechef.com/users/saudvijay",
      highlight: "300+ problems solved",
      description: "Competitive programming platform with monthly contests.",
    },
    {
      name: "Coding Ninjas",
      icon: ninja,
      profileUrl: "https://www.codingninjas.com/career",
      highlight: "300+ problems solved",
      description: "Courses and challenges for learning and practising new concepts.",
    },
  ],
} as const;
