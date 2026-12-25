import { ArrowRight, ChevronDown, KeyRound } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import { CopyField } from "@/shared/components/copy-field";
import { PageHeader } from "@/shared/components/page-header";
import { Panel } from "@/shared/components/panel";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { useTenantKeysQuery } from "../api";
import { CodeBlock } from "../components/code-block";
import {
  contactSnippet,
  type Endpoint,
  ENDPOINTS,
  ERRORS,
  type Field,
  MESSAGE_FIELDS,
  publicApiBase,
  quickStart,
} from "../integration/guide-content";

const SECTIONS = [
  { id: "start", title: "Before you start" },
  { id: "first-request", title: "Make your first request" },
  { id: "content", title: "Read your content" },
  { id: "contact-form", title: "Add a contact form" },
  { id: "errors", title: "Fix common errors" },
  { id: "limits", title: "Limits and caching" },
  { id: "go-live", title: "Go-live checklist" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const Code = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-muted px-1.5 py-0.5 font-code text-xs [overflow-wrap:anywhere]">
    {children}
  </code>
);

const Section = ({
  id,
  description,
  children,
}: {
  id: SectionId;
  description?: ReactNode;
  children: ReactNode;
}) => (
  <div id={id} className="min-w-0 scroll-mt-4">
    <Panel title={SECTIONS.find((s) => s.id === id)!.title} description={description}>
      <div className="grid min-w-0 gap-5 text-sm">{children}</div>
    </Panel>
  </div>
);

const Fields = ({ fields, optionalLabel }: { fields: Field[]; optionalLabel: string }) => (
  <dl className="divide-y rounded-md border">
    {fields.map((f) => (
      <div
        key={f.name}
        className="grid gap-1 px-3 py-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
      >
        <dt className="min-w-0">
          <span className="font-code text-xs font-medium [overflow-wrap:anywhere]">{f.name}</span>
          <span className="block font-code text-xs text-muted-foreground">
            {f.type}
            {f.optional && ` · ${optionalLabel}`}
          </span>
        </dt>
        <dd className="text-muted-foreground">{f.note}</dd>
      </div>
    ))}
  </dl>
);

const EndpointDetails = ({ endpoint: e }: { endpoint: Endpoint }) => (
  <details className="group rounded-md border">
    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-md px-3 py-3 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
      <Badge variant="muted">GET</Badge>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{e.title}</span>
        <code className="block font-code text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {e.path}
        </code>
      </span>
      <ChevronDown
        aria-hidden
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
      />
    </summary>
    <div className="grid min-w-0 gap-4 border-t p-3">
      <p className="text-muted-foreground">{e.description}</p>
      <Fields fields={e.fields} optionalLabel="may be missing" />
      {e.sort && (
        <p className="leading-relaxed text-muted-foreground">
          <Code>sort</Code> accepts {e.sort.join(", ")}. <Code>q</Code> searches {e.search}.
        </p>
      )}
      <CodeBlock label={`${e.title} example response`} code={JSON.stringify(e.example, null, 2)} />
    </div>
  </details>
);

/** Is there a key to integrate with yet? Creating and rotating stay on Site connection. */
const KeyNotice = () => {
  const { data: keys, isLoading } = useTenantKeysQuery();
  if (isLoading || !keys) return null;
  const active = keys.find((k) => k.status === "active");
  const text = !active
    ? "You don’t have a key yet. Create one first: your site can’t load anything without it."
    : active.lastUsedAt
      ? "Your key is active and your site has used it."
      : "Your key is active, but no site has used it yet.";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/30 p-3">
      <p className="flex min-w-0 items-center gap-2.5">
        <KeyRound aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
        {text}
      </p>
      <Button asChild size="sm" variant={active ? "outline" : "default"}>
        <Link to="/dashboard/site-connection">
          {active ? "Manage key" : "Create a key"} <ArrowRight />
        </Link>
      </Button>
    </div>
  );
};

/** Client Admin: how to build a site on the workspace's public API, start to finish. */
export const IntegrationGuidePage = () => {
  const base = publicApiBase();
  const snippets = quickStart(base);

  // The page loads after the router has already handled the #section in the URL.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Integration guide"
        description="Show your published content on your own website. Share this page’s steps with whoever builds your site."
        actions={
          <Button asChild variant="outline">
            <Link to="/dashboard/site-connection">
              <KeyRound /> Site connection
            </Link>
          </Button>
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_14rem]">
        <nav
          aria-label="On this page"
          className="rounded-lg border bg-card p-3 xl:sticky xl:top-20 xl:order-last"
        >
          <p className="px-2 pb-1 text-sm font-medium">On this page</p>
          <ol className="grid sm:grid-cols-2 xl:grid-cols-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-6">
          <Section
            id="start"
            description="Your site asks our API for your content and sends your key with every request."
          >
            <KeyNotice />
            <CopyField label="API address" value={base} />
            <ol className="grid list-decimal gap-3 pl-5 leading-relaxed marker:text-muted-foreground">
              <li>
                Create your key on{" "}
                <Link to="/dashboard/site-connection" className="font-medium underline underline-offset-4">
                  Site connection
                </Link>{" "}
                and store it: the full key is shown only once.
              </li>
              <li>
                Add your site’s address to <strong className="font-medium">Allowed sites</strong>. While
                you’re building, add your local address too, such as <Code>http://localhost:5173</Code>.
              </li>
              <li>Publish some content. Drafts are never sent to your site.</li>
            </ol>
            <p className="leading-relaxed text-muted-foreground">
              The key is public by design: anyone can read it in your site’s code. It can only read what
              you’ve published and send you messages, so never publish anything private.
            </p>
          </Section>

          <Section
            id="first-request"
            description={
              <>
                Send your key in the <Code>X-Portfolio-Key</Code> header. Never put it in the URL.
              </>
            }
          >
            <Tabs defaultValue={snippets[0]!.id}>
              <TabsList className="h-auto max-w-full flex-wrap justify-start">
                {snippets.map((s) => (
                  <TabsTrigger key={s.id} value={s.id}>
                    {s.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {snippets.map((s) => (
                <TabsContent key={s.id} value={s.id} className="grid min-w-0 gap-3">
                  <p className="leading-relaxed text-muted-foreground">
                    {s.envName && (
                      <>
                        Put your key in the environment variable <Code>{s.envName}</Code>.{" "}
                      </>
                    )}
                    {s.note}
                  </p>
                  <CodeBlock label={`${s.label} example`} code={s.code} />
                </TabsContent>
              ))}
            </Tabs>
            <p className="leading-relaxed text-muted-foreground">
              Don’t send cookies: with <Code>credentials: &quot;include&quot;</Code> the browser blocks the
              response.
            </p>
          </Section>

          <Section
            id="content"
            description="Each address returns published items only, in the order you set in the dashboard."
          >
            <p className="leading-relaxed text-muted-foreground">
              Responses are JSON with your content in <Code>data</Code>. Lists also have <Code>meta</Code>{" "}
              with <Code>page</Code>, <Code>total</Code> and <Code>hasNextPage</Code>. Open an item to see its
              fields.
            </p>
            <div className="grid gap-3">
              {ENDPOINTS.map((e) => (
                <EndpointDetails key={e.id} endpoint={e} />
              ))}
            </div>
            <div className="grid gap-2">
              <h3 className="font-medium">Options for lists</h3>
              <ul className="grid list-disc gap-1.5 pl-5 leading-relaxed text-muted-foreground marker:text-muted-foreground">
                <li>
                  <Code>limit</Code>: items per page, 1 to 100. You get 100 if you leave it out.
                </li>
                <li>
                  <Code>page</Code>: starts at 1.
                </li>
                <li>
                  <Code>sort</Code>: a field name; put <Code>-</Code> in front for the reverse order.
                </li>
                <li>
                  <Code>q</Code>: search text, up to 100 characters.
                </li>
              </ul>
              <CodeBlock
                label="List options example"
                code={`${base}/portfolio/projects?limit=6&sort=-createdAt`}
              />
            </div>
          </Section>

          <Section
            id="contact-form"
            description={
              <>
                Messages sent to <Code>POST /contact-messages</Code> arrive on your{" "}
                <Link to="/dashboard/messages" className="underline underline-offset-4">
                  Messages
                </Link>{" "}
                page.
              </>
            }
          >
            <Fields fields={MESSAGE_FIELDS} optionalLabel="optional" />
            <CodeBlock label="Contact form example" code={contactSnippet(base)} />
            <p className="leading-relaxed text-muted-foreground">
              Show the form only when the profile’s <Code>contactFormEnabled</Code> is true. Each visitor can
              send 5 messages an hour.
            </p>
          </Section>

          <Section
            id="errors"
            description={
              <>
                Errors have a <Code>code</Code> to check in your site and a <Code>message</Code> you can read.
              </>
            }
          >
            <dl className="divide-y rounded-md border">
              {ERRORS.map((e) => (
                <div
                  key={e.code}
                  className="grid gap-1 px-3 py-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-4"
                >
                  <dt className="font-code text-xs font-medium">
                    {e.status} {e.code}
                  </dt>
                  <dd>
                    {e.meaning} <span className="text-muted-foreground">{e.fix}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="leading-relaxed text-muted-foreground">
              Asking for help? Include the <Code>requestId</Code> from the error: it lets the platform team
              find your request.
            </p>
          </Section>

          <Section id="limits">
            <ul className="grid list-disc gap-2 pl-5 leading-relaxed marker:text-muted-foreground">
              <li>
                <strong className="font-medium">Changes take a few minutes to appear.</strong> Browsers keep
                responses for 1 minute and can show the older copy for up to 5 more while they refresh.
              </li>
              <li>
                <strong className="font-medium">300 requests per 15 minutes</strong> from one IP address. A
                site rendered on a server shares one address between all visitors, so cache there.
              </li>
              <li>
                <strong className="font-medium">600 requests per minute</strong> for your key, from everyone
                together.
              </li>
              <li>
                <strong className="font-medium">24 hours to switch keys.</strong> After you rotate, the old
                key keeps working for a day.
              </li>
            </ul>
          </Section>

          <Section id="go-live">
            <ol className="grid list-decimal gap-3 pl-5 leading-relaxed marker:text-muted-foreground">
              <li>
                Set the key as an environment variable on your host, then rebuild with the build cache
                cleared.
              </li>
              <li>
                Check that <strong className="font-medium">Allowed sites</strong> has every address your site
                uses, with and without <Code>www</Code>. Remove local addresses you no longer need.
              </li>
              <li>Open the live site and check that your content loads.</li>
              <li>Send yourself a test message, and find it on the Messages page.</li>
              <li>
                Go back to{" "}
                <Link to="/dashboard/site-connection" className="font-medium underline underline-offset-4">
                  Site connection
                </Link>
                : “Last used by your site” updates within a few minutes.
              </li>
            </ol>
          </Section>
        </div>
      </div>
    </div>
  );
};
