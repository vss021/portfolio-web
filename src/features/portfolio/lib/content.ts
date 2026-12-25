import {
  type PublicProject,
  type PublicTimeline,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useTimelinesQuery,
} from "../api";

/**
 * Derivations over the portfolio's own data. Nothing is hard-coded: a number
 * or label that can't be derived is left out rather than guessed.
 */

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const splitList = (value: string) =>
  value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

// ── Experience descriptions ────────────────────────────────────────────────

export interface Group {
  name?: string;
  descriptor?: string;
  points: string[];
}

/** "Wellness Studio (clinic SaaS): built…" → product, descriptor, point. Only Title Case names of ≤4 words count. */
const PRODUCT_LINE = /^((?:[A-Z0-9][\w.&'-]*\s?){1,4}?)\s*(?:\(([^)]+)\))?:\s+(.+)$/;

/**
 * Turns description lines into groups: lines starting with "Product: …" or
 * "Product (what it is): …" are collected under that product; other lines
 * stay as plain points (attached to the product above them, if any).
 */
export const groupLines = (description: string): Group[] => {
  const groups: Group[] = [];
  for (const raw of description.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const match = PRODUCT_LINE.exec(line);
    const name = match?.[1]?.trim();
    if (match && name) {
      const point = capitalize(match[3] ?? "");
      const existing = groups.find((g) => g.name === name);
      if (existing) {
        existing.points.push(point);
        if (!existing.descriptor && match[2]) existing.descriptor = capitalize(match[2]);
      } else {
        groups.push({ name, ...(match[2] && { descriptor: capitalize(match[2]) }), points: [point] });
      }
    } else {
      const last = groups.at(-1);
      if (last) last.points.push(line);
      else groups.push({ points: [line] });
    }
  }
  return groups;
};

export const isExperience = (t: PublicTimeline) => (t.kind ?? "experience") === "experience";
export const isCurrent = (t: PublicTimeline) => !t.timeline.to || /present/i.test(t.timeline.to);
export const dateRange = (t: PublicTimeline) => `${t.timeline.from} – ${t.timeline.to || "Present"}`;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Aug 2025" → months since year 0; a bare "2025" counts from January; "Present" is now. */
const toMonth = (value: string | undefined, end: boolean): number | null => {
  if (!value || /present/i.test(value)) {
    const now = new Date();
    return now.getFullYear() * 12 + now.getMonth();
  }
  const year = Number(/\d{4}/.exec(value)?.[0]);
  if (!year) return null;
  const month = MONTHS.indexOf(value.trim().slice(0, 3).toLowerCase());
  return year * 12 + (month >= 0 ? month : end ? 11 : 0);
};

/** Total time across experience entries, rounded down to half years (1.6 → "1.5+"). */
const experienceYears = (items: PublicTimeline[]): string | null => {
  const months = items.filter(isExperience).reduce((sum, t) => {
    const from = toMonth(t.timeline.from, false);
    const to = toMonth(t.timeline.to, true);
    return from !== null && to !== null && to >= from ? sum + (to - from + 1) : sum;
  }, 0);
  const halfYears = Math.floor(months / 6) / 2;
  return halfYears > 0 ? `${halfYears}+` : null;
};

/** The job held now: `undefined` while loading, `null` when there isn't one to show. */
export const useCurrentJob = (): { organization: string; since: string } | null | undefined => {
  const { data, isLoading } = useTimelinesQuery();
  if (isLoading) return undefined;
  const job = data?.items.find((t) => isExperience(t) && isCurrent(t) && t.organization);
  // "Acme, Pune" → "Acme": the full place is in the Experience section.
  const organization = job?.organization?.split(",")[0]?.trim();
  return job && organization ? { organization, since: job.timeline.from } : null;
};

export interface Fact {
  value: string;
  label: string;
}

/** "My Studio (in development): …" is work under way, not something shipped. */
const UNSHIPPED =
  /\b(in (development|progress)|under development|coming soon|planned|prototype|unreleased)\b/i;

/**
 * The proof strip: experience, products shipped (named products in the
 * experience descriptions, except those marked as unfinished), projects and problems solved. Each is hidden when
 * the data can't support it.
 */
export const useFacts = (): { facts: Fact[]; loading: boolean } => {
  const { data: timelines, isLoading: timelinesLoading } = useTimelinesQuery();
  const { data: projects, isLoading: projectsLoading } = useProjectsQuery();
  const { data: platforms, isLoading: platformsLoading } = useCodingPlatformsQuery();
  const items = timelines?.items ?? [];

  const years = experienceYears(items);
  const products = new Set(
    items
      .filter(isExperience)
      .flatMap((t) => groupLines(t.description))
      .flatMap((g) => (g.name && !UNSHIPPED.test(g.descriptor ?? "") ? [g.name] : [])),
  ).size;
  const solved = (platforms?.items ?? []).reduce(
    // "700+ problems solved" → 700; platforms without a number add nothing.
    (sum, p) => sum + (Number(/\d+/.exec((p.highlight ?? "").replace(/,/g, ""))?.[0]) || 0),
    0,
  );
  const hundreds = Math.floor(solved / 100) * 100;
  const projectCount = projects?.items.length ?? 0;

  const facts = [
    years && { value: years, label: "years of experience" },
    products > 1 && { value: String(products), label: "products shipped" },
    projectCount > 0 && { value: String(projectCount), label: projectCount === 1 ? "project" : "projects" },
    hundreds > 0 && { value: `${hundreds.toLocaleString()}+`, label: "DSA problems solved" },
  ].filter(Boolean) as Fact[];
  return { facts, loading: timelinesLoading || projectsLoading || platformsLoading };
};

// ── Projects ───────────────────────────────────────────────────────────────

/** Labels produced: "Backend", "Full stack", "Frontend", or the stack text as written. */

/**
 * One taxonomy for project labels and filters. The stack field is free text
 * ("MERN", "React.js", "Full Stack"…), so it's mapped here, not rewritten.
 */
export const categoryOf = (project: PublicProject): string => {
  const s = project.stack.toLowerCase();
  if (/full|mern|mean|mevn/.test(s)) return "Full stack";
  if (/back|api|server|node/.test(s)) return "Backend";
  if (/front|react|vue|angular|ui|html|css/.test(s)) return "Frontend";
  return project.stack;
};

export const isLive = (project: PublicProject) => project.deployed === "Yes";

/** The first paragraph (or line) of a description: the summary used on cards. */
export const leadOf = (description: string) =>
  description.split(/\n{2,}/)[0] ?? description.split("\n")[0] ?? description;
