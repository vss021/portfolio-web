import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";

import { Container } from "@/shared/components/layout";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { env } from "@/shared/config/env";
import { Button } from "@/shared/ui/button";

import { type PublicProject, useProfileQuery, useProjectQuery, useProjectsQuery } from "../api";
import { ProjectGallery } from "../components/project-gallery";
import { categoryOf, isLive, leadOf, splitList } from "../lib/content";
import { useDocumentMeta } from "../lib/site-profile";
import { NotFoundContent } from "./not-found-page";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

/** The status label comes only from the status field, never from free text. */
const Status = ({ project }: { project: PublicProject }) =>
  isLive(project) ? (
    <span className="inline-flex items-center gap-1.5 text-ok">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      Live
    </span>
  ) : (
    <span className="text-muted-foreground">Not deployed</span>
  );

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 border-t py-3 first:border-t-0">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 text-sm">{children}</dd>
  </div>
);

/** Previous / next in the order the portfolio lists them, so a reader can keep going. */
const useNeighbours = (slug: string) => {
  const { data } = useProjectsQuery();
  const items = data?.items ?? [];
  const i = items.findIndex((p) => p.slug === slug);
  return i < 0 ? {} : { prev: items[i - 1], next: items[i + 1] };
};

const linkClass =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground";

/** "/project/:slug": a case study built only from fields that exist; empty parts don't render. */
export const ProjectPage = () => {
  const { slug = "" } = useParams();
  const { data: project, isLoading, isError, error, refetch } = useProjectQuery(slug);
  const { data: profile } = useProfileQuery(undefined, { skip: !env.portfolioKey });
  const { prev, next } = useNeighbours(slug);
  useDocumentMeta(profile, project && { title: project.title, description: leadOf(project.description) });
  // Only a 404 means "no such project"; anything else is a temporary failure worth retrying.
  const notFound =
    isError && typeof error === "object" && error !== null && "status" in error && error.status === 404;

  if (isLoading) return <LoadingState className="min-h-screen" />;
  if (isError && !notFound) {
    return (
      <Container className="py-10">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Container>
    );
  }
  if (!project) {
    return (
      <NotFoundContent
        title="This project doesn’t exist"
        description="It may have been unpublished or renamed."
        path={`/project/${slug}`}
      />
    );
  }

  const technologies = splitList(project.technologies);
  // Cover first, then the extra banners, then the gallery: one browsable slideshow.
  const images = [
    ...(project.projectBanner?.url ? [{ url: project.projectBanner.url }] : []),
    ...(project.banners ?? []),
    ...(project.gallery ?? []),
  ];
  // The first paragraph (or line) is the lead under the title; the rest is "About this project".
  const paragraphs = project.description.split(/\n{2,}/);
  const lines = project.description.split("\n");
  const [lead, body] =
    paragraphs.length > 1
      ? [paragraphs[0], paragraphs.slice(1).join("\n\n")]
      : [lines[0], lines.slice(1).join("\n").trim()];

  return (
    <article className="py-8 sm:py-12">
      <Container>
        <nav aria-label="Projects" className="mb-8 flex items-center justify-between gap-4">
          <Link to="/#projects" className={linkClass}>
            <ArrowLeft aria-hidden className="h-4 w-4" /> All work
          </Link>
          {next && (
            <Link to={`/project/${next.slug}`} className={`${linkClass} min-w-0`}>
              <span className="truncate">
                <span className="hidden sm:inline">Next: </span>
                {next.title}
              </span>
              <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </nav>

        <header className="max-w-[60ch] space-y-3">
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{categoryOf(project)}</span>
            <span aria-hidden>·</span>
            <Status project={project} />
          </p>
          <h1 className="text-[clamp(1.875rem,1.4rem+1.6vw,2.375rem)] font-semibold leading-[1.15] tracking-[-0.02em]">
            {project.title}
          </h1>
          {lead && <p className="text-lg leading-relaxed text-muted-foreground">{lead}</p>}
        </header>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
          <ProjectGallery images={images} title={project.title} />

          {/* Key facts: the second place the site's request/response motif appears */}
          <aside aria-labelledby="facts-title" className="rounded-surface border bg-card">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-3 font-code text-[0.8125rem]">
              <h2
                id="facts-title"
                className="shrink-0 whitespace-nowrap font-medium uppercase tracking-[0.08em] text-muted-foreground"
              >
                Key facts
              </h2>
              <span aria-hidden className="truncate text-muted-foreground">
                GET /project/{project.slug}
              </span>
            </div>
            <dl className="px-5 py-2">
              <Fact label="Status">
                <Status project={project} />
              </Fact>
              <Fact label="Type">{categoryOf(project)}</Fact>
              {technologies.length > 0 && (
                <Fact label="Stack">
                  <ul className="flex flex-wrap gap-1.5 font-code text-[0.8125rem]">
                    {technologies.map((tech) => (
                      <li key={tech} translate="no" className="rounded-md border px-2 py-0.5">
                        {tech}
                      </li>
                    ))}
                  </ul>
                </Fact>
              )}
            </dl>
            <div className="grid gap-2 border-t p-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {project.projectLink && (
                <Button asChild>
                  <a href={project.projectLink} {...external}>
                    View live site <ArrowUpRight aria-hidden />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" className={project.projectLink ? undefined : "sm:col-span-2"}>
                <a href={project.gitRepoLink} {...external}>
                  Source code <ArrowUpRight aria-hidden />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </Button>
            </div>
          </aside>
        </div>

        {body && (
          <section aria-labelledby="about-project" className="mt-14 max-w-[720px] space-y-4">
            <h2 id="about-project" className="text-[1.375rem] font-semibold leading-[1.3]">
              About this project
            </h2>
            <p className="whitespace-pre-line leading-[1.65] text-muted-foreground">{body}</p>
          </section>
        )}

        {(prev || next) && (
          <nav aria-label="More projects" className="mt-16 grid gap-4 border-t pt-6 sm:grid-cols-2">
            {prev ? (
              <Link to={`/project/${prev.slug}`} className="group grid gap-1">
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <ArrowLeft aria-hidden className="h-4 w-4" /> Previous project
                </span>
                <span className="font-semibold group-hover:text-primary">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/project/${next.slug}`} className="group grid gap-1 sm:text-right">
                <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground sm:justify-end">
                  Next project <ArrowRight aria-hidden className="h-4 w-4" />
                </span>
                <span className="font-semibold group-hover:text-primary">{next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </Container>
    </article>
  );
};
