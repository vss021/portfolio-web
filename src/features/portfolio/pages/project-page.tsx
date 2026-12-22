import { ArrowLeft, CheckCircle2, ExternalLink, Github, Layers, Rocket } from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { EmptyState, LoadingState } from "@/shared/components/states";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

import { useProjectQuery } from "../api";
import { ProjectGallery } from "../components/project-gallery";

/** "/project/:slug": one published project, laid out like a product page. */
export const ProjectPage = () => {
  const { slug = "" } = useParams();
  const { data: project, isLoading, isError } = useProjectQuery(slug);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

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
  // The banner leads the gallery, so every uploaded image is browsable in one place.
  const images = [
    ...(project.projectBanner?.url ? [{ url: project.projectBanner.url }] : []),
    ...(project.gallery ?? []),
  ];
  // The first paragraph (or line) is the lead under the title; the rest goes in "About this project",
  // so no text is shown twice.
  const paragraphs = project.description.split(/\n{2,}/);
  const lines = project.description.split("\n");
  const [lead, body] =
    paragraphs.length > 1
      ? [paragraphs[0], paragraphs.slice(1).join("\n\n")]
      : [lines[0], lines.slice(1).join("\n").trim()];
  const live = project.deployed === "Yes";

  return (
    <article className="py-10 sm:py-14">
      <Container>
        <Button asChild variant="ghost" className="-ml-3 mb-8">
          <Link to="/#projects">
            <ArrowLeft /> Back to projects
          </Link>
        </Button>

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
          {/* Right on desktop: summary, sticky while the media column scrolls. First in the
              markup so phones and screen readers get the title (h1) before the images. */}
          <aside className="space-y-8 lg:sticky lg:top-24 lg:order-last lg:self-start">
            <header className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="gap-1.5">
                  <Layers className="h-3.5 w-3.5" /> {project.stack}
                </Badge>
                <Badge variant={live ? "success" : "muted"} className="gap-1.5">
                  <Rocket className="h-3.5 w-3.5" /> {live ? "Live" : "Not deployed"}
                </Badge>
              </div>
              <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">{project.title}</h1>
              <p className="text-lg leading-relaxed text-muted-foreground">{lead}</p>
            </header>

            {technologies.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Built with
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {technologies.map((tech) => (
                    <li key={tech} className="flex items-center gap-3 font-medium">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
                      {tech}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {project.projectLink && (
                <Button asChild size="lg" className="h-12">
                  <a href={project.projectLink} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> View live site
                  </a>
                </Button>
              )}
              <Button
                asChild
                size="lg"
                variant="outline"
                className={project.projectLink ? "h-12" : "h-12 sm:col-span-2"}
              >
                <a href={project.gitRepoLink} target="_blank" rel="noopener noreferrer">
                  <Github /> Source code
                </a>
              </Button>
            </div>
          </aside>

          {/* Left on desktop: media, then the long description */}
          <div className="space-y-12">
            <ProjectGallery images={images} title={project.title} />

            {body && (
              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">About this project</h2>
                <p className="max-w-prose whitespace-pre-line text-lg leading-relaxed text-muted-foreground">
                  {body}
                </p>
              </section>
            )}
          </div>
        </div>
      </Container>
    </article>
  );
};
