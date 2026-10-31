import { ArrowLeft, ExternalLink, Github } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { EmptyState, LoadingState } from "@/shared/components/states";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

import { useProjectQuery } from "../api";
import { ProjectGallery } from "../components/project-gallery";

/** "/project/:slug": one published project. */
export const ProjectPage = () => {
  const { slug = "" } = useParams();
  const { data: project, isLoading, isError } = useProjectQuery(slug);

  if (isLoading) return <LoadingState className="min-h-[60vh]" />;
  if (isError || !project) {
    return (
      <EmptyState
        className="m-8"
        title="Project not found"
        description="It may have been unpublished or renamed."
        action={
          <Button asChild variant="outline">
            <Link to="/">Back to portfolio</Link>
          </Button>
        }
      />
    );
  }

  const technologies = project.technologies
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link to="/#projects">
          <ArrowLeft /> Back to portfolio
        </Link>
      </Button>

      <header className="space-y-4">
        <h1 className="text-3xl font-bold sm:text-4xl">{project.title}</h1>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">{project.stack}</Badge>
          <Badge variant={project.deployed === "Yes" ? "success" : "muted"}>
            {project.deployed === "Yes" ? "Live" : "Not deployed"}
          </Badge>
        </div>
      </header>

      {project.projectBanner?.url && (
        <img src={project.projectBanner.url} alt="" className="w-full rounded-lg border object-cover" />
      )}

      <ProjectGallery images={project.gallery ?? []} title={project.title} />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">About this project</h2>
        <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{project.description}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Technologies</h2>
        <div className="flex flex-wrap gap-2">
          {technologies.map((tech) => (
            <Badge key={tech} variant="outline">
              {tech}
            </Badge>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <a href={project.gitRepoLink} target="_blank" rel="noopener noreferrer">
            <Github /> Source code
          </a>
        </Button>
        {project.projectLink && (
          <Button asChild variant="outline">
            <a href={project.projectLink} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Live site
            </a>
          </Button>
        )}
      </div>
    </article>
  );
};
