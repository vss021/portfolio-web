import { useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/misc";

import { useProjectsQuery, useSkillsQuery, useTimelinesQuery, useToolsQuery } from "../api";
import { personal } from "../config/personal";
import { SectionTitle } from "./section-title";

const GridSkeleton = ({ count = 6, className = "h-40" }: { count?: number; className?: string }) => (
  <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
    {Array.from({ length: count }, (_, i) => (
      <Skeleton key={i} className={className} />
    ))}
  </div>
);

const SectionError = ({ what }: { what: string }) => (
  <p className="text-center text-sm text-muted-foreground">Couldn&apos;t load {what} right now.</p>
);

export const TimelineSection = () => {
  const { data, isLoading, isError } = useTimelinesQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  return (
    <section id="timeline" aria-label="Timeline" className="mx-auto w-full max-w-screen-lg">
      <SectionTitle>TIMELINE</SectionTitle>
      {isLoading && <GridSkeleton count={3} className="h-20" />}
      {isError && <SectionError what="the timeline" />}
      <ol className="relative border-l border-gray-700">
        {data?.items.map((item) => (
          <li key={item._id} className="mb-10 ml-6">
            <span className="absolute -left-3 flex h-6 w-6 items-center justify-center rounded-full bg-blue-900 ring-8 ring-background" />
            <h3 className="mb-1 text-xl font-semibold">{item.title}</h3>
            <time className="mb-2 block text-sm text-muted-foreground">
              {item.timeline.from} – {item.timeline.to ?? "Present"}
            </time>
            <p className="text-muted-foreground">{item.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
};

export const SkillsSection = () => {
  const { data, isLoading, isError } = useSkillsQuery();
  return (
    <section id="skills" aria-label="Skills" className="w-full">
      <SectionTitle>SKILLS</SectionTitle>
      {isLoading && <GridSkeleton count={10} className="h-32" />}
      {isError && <SectionError what="skills" />}
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {data?.items.map((skill) => (
          <Card
            key={skill._id}
            className="flex flex-col items-center justify-center gap-3 p-6 transition-transform hover:scale-105 hover:border-blue-500"
          >
            {skill.svg?.url && (
              <img src={skill.svg.url} alt="" className="h-16 w-auto object-contain sm:h-20" />
            )}
            <p className="text-center text-sm font-medium sm:text-base">{skill.title}</p>
          </Card>
        ))}
      </div>
    </section>
  );
};

const PROJECTS_PREVIEW = 9;

export const ProjectsSection = () => {
  const { data, isLoading, isError } = useProjectsQuery();
  const [showAll, setShowAll] = useState(false);
  const projects = data?.items ?? [];
  const visible = showAll ? projects : projects.slice(0, PROJECTS_PREVIEW);

  return (
    <section id="projects" aria-label="Projects" className="w-full">
      <SectionTitle subtitle="Each project is a step towards mastering the craft.">MY PROJECTS</SectionTitle>
      {isLoading && <GridSkeleton />}
      {isError && <SectionError what="projects" />}
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((project) => (
          <Link
            key={project._id}
            to={`/project/${project.slug}`}
            className="group relative block overflow-hidden rounded-lg shadow-md transition-shadow hover:shadow-lg"
          >
            <img
              src={project.projectBanner?.url}
              alt=""
              className="h-48 w-full object-cover transition-transform group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/50" />
            <p className="absolute bottom-2 left-3 text-lg font-semibold text-white">{project.title}</p>
          </Link>
        ))}
      </div>
      {projects.length > PROJECTS_PREVIEW && (
        <div className="my-9 text-center">
          <Button className="w-52" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show less" : "Show more"}
          </Button>
        </div>
      )}
    </section>
  );
};

export const ToolsSection = () => {
  const { data, isLoading, isError } = useToolsQuery();
  if (!isLoading && !isError && !data?.items.length) return null;

  return (
    <section id="tools" aria-label="Tools and technologies" className="w-full">
      <SectionTitle subtitle="Tools I build with every day.">TOOLS</SectionTitle>
      {isLoading && <GridSkeleton count={5} className="h-32" />}
      {isError && <SectionError what="tools" />}
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {data?.items.map((tool) => (
          <Card
            key={tool._id}
            className="flex flex-col items-center justify-center gap-4 p-6 transition-transform hover:scale-105 hover:border-blue-500"
          >
            {tool.svg?.url && <img src={tool.svg.url} alt="" className="h-16 w-auto sm:h-20" />}
            <p className="text-center font-semibold">{tool.name}</p>
          </Card>
        ))}
      </div>
    </section>
  );
};

export const CodingSection = () => (
  <section id="coding" aria-label="Coding platforms" className="w-full">
    <SectionTitle subtitle="Where I sharpen my problem-solving skills.">CODING</SectionTitle>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {personal.codingPlatforms.map((platform) => (
        <Card
          key={platform.name}
          className="flex flex-col items-center gap-4 p-7 transition-transform hover:scale-105 hover:border-blue-500"
        >
          <a
            href={platform.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2"
          >
            <img
              src={platform.icon}
              alt=""
              className="h-16 w-16 rounded-full border object-cover sm:h-20 sm:w-20"
            />
            <span className="text-lg font-semibold">{platform.name}</span>
            <span className="text-sm text-muted-foreground">{platform.highlight}</span>
          </a>
          <p className="text-center text-sm text-muted-foreground">{platform.description}</p>
        </Card>
      ))}
    </div>
  </section>
);
