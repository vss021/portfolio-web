import type { ReactNode } from "react";

import { type PublicProfile, useSkillsQuery, useTimelinesQuery } from "../api";
import { personal } from "../config/personal";

/** One JSON line: `"key": value,` with keys in ink and values in the muted tone. */
const JsonLine = ({ name, children, last }: { name: string; children: ReactNode; last?: boolean }) => (
  <div className="pl-5">
    <span className="text-foreground">&quot;{name}&quot;</span>
    <span className="text-muted-foreground">: </span>
    {children}
    {!last && <span className="text-muted-foreground">,</span>}
  </div>
);
const JsonString = ({ value }: { value: string }) => (
  <span className="text-muted-foreground">&quot;{value}&quot;</span>
);

/**
 * The profile as the API response this page is actually built from
 * (GET /public/portfolio/profile), filled with live data. Decorative for
 * screen readers, which get the same facts from the surrounding text.
 */
export const ProfileResponse = ({ profile }: { profile: PublicProfile }) => {
  const { data: skills } = useSkillsQuery();
  const { data: timelines } = useTimelinesQuery();
  const stack = (skills?.items ?? []).slice(0, 4).map((s) => s.title);
  const current = (timelines?.items ?? []).find(
    (t) => (t.kind ?? "experience") === "experience" && /present/i.test(t.timeline.to ?? ""),
  );
  const role = profile.titles?.[0] ?? personal.typewriterWords[0];

  return (
    <figure
      aria-hidden
      className="overflow-hidden rounded-lg border border-l-[3px] border-l-primary bg-card font-code text-[0.8125rem] leading-6 sm:text-sm"
    >
      <figcaption className="flex items-center justify-between gap-3 border-b px-4 py-2.5 text-muted-foreground">
        <span className="truncate">
          <span className="font-medium text-foreground">GET</span> /api/v1/public/portfolio/profile
        </span>
        <span className="shrink-0 text-primary">200 OK</span>
      </figcaption>
      <pre className="overflow-x-auto px-4 py-4">
        <code>
          <span className="text-muted-foreground">{"{"}</span>
          <JsonLine name="name">
            <JsonString value={profile.fullName} />
          </JsonLine>
          <JsonLine name="role">
            <JsonString value={role} />
          </JsonLine>
          {current?.organization && (
            <JsonLine name="company">
              <JsonString value={current.organization.split(",")[0] ?? current.organization} />
            </JsonLine>
          )}
          <JsonLine name="location">
            <JsonString value={personal.location} />
          </JsonLine>
          {stack.length > 0 && (
            <JsonLine name="stack">
              <span className="text-muted-foreground">[</span>
              {/* One item per line, as pretty-printed JSON, so it never overflows the panel */}
              {stack.map((s, i) => (
                <div key={s} className="pl-5">
                  <JsonString value={s} />
                  {i < stack.length - 1 && <span className="text-muted-foreground">,</span>}
                </div>
              ))}
              <span className="text-muted-foreground">]</span>
            </JsonLine>
          )}
          <JsonLine name="openToWork" last>
            <span className="text-primary">{String(personal.openToWork)}</span>
          </JsonLine>
          <span className="text-muted-foreground">{"}"}</span>
        </code>
      </pre>
    </figure>
  );
};
