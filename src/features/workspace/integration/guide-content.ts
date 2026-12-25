import { env } from "@/shared/config/env";

/**
 * What the integration guide says about the public API. It mirrors the
 * backend (`publicSelect` in each portfolio service, `sendMessageSchema`,
 * rate-limit.ts, security.ts → publicCache): change both together.
 */

/** The public API base a client's site calls (absolute, even when the dashboard uses a dev proxy path). */
export const publicApiBase = (): string => {
  try {
    return new URL(`${env.apiUrl}/public`, window.location.origin).href.replace(/\/$/, "");
  } catch {
    return `${env.apiUrl}/public`;
  }
};

export interface Field {
  name: string;
  type: string;
  note: string;
  /** Missing from the response when the owner left it empty. */
  optional?: boolean;
}

export interface Endpoint {
  id: string;
  path: string;
  title: string;
  description: string;
  fields: Field[];
  /** Lists only: allowed `sort` values and what `q` searches. */
  sort?: string[];
  search?: string;
  example: unknown;
}

const IMAGE = "https://res.cloudinary.com/…";
const meta = (total: number) => ({
  page: 1,
  limit: 100,
  total,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
});

export const ENDPOINTS: Endpoint[] = [
  {
    id: "profile",
    path: "/portfolio/profile",
    title: "Profile",
    description: "Who you are: name, titles, about text, links and files. Edited on the Profile page.",
    fields: [
      { name: "fullName", type: "string", note: "Your name" },
      { name: "headline", type: "string", note: "One-line summary", optional: true },
      { name: "titles", type: "string[]", note: "Job titles, main one first" },
      {
        name: "aboutMe",
        type: "string",
        note: "Plain text; a blank line separates paragraphs",
        optional: true,
      },
      {
        name: "services[].title, services[].description",
        type: "string",
        note: "What you can help clients with; the description can be empty",
        optional: true,
      },
      { name: "avatar.url", type: "string", note: "Profile photo", optional: true },
      { name: "resume.url", type: "string", note: "Résumé file", optional: true },
      {
        name: "githubURL, linkedInURL, twitterURL, instagramURL, facebookURL, portfolioURL",
        type: "string",
        note: "Links; can be empty, so check before showing them",
        optional: true,
      },
      {
        name: "seo.title, seo.description",
        type: "string",
        note: "For the page’s title and description",
        optional: true,
      },
      {
        name: "contactEmail, phone",
        type: "string",
        note: "Only sent if you chose to show your contact details",
        optional: true,
      },
      {
        name: "contactFormEnabled",
        type: "boolean",
        note: "When false, hide your contact form: messages are refused",
      },
    ],
    example: {
      success: true,
      data: {
        fullName: "Asha Rao",
        titles: ["Product Designer"],
        aboutMe: "I design tools for small teams.",
        avatar: { url: IMAGE },
        linkedInURL: "https://www.linkedin.com/in/asha",
        contactFormEnabled: true,
      },
    },
  },
  {
    id: "projects",
    path: "/portfolio/projects",
    title: "Projects",
    description: "Published projects. For one project, add its slug: /portfolio/projects/my-project.",
    sort: ["sortOrder", "createdAt", "title", "updatedAt"],
    search: "title, technologies and stack",
    fields: [
      {
        name: "title, slug",
        type: "string",
        note: "Use the slug in your page’s address; it stays the same if you rename the project",
      },
      { name: "description", type: "string", note: "Plain text with line breaks" },
      { name: "stack", type: "string", note: "Short label, e.g. “Full stack”" },
      { name: "technologies", type: "string", note: "One comma-separated string, not a list" },
      { name: "deployed", type: '"Yes" | "No"', note: "Whether the project is live" },
      { name: "gitRepoLink", type: "string", note: "Source code link" },
      { name: "projectLink", type: "string", note: "Live site link", optional: true },
      { name: "projectBanner.url", type: "string", note: "Cover image" },
      { name: "banners[].url", type: "string", note: "More banner images, after the cover", optional: true },
      { name: "gallery[].url", type: "string", note: "Screenshots", optional: true },
    ],
    example: {
      success: true,
      data: [
        {
          _id: "665f1c2e9b1e8a0012ab34cd",
          title: "Recipe Box",
          slug: "recipe-box",
          description: "Save and share recipes.",
          stack: "Full stack",
          technologies: "React, Node.js, MongoDB",
          deployed: "Yes",
          projectLink: "https://recipes.example.com",
          gitRepoLink: "https://github.com/asha/recipes",
          projectBanner: { url: IMAGE },
          banners: [],
          gallery: [{ url: IMAGE }],
        },
      ],
      meta: meta(1),
    },
  },
  {
    id: "skills",
    path: "/portfolio/skills",
    title: "Skills",
    description: "Published skills with a proficiency level.",
    sort: ["sortOrder", "createdAt", "title", "proficiency"],
    search: "title",
    fields: [
      { name: "title", type: "string", note: "Skill name" },
      { name: "proficiency", type: "number", note: "0 to 100" },
      { name: "svg.url", type: "string", note: "Icon", optional: true },
    ],
    example: {
      success: true,
      data: [{ _id: "665f1c2e9b1e8a0012ab34ce", title: "Figma", proficiency: 90, svg: { url: IMAGE } }],
      meta: meta(1),
    },
  },
  {
    id: "timeline",
    path: "/portfolio/timelines",
    title: "Experience and education",
    description: "Published timeline entries, both kinds in one list. Split them by kind on your site.",
    sort: ["sortOrder", "createdAt", "title"],
    search: "title",
    fields: [
      { name: "kind", type: '"experience" | "education"', note: "What the entry is" },
      { name: "title", type: "string", note: "Role, or degree" },
      {
        name: "organization, organizationUrl",
        type: "string",
        note: "Company or institution",
        optional: true,
      },
      { name: "description", type: "string", note: "Plain text with line breaks" },
      { name: "timeline.from", type: "string", note: "As you typed it, e.g. “Aug 2025”; not a date format" },
      {
        name: "timeline.to",
        type: "string",
        note: "Missing when it’s ongoing: show “Present”",
        optional: true,
      },
    ],
    example: {
      success: true,
      data: [
        {
          _id: "665f1c2e9b1e8a0012ab34cf",
          kind: "experience",
          title: "Product Designer",
          organization: "Acme",
          description: "Led the design system.",
          timeline: { from: "Jan 2024" },
        },
      ],
      meta: meta(1),
    },
  },
  {
    id: "tools",
    path: "/portfolio/software-applications",
    title: "Tools",
    description: "Published tools and technologies.",
    sort: ["sortOrder", "createdAt", "name"],
    search: "name",
    fields: [
      { name: "name", type: "string", note: "Tool name" },
      { name: "svg.url", type: "string", note: "Icon", optional: true },
    ],
    example: {
      success: true,
      data: [{ _id: "665f1c2e9b1e8a0012ab34d0", name: "Notion", svg: { url: IMAGE } }],
      meta: meta(1),
    },
  },
  {
    id: "coding-platforms",
    path: "/portfolio/coding-platforms",
    title: "Coding platforms",
    description: "Published profiles on sites such as LeetCode.",
    sort: ["sortOrder", "createdAt", "name"],
    search: "name",
    fields: [
      { name: "name, profileUrl", type: "string", note: "Platform and the link to your profile" },
      { name: "highlight", type: "string", note: "Short fact, e.g. “600+ problems solved”", optional: true },
      { name: "description", type: "string", note: "Longer text", optional: true },
      { name: "icon.url", type: "string", note: "Icon", optional: true },
    ],
    example: {
      success: true,
      data: [
        {
          _id: "665f1c2e9b1e8a0012ab34d1",
          name: "LeetCode",
          profileUrl: "https://leetcode.com/u/asha",
          highlight: "600+ problems solved",
        },
      ],
      meta: meta(1),
    },
  },
];

export const MESSAGE_FIELDS: Field[] = [
  { name: "senderName", type: "string", note: "2 to 100 characters" },
  { name: "senderEmail", type: "string", note: "Without it you can’t reply", optional: true },
  { name: "subject", type: "string", note: "2 to 200 characters" },
  { name: "message", type: "string", note: "2 to 5,000 characters" },
  {
    name: "website",
    type: "string",
    note: "Spam trap: a hidden field people leave empty. If it’s filled in, the message is dropped without an error",
    optional: true,
  },
];

export const ERRORS: { status: number; code: string; meaning: string; fix: string }[] = [
  {
    status: 401,
    code: "INVALID_PORTFOLIO_KEY",
    meaning: "The key is missing, mistyped, revoked, or older than your last rotation.",
    fix: "Check the environment variable, then rebuild and redeploy.",
  },
  {
    status: 403,
    code: "ORIGIN_NOT_ALLOWED",
    meaning: "Your site’s address isn’t in Allowed sites.",
    fix: "Add the exact address, including https:// and www if you use it.",
  },
  {
    status: 403,
    code: "FORBIDDEN",
    meaning: "The contact form is turned off.",
    fix: "Turn on “Accept messages from your site” on the Messages page.",
  },
  {
    status: 404,
    code: "NOT_FOUND",
    meaning:
      "The item is a draft or doesn’t exist. For every request: your workspace isn’t public right now.",
    fix: "Publish the item, or ask the platform team about your workspace.",
  },
  {
    status: 400,
    code: "VALIDATION_FAILED",
    meaning: "A value was rejected. The errors list names each field, e.g. body.message.",
    fix: "Show the message beside the matching field.",
  },
  {
    status: 429,
    code: "RATE_LIMITED",
    meaning: "Too many requests in a short time.",
    fix: "Wait and try again. Cache responses if it keeps happening.",
  },
];

export interface Snippet {
  id: string;
  label: string;
  /** The environment variable that holds the key in this setup. */
  envName: string;
  note: string;
  code: string;
}

export const quickStart = (base: string): Snippet[] => [
  {
    id: "vite",
    label: "React (Vite)",
    envName: "VITE_PUBLIC_PORTFOLIO_KEY",
    note: "Runs in the visitor’s browser, so add your site to Allowed sites.",
    code: `// portfolio.js
const API = "${base}";
const KEY = import.meta.env.VITE_PUBLIC_PORTFOLIO_KEY;

export async function getPortfolio(path) {
  const res = await fetch(API + path, { headers: { "X-Portfolio-Key": KEY } });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message);
  return body.data;
}

// Projects.jsx
import { useEffect, useState } from "react";
import { getPortfolio } from "./portfolio";

export function Projects() {
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    getPortfolio("/portfolio/projects").then(setProjects, (e) => setError(e.message));
  }, []);

  if (error) return <p role="alert">{error}</p>;
  return (
    <ul>
      {projects.map((p) => (
        <li key={p._id}>
          <img src={p.projectBanner.url} alt="" loading="lazy" />
          <h3>{p.title}</h3>
          <p>{p.description}</p>
        </li>
      ))}
    </ul>
  );
}`,
  },
  {
    id: "next",
    label: "Next.js",
    envName: "PORTFOLIO_KEY",
    note: "Runs on your server. Allowed sites only apply to browsers, so they don’t affect these requests.",
    code: `// lib/portfolio.js
const API = "${base}";

export async function getPortfolio(path) {
  const res = await fetch(API + path, {
    headers: { "X-Portfolio-Key": process.env.PORTFOLIO_KEY },
    next: { revalidate: 60 }, // refresh at most once a minute
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.message);
  return body.data;
}

// app/page.js
import { getPortfolio } from "../lib/portfolio";

export default async function Page() {
  const [profile, projects] = await Promise.all([
    getPortfolio("/portfolio/profile"),
    getPortfolio("/portfolio/projects"),
  ]);
  return (
    <main>
      <h1>{profile.fullName}</h1>
      {projects.map((p) => (
        <h2 key={p._id}>{p.title}</h2>
      ))}
    </main>
  );
}`,
  },
  {
    id: "html",
    label: "Plain HTML",
    envName: "",
    note: "No build step, so the key goes straight into the page. That’s fine: it’s public by design. Add your site to Allowed sites.",
    code: `<ul id="projects"></ul>
<script type="module">
  const API = "${base}";
  const KEY = "pk_your_key_here";

  const res = await fetch(API + "/portfolio/projects", {
    headers: { "X-Portfolio-Key": KEY },
  });
  const body = await res.json();
  const list = document.getElementById("projects");

  if (!res.ok) {
    list.textContent = body.message;
  } else {
    for (const project of body.data) {
      const item = document.createElement("li");
      item.textContent = project.title; // textContent, not innerHTML
      list.append(item);
    }
  }
</script>`,
  },
  {
    id: "curl",
    label: "cURL",
    envName: "",
    note: "The quickest way to check that a key works.",
    code: `curl -H "X-Portfolio-Key: pk_your_key_here" \\
  "${base}/portfolio/profile"`,
  },
];

export const contactSnippet = (base: string): string => `const API = "${base}";

// fields: { senderName, senderEmail, subject, message, website: "" }
export async function sendMessage(key, fields) {
  const res = await fetch(API + "/contact-messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Portfolio-Key": key },
    body: JSON.stringify(fields),
  });
  if (res.ok) return { sent: true };

  const body = await res.json();
  // body.errors: [{ field: "body.senderEmail", message: "…" }]
  return { sent: false, message: body.message, errors: body.errors ?? [] };
}`;
