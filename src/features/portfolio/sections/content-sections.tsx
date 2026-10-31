import { ArrowUpRight, Briefcase, GraduationCap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Section } from "@/shared/components/layout";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Progress, Skeleton } from "@/shared/ui/misc";

import {
  type PublicTimeline,
  useProjectsQuery,
  useSkillsQuery,
  useTimelinesQuery,
  useToolsQuery,
} from "../api";
import { personal } from "../config/personal";

/** Same hover treatment as dashboard cards. */
const interactiveCard = "transition-colors hover:border-primary/50";

const GridSkeleton = ({ count, className }: { count: number; className: string }) => (
  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
    {Array.from({ length: count }, (_, i) => (
      <Skeleton key={i} className={className} />
    ))}
  </div>
);

const SectionError = ({ what }: { what: string }) => (
  <p className="text-sm text-muted-foreground">Couldn&apos;t load {what} right now.</p>
);

const TIMELINE_GROUPS = [
  { kind: "experience", title: "Experience", icon: Briefcase },
  { kind: "education", title: "Education", icon: GraduationCap },
] as const;

const TimelineEntry = ({ item }: { item: PublicTimeline }) => (
  <li className="relative">
    <span className="absolute -left-[37px] top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-background" />
    <p className="text-sm font-medium text-primary">
      {item.timeline.from} – {item.timeline.to || "Present"}
    </p>
    <h4 className="mt-1 text-lg font-semibold leading-snug">{item.title}</h4>
    {item.organization &&
      (item.organizationUrl ? (
        <a
          href={item.organizationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-0.5 inline-flex items-center gap-1 font-medium text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
        >
          {item.organization}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      ) : (
        <p className="mt-0.5 font-medium text-foreground/80">{item.organization}</p>
      ))}
    <p className="mt-2 whitespace-pre-line text-muted-foreground">{item.description}</p>
  </li>
);

/** Experience and education side by side (stacked on phones); a group without entries is hidden. */
export const TimelineSection = () => {
  const { data, isLoading, isError } = useTimelinesQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  const groups = TIMELINE_GROUPS.map((group) => ({
    ...group,
    items: (data?.items ?? []).filter((item) => (item.kind ?? "experience") === group.kind),
  })).filter((group) => group.items.length);

  return (
    <Section id="experience" eyebrow="Journey" title="Experience & education">
      {isLoading && <GridSkeleton count={2} className="h-24" />}
      {isError && <SectionError what="the timeline" />}
      <div className={cn("grid gap-12", groups.length > 1 && "lg:grid-cols-2 lg:gap-16")}>
        {groups.map(({ kind, title, icon: Icon, items }) => (
          <div key={kind}>
            <h3 className="mb-6 flex items-center gap-2.5 text-xl font-semibold">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {title}
            </h3>
            <ol className="relative space-y-8 border-l pl-8">
              {items.map((item) => (
                <TimelineEntry key={item._id} item={item} />
              ))}
            </ol>
          </div>
        ))}
      </div>
    </Section>
  );
};

const PROJECTS_PREVIEW = 6;

export const ProjectsSection = () => {
  const { data, isLoading, isError } = useProjectsQuery();
  const [showAll, setShowAll] = useState(false);
  const projects = data?.items ?? [];
  const visible = showAll ? projects : projects.slice(0, PROJECTS_PREVIEW);

  return (
    <Section
      id="projects"
      eyebrow="Work"
      title="Selected projects"
      description="Things I've designed and built, from idea to deployment."
    >
      {isLoading && <GridSkeleton count={6} className="h-64" />}
      {isError && <SectionError what="projects" />}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((project) => (
          <Link key={project._id} to={`/project/${project.slug}`} className="group">
            <Card className={`h-full overflow-hidden ${interactiveCard}`}>
              <div className="aspect-video overflow-hidden bg-muted">
                {project.projectBanner?.url && (
                  <img
                    src={project.projectBanner.url}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="space-y-2 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{project.title}</h3>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Badge variant="secondary">{project.stack}</Badge>
                  {project.deployed === "Yes" && <Badge variant="success">Live</Badge>}
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
      {projects.length > PROJECTS_PREVIEW && (
        <div className="mt-10 text-center">
          <Button variant="outline" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show fewer projects" : `Show all ${projects.length} projects`}
          </Button>
        </div>
      )}
    </Section>
  );
};

export const SkillsSection = () => {
  const { data, isLoading, isError } = useSkillsQuery();
  return (
    <Section id="skills" eyebrow="Skills" title="What I work with">
      {isLoading && <GridSkeleton count={8} className="h-24" />}
      {isError && <SectionError what="skills" />}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data?.items.map((skill) => (
          <Card key={skill._id} className={`flex items-center gap-4 p-4 ${interactiveCard}`}>
            {skill.svg?.url && (
              <img src={skill.svg.url} alt="" className="h-10 w-10 shrink-0 object-contain" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-medium">{skill.title}</p>
                <span className="text-xs text-muted-foreground">{skill.proficiency}%</span>
              </div>
              <Progress value={skill.proficiency} className="h-1.5" />
            </div>
          </Card>
        ))}
      </div>
    </Section>
  );
};

export const ToolsSection = () => {
  const { data, isLoading, isError } = useToolsQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  return (
    <Section id="tools" eyebrow="Toolbox" title="Tools I use every day">
      {isLoading && <GridSkeleton count={6} className="h-20" />}
      {isError && <SectionError what="tools" />}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {data?.items.map((tool) => (
          <Card
            key={tool._id}
            className={`flex flex-col items-center gap-3 p-5 text-center ${interactiveCard}`}
          >
            {tool.svg?.url && <img src={tool.svg.url} alt="" className="h-10 w-10 object-contain" />}
            <p className="text-sm font-medium">{tool.name}</p>
          </Card>
        ))}
      </div>
    </Section>
  );
};

export const CodingSection = () => (
  <Section id="coding" eyebrow="Practice" title="Coding platforms">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {personal.codingPlatforms.map((platform) => (
        <a
          key={platform.name}
          href={platform.profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group"
        >
          <Card className={`flex h-full flex-col gap-4 p-5 ${interactiveCard}`}>
            <div className="flex items-center gap-3">
              <img src={platform.icon} alt="" className="h-10 w-10 rounded-full border object-cover" />
              <div className="min-w-0">
                <p className="font-semibold">{platform.name}</p>
                <p className="text-xs text-primary">{platform.highlight}</p>
              </div>
              <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">{platform.description}</p>
          </Card>
        </a>
      ))}
    </div>
  </Section>
);
