import { ArrowRight, ArrowUpRight, ChevronDown, Github } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/misc";

import {
  type PublicProject,
  type PublicTimeline,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";
import { SiteSection } from "../components/site-section";
import {
  categoryOf,
  dateRange,
  groupLines,
  isCurrent,
  isExperience,
  isLive,
  leadOf,
  splitList,
} from "../lib/content";
import { fitted, fittedSet } from "../lib/images";

/** "Featured": the site's one signature detail, an accent rule on the left. */
const FEATURED_EDGE = "border-l-[3px] border-l-primary pl-5 sm:pl-6";
const external = { target: "_blank", rel: "noopener noreferrer" } as const;
/** Text links: the accent always means "you can act on this". */
const textLink =
  "inline-flex min-h-11 items-center gap-1.5 font-medium underline decoration-primary decoration-2 underline-offset-4 transition-colors duration-150 hover:text-primary sm:min-h-0";
const quietLink =
  "inline-flex min-h-11 items-center gap-1.5 text-muted-foreground transition-colors duration-150 hover:text-foreground sm:min-h-0";

const ListSkeleton = ({ count, className }: { count: number; className?: string }) => (
  <div className="grid gap-6 md:grid-cols-2">
    {Array.from({ length: count }, (_, i) => (
      <Skeleton key={i} className={cn("h-40 w-full", className)} />
    ))}
  </div>
);

const SectionError = ({ what }: { what: string }) => (
  <p className="text-muted-foreground">Couldn’t load {what}. Refresh the page to try again.</p>
);

// ── Work (projects) ────────────────────────────────────────────────────────

/** State, not action: its own colour, with a dot so it isn't told by colour alone. */
const LiveStatus = () => (
  <span className="inline-flex items-center gap-1.5 text-ok">
    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
    Live
  </span>
);

const ProjectMeta = ({ project }: { project: PublicProject }) => (
  <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
    <span>{categoryOf(project)}</span>
    {isLive(project) && (
      <>
        <span aria-hidden>·</span>
        <LiveStatus />
      </>
    )}
  </p>
);

const Stack = ({ project, className }: { project: PublicProject; className?: string }) => (
  <p translate="no" className={cn("font-code text-[0.8125rem] leading-6 text-muted-foreground", className)}>
    {splitList(project.technologies).join(" · ")}
  </p>
);

const ProjectLinks = ({ project }: { project: PublicProject }) => (
  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
    <Link to={`/project/${project.slug}`} className={textLink}>
      Case study<span className="sr-only">: {project.title}</span>{" "}
      <ArrowRight aria-hidden className="h-4 w-4" />
    </Link>
    {project.projectLink && (
      <a href={project.projectLink} {...external} className={quietLink}>
        Live site<span className="sr-only"> for {project.title} (opens in a new tab)</span>
        <ArrowUpRight aria-hidden className="h-4 w-4" />
      </a>
    )}
    <a href={project.gitRepoLink} {...external} className={quietLink}>
      Code<span className="sr-only"> for {project.title} (opens in a new tab)</span>
      <ArrowUpRight aria-hidden className="h-4 w-4" />
    </a>
  </div>
);

/** Screenshot in a 16:10 frame, anchored top-left so headlines at the top aren't cropped. */
const Shot = ({
  project,
  sizes,
  className,
}: {
  project: PublicProject;
  /** The width it's shown at, so the browser picks the right file. */
  sizes: string;
  className?: string;
}) => (
  <Link
    to={`/project/${project.slug}`}
    tabIndex={-1}
    aria-hidden
    className={cn("block overflow-hidden rounded-surface border bg-muted", className)}
  >
    {project.projectBanner?.url ? (
      <img
        src={fitted(project.projectBanner.url, 1200)}
        srcSet={fittedSet(project.projectBanner.url)}
        sizes={sizes}
        alt=""
        loading="lazy"
        width={1200}
        height={750}
        className="aspect-[16/10] w-full object-cover object-left-top"
      />
    ) : (
      <div className="aspect-[16/10] w-full" />
    )}
  </Link>
);

/** The flagship: wide image with the story beside it. */
const FlagshipProject = ({ project }: { project: PublicProject }) => (
  <article className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
    <Shot project={project} sizes="(min-width: 1024px) 640px, 100vw" className="lg:col-span-7" />
    <div className={cn("min-w-0 space-y-4 lg:col-span-5", FEATURED_EDGE)}>
      <ProjectMeta project={project} />
      <h3 className="text-[1.375rem] font-semibold leading-[1.3] tracking-[-0.01em] sm:text-[1.75rem] sm:leading-[1.2]">
        <Link to={`/project/${project.slug}`} className="hover:text-primary">
          {project.title}
        </Link>
      </h3>
      <p className="text-lg leading-relaxed text-muted-foreground">{leadOf(project.description)}</p>
      <Stack project={project} />
      <ProjectLinks project={project} />
    </div>
  </article>
);

/** Selected projects two and three. */
const SelectedProject = ({ project }: { project: PublicProject }) => (
  <article className="min-w-0 space-y-5">
    <Shot project={project} sizes="(min-width: 768px) 528px, 100vw" />
    <div className="space-y-2.5">
      <ProjectMeta project={project} />
      <h3 className="text-[1.0625rem] font-semibold leading-snug sm:text-[1.375rem] sm:leading-[1.3]">
        <Link to={`/project/${project.slug}`} className="hover:text-primary">
          {project.title}
        </Link>
      </h3>
      <p className="line-clamp-2 leading-relaxed text-muted-foreground">{leadOf(project.description)}</p>
      <Stack project={project} className="line-clamp-1" />
      <ProjectLinks project={project} />
    </div>
  </article>
);

/** Earlier projects: one line each on desktop (name | stack | status | links), stacked on phones. */
const EarlierProject = ({
  project,
  className,
}: {
  project: PublicProject;
  className?: string | undefined;
}) => (
  <li
    className={cn(
      "grid gap-1.5 border-t py-4 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] md:items-center md:gap-6",
      className,
    )}
  >
    <div className="flex items-center justify-between gap-3 md:block">
      <h4 className="font-semibold">
        <Link to={`/project/${project.slug}`} className="hover:text-primary">
          {project.title}
        </Link>
      </h4>
      <span className="text-sm md:hidden">{isLive(project) && <LiveStatus />}</span>
    </div>
    <Stack project={project} className="truncate" />
    <div className="flex items-center gap-x-5 text-sm">
      <span className="hidden w-12 md:inline">{isLive(project) && <LiveStatus />}</span>
      <Link to={`/project/${project.slug}`} className={quietLink}>
        Details<span className="sr-only">: {project.title}</span>
      </Link>
      {project.projectLink && (
        <a href={project.projectLink} {...external} className={quietLink}>
          Live<span className="sr-only"> site for {project.title} (opens in a new tab)</span>
          <ArrowUpRight aria-hidden className="h-4 w-4" />
        </a>
      )}
      <a href={project.gitRepoLink} {...external} className={quietLink}>
        <Github aria-hidden className="h-4 w-4" />
        Code<span className="sr-only"> for {project.title} (opens in a new tab)</span>
      </a>
    </div>
  </li>
);

const PHONE_PREVIEW = 3;
/** The list as the visitor left it, so Back from a project finds the same page. */
const lastView = { filter: "All", expanded: false };

const EarlierProjects = ({ projects }: { projects: PublicProject[] }) => {
  const [filter, setFilter] = useState(lastView.filter);
  const [expanded, setExpanded] = useState(lastView.expanded);
  useEffect(() => {
    Object.assign(lastView, { filter, expanded });
  }, [filter, expanded]);
  const categories = [...new Set(projects.map((p) => String(categoryOf(p))))];
  const shown = filter === "All" ? projects : projects.filter((p) => categoryOf(p) === filter);

  return (
    <div className="mt-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h3 className="text-[1.375rem] font-semibold leading-[1.3]">
          Earlier projects{" "}
          <span className="font-normal tabular-nums text-muted-foreground">({projects.length})</span>
        </h3>
        {categories.length > 1 && (
          <div role="group" aria-label="Filter earlier projects" className="flex flex-wrap gap-2">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={filter === c}
                onClick={() => setFilter(c)}
                className="min-h-11 rounded-md border px-3.5 text-sm transition-colors duration-150 hover:border-foreground/40 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:min-h-9"
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="mt-6 border-b">
        {shown.map((project, i) => (
          // Phones show the first few until "Show all"; wider screens always show every row.
          <EarlierProject
            key={project._id}
            project={project}
            className={!expanded && i >= PHONE_PREVIEW ? "hidden md:grid" : undefined}
          />
        ))}
      </ul>
      {!expanded && shown.length > PHONE_PREVIEW && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-medium underline decoration-primary decoration-2 underline-offset-4 md:hidden"
        >
          Show all {shown.length} <ChevronDown aria-hidden className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

export const ProjectsSection = ({ eyebrow }: { eyebrow?: string }) => {
  const { data, isLoading, isError } = useProjectsQuery();
  const projects = data?.items ?? [];
  const [first, ...rest] = projects;
  const selected = rest.slice(0, 2);
  const earlier = rest.slice(2);

  return (
    <SiteSection
      id="projects"
      title="Selected work"
      {...(eyebrow && { eyebrow })}
      intro="Systems I’ve designed and built end to end."
    >
      {isLoading && <ListSkeleton count={2} className="h-64" />}
      {isError && <SectionError what="projects" />}
      {first && <FlagshipProject project={first} />}
      {selected.length > 0 && (
        <div className="mt-16 grid gap-x-12 gap-y-14 md:grid-cols-2">
          {selected.map((project) => (
            <SelectedProject key={project._id} project={project} />
          ))}
        </div>
      )}
      {earlier.length > 0 && <EarlierProjects projects={earlier} />}
    </SiteSection>
  );
};

// ── Experience & education ─────────────────────────────────────────────────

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
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  ) : (
    <span>{item.organization}</span>
  );
};

const Points = ({ points, className }: { points: string[]; className?: string }) => (
  <ul className={cn("space-y-2 leading-[1.65] text-muted-foreground", className)}>
    {points.map((point) => (
      <li key={point} className="relative pl-4">
        <span aria-hidden className="absolute left-0 top-[0.8em] h-px w-2 bg-muted-foreground" />
        {point}
      </li>
    ))}
  </ul>
);

/** One product: name and context, its headline result, and the rest on demand. */
const ProductRow = ({
  name,
  descriptor,
  points,
}: {
  name: string;
  descriptor?: string;
  points: string[];
}) => {
  const [headline, ...more] = points;
  return (
    <li className="grid gap-2 border-t py-5 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10">
      <div>
        <h4 className="text-[1.0625rem] font-semibold leading-snug">{name}</h4>
        {descriptor && <p className="text-sm text-muted-foreground">{descriptor}</p>}
      </div>
      <div className="min-w-0">
        {headline && <p className="leading-[1.65] text-foreground">{headline}</p>}
        {more.length > 0 && (
          // <details> keeps every point in the page for search engines and screen readers.
          <details className="group mt-2">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground sm:min-h-0 [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Details ({more.length})</span>
              <span className="hidden group-open:inline">Hide details</span>
              <ChevronDown
                aria-hidden
                className="h-4 w-4 transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <Points points={more} className="mt-3" />
          </details>
        )}
      </div>
    </li>
  );
};

const ExperienceEntry = ({ item }: { item: PublicTimeline }) => {
  const groups = groupLines(item.description);
  const intro = groups.filter((g) => !g.name);
  const products = groups.filter((g) => g.name);

  return (
    <li className="space-y-6">
      <header
        className={cn(
          "flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6",
          isCurrent(item) && FEATURED_EDGE,
        )}
      >
        <div>
          <h3 className="text-[1.375rem] font-semibold leading-[1.3] tracking-[-0.01em]">{item.title}</h3>
          <p className="mt-0.5 text-muted-foreground">
            <Organization item={item} />
          </p>
        </div>
        <p className="shrink-0 text-sm tabular-nums text-muted-foreground">{dateRange(item)}</p>
      </header>

      {products.length > 0 ? (
        <>
          {intro.map((g, i) => (
            <p key={i} className="max-w-[68ch] leading-[1.65] text-muted-foreground">
              {g.points.join(" ")}
            </p>
          ))}
          <ul className="border-b">
            {products.map((g) => (
              <ProductRow
                key={g.name}
                name={g.name ?? ""}
                {...(g.descriptor && { descriptor: g.descriptor })}
                points={g.points}
              />
            ))}
          </ul>
        </>
      ) : (
        <Points points={groups.flatMap((g) => g.points)} className="max-w-[68ch]" />
      )}
    </li>
  );
};

export const TimelineSection = ({ eyebrow }: { eyebrow?: string }) => {
  const { data, isLoading, isError } = useTimelinesQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  const items = data?.items ?? [];
  const experience = items.filter(isExperience);
  const education = items.filter((i) => i.kind === "education");

  return (
    <SiteSection id="experience" title="Where I’ve worked" {...(eyebrow && { eyebrow })}>
      {isLoading && <ListSkeleton count={2} />}
      {isError && <SectionError what="the experience timeline" />}
      {experience.length > 0 && (
        <ol className="space-y-16">
          {experience.map((item) => (
            <ExperienceEntry key={item._id} item={item} />
          ))}
        </ol>
      )}
      {education.length > 0 && (
        <div className="mt-16">
          <h3 className="text-[1.375rem] font-semibold leading-[1.3]">Education</h3>
          {/* One line per entry: what, where, when */}
          <ol className="mt-4 border-b">
            {education.map((item) => (
              <li
                key={item._id}
                className="flex flex-col gap-0.5 border-t py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <p>
                  <span className="font-semibold">{item.title}</span>
                  {item.organization && (
                    <span className="text-muted-foreground">
                      {" · "}
                      <Organization item={item} />
                    </span>
                  )}
                </p>
                <p className="shrink-0 text-sm tabular-nums text-muted-foreground">{dateRange(item)}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </SiteSection>
  );
};

// ── Skills (shown inside About) ────────────────────────────────────────────

/** Tiers by self-rated proficiency, each with a plain-language meaning. */
const SKILL_TIERS = [
  { title: "Strongest", note: "Used in production, daily", min: 80 },
  { title: "Comfortable with", note: "Used regularly on real work", min: 70 },
  { title: "Have worked with", note: "Used on past projects", min: 0 },
] as const;

/**
 * One skill as a chip: a small full-colour logo and the name. Brand logos are
 * drawn for light backgrounds, so the logo sits on its own light square
 * inside the chip and stays legible in both themes.
 */
const SkillChip = ({ name, logo }: { name: string; logo?: string | undefined }) => (
  <li className="inline-flex h-10 items-center gap-2 rounded-md border bg-card pl-1.5 pr-3 text-sm">
    {logo ? (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-white">
        <img src={logo} alt="" loading="lazy" width={20} height={20} className="h-5 w-5 object-contain" />
      </span>
    ) : (
      <span aria-hidden className="w-1.5" />
    )}
    <span translate="no">{name}</span>
  </li>
);

const TierRow = ({
  id,
  title,
  note,
  count,
  featured = false,
  children,
}: {
  id?: string;
  title: string;
  note: string;
  count: number;
  featured?: boolean;
  children: ReactNode;
}) => (
  <div id={id} className="grid scroll-mt-24 gap-4 border-t py-6 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
    <div className={cn(featured && "border-l-[3px] border-l-primary pl-3")}>
      <h4 className="font-semibold">
        {title} <span className="font-normal tabular-nums text-muted-foreground">({count})</span>
      </h4>
      <p className="text-sm text-muted-foreground">{note}</p>
    </div>
    <ul className="flex flex-wrap content-start gap-2">{children}</ul>
  </div>
);

export const SkillsBlock = () => {
  const { data, isLoading, isError } = useSkillsQuery();
  const tools = useToolsQuery();
  const skills = data?.items ?? [];
  const tiers = SKILL_TIERS.map((tier, i) => {
    const upper = i === 0 ? Infinity : SKILL_TIERS[i - 1]!.min;
    return { ...tier, items: skills.filter((s) => s.proficiency >= tier.min && s.proficiency < upper) };
  }).filter((t) => t.items.length);
  const toolItems = tools.data?.items ?? [];
  if (!isLoading && !isError && !tiers.length && !toolItems.length) return null;

  const summary = [
    skills.length > 0 && `${skills.length} skill${skills.length === 1 ? "" : "s"}`,
    toolItems.length > 0 && `${toolItems.length} tool${toolItems.length === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div id="skills" className="mt-20 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-[1.375rem] font-semibold leading-[1.3]">Skills &amp; tools</h3>
        {summary && <p className="text-sm tabular-nums text-muted-foreground">{summary}</p>}
      </div>
      {isLoading && <Skeleton className="mt-6 h-40 w-full" />}
      {isError && <SectionError what="skills" />}
      <div className="mt-6 border-b">
        {tiers.map((tier, i) => (
          <TierRow
            key={tier.title}
            title={tier.title}
            note={tier.note}
            count={tier.items.length}
            featured={i === 0}
          >
            {tier.items.map((s) => (
              <SkillChip key={s._id} name={s.title} logo={s.svg?.url} />
            ))}
          </TierRow>
        ))}
        {toolItems.length > 0 && (
          <TierRow id="tools" title="Tooling" note="What I build and ship with" count={toolItems.length}>
            {toolItems.map((t) => (
              <SkillChip key={t._id} name={t.name} logo={t.svg?.url} />
            ))}
          </TierRow>
        )}
      </div>
    </div>
  );
};

// ── Coding practice (one line inside About) ────────────────────────────────

export const CodingLinks = () => {
  const { data } = useCodingPlatformsQuery();
  const platforms = data?.items ?? [];
  if (!platforms.length) return null;
  return (
    <p id="coding" className="scroll-mt-24 leading-[1.65] text-muted-foreground">
      <span className="text-foreground">Practice:</span>{" "}
      {platforms.map((p, i) => {
        const count = /\d[\d,]*\+?/.exec(p.highlight ?? "")?.[0];
        return (
          <span key={p._id}>
            {i > 0 && <span aria-hidden> · </span>}
            <a
              href={p.profileUrl}
              {...external}
              className="inline-flex items-center gap-0.5 underline decoration-border underline-offset-4 transition-colors duration-150 hover:text-foreground hover:decoration-primary"
            >
              {p.name}
              {count && <span className="tabular-nums"> {count}</span>}
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
              <span className="sr-only"> profile (opens in a new tab)</span>
            </a>
          </span>
        );
      })}
    </p>
  );
};
