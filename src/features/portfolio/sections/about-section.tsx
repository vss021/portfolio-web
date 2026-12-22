import {
  type PublicProfile,
  type PublicTimeline,
  useCodingPlatformsQuery,
  useProjectsQuery,
  useTimelinesQuery,
} from "../api";
import { ProfileResponse } from "../components/profile-response";
import { SiteSection } from "../components/site-section";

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
  const months = items
    .filter((t) => (t.kind ?? "experience") === "experience")
    .reduce((sum, t) => {
      const from = toMonth(t.timeline.from, false);
      const to = toMonth(t.timeline.to, true);
      return from !== null && to !== null && to >= from ? sum + (to - from + 1) : sum;
    }, 0);
  const halfYears = Math.floor(months / 6) / 2;
  return halfYears > 0 ? `${halfYears}+` : null;
};

/** Recruiter-facing facts, derived only from real portfolio data; empty ones are hidden. */
const useFacts = () => {
  const { data: timelines } = useTimelinesQuery();
  const { data: projects } = useProjectsQuery();
  const { data: platforms } = useCodingPlatformsQuery();
  const solved = (platforms?.items ?? []).reduce(
    // "700+ problems solved" → 700; platforms without a number add nothing.
    (sum, p) => sum + (Number(/\d+/.exec(p.highlight ?? "")?.[0]) || 0),
    0,
  );
  const hundreds = Math.floor(solved / 100) * 100;

  return [
    { label: "Experience", value: experienceYears(timelines?.items ?? []), unit: "years" },
    {
      label: "Personal projects",
      value: projects?.items.length ? String(projects.items.length) : null,
      unit: "",
    },
    { label: "Problems solved", value: hundreds ? `${hundreds.toLocaleString("en-IN")}+` : null, unit: "" },
  ].filter((f): f is { label: string; value: string; unit: string } => Boolean(f.value));
};

export const AboutSection = ({ profile }: { profile?: PublicProfile | undefined }) => {
  const paragraphs = (profile?.aboutMe ?? "").split(/\n{2,}/).filter(Boolean);
  const facts = useFacts();

  return (
    <SiteSection
      id="about"
      title="About"
      intro="Backend work on real products: what I build, how I like to work, and what I'm looking for next."
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="max-w-[65ch] space-y-5 text-lg leading-[1.7] lg:col-span-7">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? "text-foreground" : "text-muted-foreground"}>
                {p}
              </p>
            ))
          ) : (
            <p className="text-muted-foreground">
              The about text appears here once it is added in the dashboard.
            </p>
          )}
        </div>

        {/* At a glance: the live profile response, then the numbers */}
        <aside aria-label="At a glance" className="space-y-8 lg:col-span-5">
          {profile && <ProfileResponse profile={profile} />}
          {facts.length > 0 && (
            <dl className="grid grid-cols-3 gap-6 border-t pt-6">
              {facts.map(({ label, value, unit }) => (
                <div key={label} className="flex flex-col">
                  <dt className="order-last text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
                    {value}
                    {unit && <span className="ml-1 text-base font-normal text-muted-foreground">{unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
      </div>
    </SiteSection>
  );
};
