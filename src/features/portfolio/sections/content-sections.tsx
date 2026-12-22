import { ArrowUpRight, ExternalLink, Github } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/misc";

import {
  type PublicProject,
  type PublicSkill,
  type PublicTimeline,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";
import { SiteSection } from "../components/site-section";

/** Marks the primary/current item: the site's one signature detail (an amber left edge). */
const PRIMARY_EDGE = "border-l-[3px] border-l-primary pl-5 sm:pl-6";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const GridSkeleton = ({ count, className }: { count: number; className?: string }) => (
  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }, (_, i) => (
      <Skeleton key={i} className={cn("h-40 w-full", className)} />
    ))}
  </div>
);

const SectionError = ({ what }: { what: string }) => (
  <p className="text-muted-foreground">Couldn&apos;t load {what}. Refresh the page to try again.</p>
);

const splitList = (value: string) =>
  value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

// ── Experience & education ─────────────────────────────────────────────────

interface Group {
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
const groupLines = (description: string): Group[] => {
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
        if (!existing.descriptor && match[2]) existing.descriptor = match[2];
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

const Points = ({ points }: { points: string[] }) => (
  <ul className="space-y-2.5 text-muted-foreground">
    {points.map((point) => (
      <li key={point} className="relative pl-4 leading-relaxed">
        <span aria-hidden className="absolute left-0 top-[0.75em] h-px w-2 bg-muted-foreground" />
        {point}
      </li>
    ))}
  </ul>
);

const Organization = ({ item }: { item: PublicTimeline }) => {
  if (!item.organization) return null;
  return item.organizationUrl ? (
    <a
      href={item.organizationUrl}
      {...external}
      className="inline-flex items-center gap-1 underline decoration-border underline-offset-4 hover:decoration-primary"
    >
      {item.organization}
      <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
    </a>
  ) : (
    <span>{item.organization}</span>
  );
};

const dateRange = (item: PublicTimeline) => `${item.timeline.from} – ${item.timeline.to || "Present"}`;

const ExperienceEntry = ({ item }: { item: PublicTimeline }) => {
  const current = /present/i.test(item.timeline.to ?? "") || !item.timeline.to;
  const groups = groupLines(item.description);
  const intro = groups.filter((g) => !g.name);
  const products = groups.filter((g) => g.name);

  return (
    <li className="space-y-8">
      {/* Role, company and dates on one row */}
      <header
        className={cn(
          "flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6",
          current && PRIMARY_EDGE,
        )}
      >
        <div>
          <h3 className="text-2xl font-semibold leading-tight tracking-[-0.01em]">{item.title}</h3>
          <p className="mt-1 text-lg">
            <Organization item={item} />
          </p>
        </div>
        <p className="shrink-0 tabular-nums text-muted-foreground">{dateRange(item)}</p>
      </header>

      {products.length > 0 ? (
        <>
          {intro.map((g, i) => (
            <p key={i} className="max-w-[70ch] text-lg leading-relaxed text-muted-foreground">
              {g.points.join(" ")}
            </p>
          ))}
          {/* Each product the role covered, two per row on wide screens */}
          <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {products.map((group) => (
              <section key={group.name} className="space-y-3 border-t pt-5">
                <header>
                  <h4 className="text-lg font-semibold">{group.name}</h4>
                  {group.descriptor && <p className="text-sm text-muted-foreground">{group.descriptor}</p>}
                </header>
                <Points points={group.points} />
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="max-w-[70ch]">
          <Points points={groups.flatMap((g) => g.points)} />
        </div>
      )}
    </li>
  );
};

const EducationEntry = ({ item }: { item: PublicTimeline }) => (
  <li className="space-y-2 border-t pt-5">
    <p className="text-sm tabular-nums text-muted-foreground">{dateRange(item)}</p>
    <h4 className="text-lg font-semibold leading-snug">{item.title}</h4>
    {item.organization && (
      <p>
        <Organization item={item} />
      </p>
    )}
    <p className="text-muted-foreground">{item.description}</p>
  </li>
);

export const TimelineSection = () => {
  const { data, isLoading, isError } = useTimelinesQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  const items = data?.items ?? [];
  const experience = items.filter((i) => (i.kind ?? "experience") === "experience");
  const education = items.filter((i) => i.kind === "education");

  return (
    <SiteSection
      id="experience"
      title="Experience"
      intro="Where I've worked and what I built there, newest first."
    >
      {isLoading && <GridSkeleton count={2} />}
      {isError && <SectionError what="the experience timeline" />}
      {experience.length > 0 && (
        <ol className="space-y-16">
          {experience.map((item) => (
            <ExperienceEntry key={item._id} item={item} />
          ))}
        </ol>
      )}
      {education.length > 0 && (
        <div className="mt-20">
          <h3 className="text-2xl font-semibold tracking-[-0.01em]">Education</h3>
          <ol className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {education.map((item) => (
              <EducationEntry key={item._id} item={item} />
            ))}
          </ol>
        </div>
      )}
    </SiteSection>
  );
};

// ── Projects ───────────────────────────────────────────────────────────────

const ProjectLinks = ({ project, compact }: { project: PublicProject; compact?: boolean }) => (
  <div
    className={cn("flex flex-wrap items-center gap-x-5 gap-y-2", compact ? "text-sm" : "text-[0.9375rem]")}
  >
    <Link
      to={`/project/${project.slug}`}
      className="font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary"
    >
      Read more<span className="sr-only"> about {project.title}</span>
    </Link>
    {project.projectLink && (
      <a
        href={project.projectLink}
        {...external}
        className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <ExternalLink aria-hidden className="h-4 w-4" /> Live site
        <span className="sr-only"> for {project.title}</span>
      </a>
    )}
    <a
      href={project.gitRepoLink}
      {...external}
      className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
    >
      <Github aria-hidden className="h-4 w-4" /> Code<span className="sr-only"> for {project.title}</span>
    </a>
  </div>
);

const Meta = ({ project }: { project: PublicProject }) => (
  <p className="text-sm text-muted-foreground">
    {project.stack}
    {project.deployed === "Yes" && <span className="ml-2 font-medium text-primary">Live</span>}
  </p>
);

const Tech = ({ project, className }: { project: PublicProject; className?: string }) => (
  <p translate="no" className={cn("font-code text-[0.8125rem] leading-6 text-muted-foreground", className)}>
    {splitList(project.technologies).join(", ")}
  </p>
);

const lead = (project: PublicProject) => project.description.split(/\n{2,}/)[0] ?? project.description;

const Banner = ({ project, className }: { project: PublicProject; className?: string }) => (
  <Link
    to={`/project/${project.slug}`}
    tabIndex={-1}
    aria-hidden
    className={cn("block overflow-hidden rounded-lg border bg-muted", className)}
  >
    {project.projectBanner?.url && (
      <img
        src={project.projectBanner.url}
        alt=""
        loading="lazy"
        width={1200}
        height={750}
        className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]"
      />
    )}
  </Link>
);

/** The first project: wide image with the story beside it. */
const LeadProject = ({ project }: { project: PublicProject }) => (
  <article className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
    <Banner project={project} className="lg:col-span-7" />
    <div className={cn("min-w-0 space-y-4 lg:col-span-5", PRIMARY_EDGE)}>
      <Meta project={project} />
      <h3 className="text-[clamp(1.75rem,1.4rem+1.2vw,2.25rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
        <Link to={`/project/${project.slug}`} className="hover:text-primary">
          {project.title}
        </Link>
      </h3>
      <p className="text-lg leading-relaxed text-muted-foreground">{lead(project)}</p>
      <Tech project={project} />
      <div className="pt-1">
        <ProjectLinks project={project} />
      </div>
    </div>
  </article>
);

/** Projects two and three: image on top, side by side on wide screens. */
const FeaturedProject = ({ project }: { project: PublicProject }) => (
  <article className="min-w-0 space-y-5">
    <Banner project={project} />
    <div className="space-y-3">
      <Meta project={project} />
      <h3 className="text-2xl font-semibold leading-tight tracking-[-0.01em]">
        <Link to={`/project/${project.slug}`} className="hover:text-primary">
          {project.title}
        </Link>
      </h3>
      <p className="line-clamp-3 leading-relaxed text-muted-foreground">{lead(project)}</p>
      <Tech project={project} className="line-clamp-2" />
      <ProjectLinks project={project} />
    </div>
  </article>
);

const CompactProject = ({ project }: { project: PublicProject }) => (
  <li className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 border-t py-5 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-5">
    <Link
      to={`/project/${project.slug}`}
      tabIndex={-1}
      aria-hidden
      className="block self-start overflow-hidden rounded-md border bg-muted"
    >
      {project.projectBanner?.url && (
        <img
          src={project.projectBanner.url}
          alt=""
          loading="lazy"
          width={208}
          height={156}
          className="aspect-[4/3] w-full object-cover object-top"
        />
      )}
    </Link>
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h4 className="font-semibold">
          <Link to={`/project/${project.slug}`} className="hover:text-primary">
            {project.title}
          </Link>
        </h4>
        <Meta project={project} />
      </div>
      <Tech project={project} className="truncate leading-5" />
      <ProjectLinks project={project} compact />
    </div>
  </li>
);

export const ProjectsSection = () => {
  const { data, isLoading, isError } = useProjectsQuery();
  const projects = data?.items ?? [];
  const [first, ...rest] = projects;
  const featured = rest.slice(0, 2);
  const more = rest.slice(2);

  return (
    <SiteSection
      id="projects"
      title="Projects"
      intro="Personal projects with public code. My client work at Appnox is private, so it's described under Experience."
    >
      {isLoading && <GridSkeleton count={3} className="h-64" />}
      {isError && <SectionError what="projects" />}
      {first && <LeadProject project={first} />}
      {featured.length > 0 && (
        <div className="mt-16 grid gap-x-12 gap-y-14 md:grid-cols-2">
          {featured.map((project) => (
            <FeaturedProject key={project._id} project={project} />
          ))}
        </div>
      )}
      {more.length > 0 && (
        <div className="mt-20">
          <h3 className="text-2xl font-semibold tracking-[-0.01em]">Smaller projects</h3>
          <p className="mt-1 text-muted-foreground">Earlier frontend and React work.</p>
          <ul className="mt-6 grid gap-x-12 md:grid-cols-2">
            {more.map((project) => (
              <CompactProject key={project._id} project={project} />
            ))}
          </ul>
        </div>
      )}
    </SiteSection>
  );
};

// ── Skills & tools ─────────────────────────────────────────────────────────

const SKILL_GROUPS = [
  { title: "Use daily", note: "My main stack at work", min: 80 },
  { title: "Comfortable with", note: "Used in production", min: 70 },
  { title: "Have worked with", note: "Used on past projects", min: 0 },
] as const;

const Logo = ({ url, size = "md" }: { url?: string | undefined; size?: "md" | "sm" }) =>
  url ? (
    // Brand logos are drawn for light backgrounds, so they sit on a small white tile in both themes.
    <img
      src={url}
      alt=""
      loading="lazy"
      width={28}
      height={28}
      className={cn("shrink-0 rounded bg-white object-contain p-0.5", size === "md" ? "h-7 w-7" : "h-6 w-6")}
    />
  ) : null;

const toItem = (s: PublicSkill) => ({ id: s._id, name: s.title, logo: s.svg?.url });

export const SkillsSection = () => {
  const { data, isLoading, isError } = useSkillsQuery();
  const tools = useToolsQuery();
  const skills = data?.items ?? [];
  const groups = SKILL_GROUPS.map((group, i) => {
    const upper = i === 0 ? Infinity : SKILL_GROUPS[i - 1]!.min;
    return { ...group, items: skills.filter((s) => s.proficiency >= group.min && s.proficiency < upper) };
  }).filter((g) => g.items.length);

  return (
    <SiteSection
      id="skills"
      title="Skills"
      intro="Languages, frameworks and databases, grouped by how much I use them."
    >
      {isLoading && <GridSkeleton count={3} />}
      {isError && <SectionError what="skills" />}
      {/* One column per group, so the strongest skills read first */}
      <div className="grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
        {groups.map((group, i) => (
          <div
            key={group.title}
            className={cn("min-w-0", i === 0 ? PRIMARY_EDGE : "md:border-l md:pl-8 lg:pl-12")}
          >
            <h3 className="text-lg font-semibold">{group.title}</h3>
            <p className="text-sm text-muted-foreground">{group.note}</p>
            <ul className="mt-5 space-y-3">
              {group.items.map(toItem).map(({ id, name, logo }) => (
                <li key={id} className="flex items-center gap-3">
                  <Logo url={logo} />
                  <span translate="no" className="font-medium">
                    {name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {(tools.data?.items.length ?? 0) > 0 && (
        <div id="tools" className="mt-16 scroll-mt-24 border-t pt-10">
          <h3 className="text-lg font-semibold">Tooling</h3>
          <ul className="mt-5 flex flex-wrap gap-2.5">
            {(tools.data?.items ?? []).map((t) => (
              <li
                key={t._id}
                className="flex items-center gap-2.5 rounded-md border bg-card py-1.5 pl-1.5 pr-3.5"
              >
                <Logo url={t.svg?.url} size="sm" />
                <span translate="no" className="font-medium">
                  {t.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SiteSection>
  );
};

// ── Coding practice ────────────────────────────────────────────────────────

export const CodingSection = () => {
  const { data, isLoading, isError } = useCodingPlatformsQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  return (
    <SiteSection
      id="coding"
      title="Coding practice"
      intro="Data structures and algorithms, practised regularly alongside work."
    >
      {isLoading && <GridSkeleton count={3} />}
      {isError && <SectionError what="coding platforms" />}
      <ul className="grid gap-10 md:grid-cols-3 md:gap-0">
        {data?.items.map((platform, i) => {
          const count = /\d[\d,]*\+?/.exec(platform.highlight ?? "")?.[0];
          const rest = platform.highlight?.replace(count ?? "", "").trim();
          return (
            <li
              key={platform._id}
              className={cn("min-w-0 md:px-8 lg:px-10", i === 0 ? "md:pl-0" : "md:border-l")}
            >
              <div className="flex items-center gap-3">
                {platform.icon?.url && (
                  <img
                    src={platform.icon.url}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-md bg-white object-contain p-1.5"
                  />
                )}
                <h3 className="text-lg font-semibold">{platform.name}</h3>
              </div>
              {count ? (
                <p className="mt-5">
                  <span className="text-4xl font-semibold tabular-nums tracking-tight">{count}</span>
                  {rest && <span className="ml-2 text-muted-foreground">{rest}</span>}
                </p>
              ) : (
                platform.highlight && <p className="mt-5 font-medium">{platform.highlight}</p>
              )}
              {platform.description && <p className="mt-3 text-muted-foreground">{platform.description}</p>}
              <a
                href={platform.profileUrl}
                {...external}
                className="mt-4 inline-flex items-center gap-1 font-medium underline decoration-primary decoration-2 underline-offset-4 hover:text-primary"
              >
                View profile<span className="sr-only"> on {platform.name}</span>
                <ArrowUpRight aria-hidden className="h-4 w-4" />
              </a>
            </li>
          );
        })}
      </ul>
    </SiteSection>
  );
};
