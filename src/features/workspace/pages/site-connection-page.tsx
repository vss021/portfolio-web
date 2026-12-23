import { AlertTriangle, Check, Copy, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { CopyField } from "@/shared/components/copy-field";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { DetailList, Panel, PanelEmpty, TableFrame } from "@/shared/components/panel";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { TagInput } from "@/shared/components/tag-input";
import { env } from "@/shared/config/env";
import { unsavedChanges } from "@/shared/hooks/unsaved-changes";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { copyToClipboard } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table";

import {
  type TenantKeyMeta,
  useRevokeRotatedKeyMutation,
  useRotateOwnKeyMutation,
  useTenantKeysQuery,
  useUpdateKeyOriginsMutation,
} from "../api";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

const ENV_NAME = "VITE_PUBLIC_PORTFOLIO_KEY";
const HISTORY_PREVIEW = 5;
const masked = (keyId: string) => `pk_${keyId}_••••••••`;
const stillValid = (k: TenantKeyMeta) =>
  k.status === "rotated" && !!k.expiresAt && new Date(k.expiresAt).getTime() > Date.now();

/** The public API base your site calls (absolute, even when the dashboard uses a dev proxy path). */
const publicApiBase = (): string => {
  try {
    return new URL(`${env.apiUrl}/public`, window.location.origin).href.replace(/\/$/, "");
  } catch {
    return `${env.apiUrl}/public`;
  }
};

const PUBLIC_ENDPOINTS: [method: string, path: string, what: string][] = [
  ["GET", "/portfolio/profile", "Name, titles, about, links, contact details you chose to show"],
  ["GET", "/portfolio/projects", "Published projects, in your order"],
  ["GET", "/portfolio/projects/:slug", "One project, with its gallery"],
  ["GET", "/portfolio/skills", "Published skills"],
  ["GET", "/portfolio/timelines", "Experience and education"],
  ["GET", "/portfolio/software-applications", "Tools and technologies"],
  ["GET", "/portfolio/coding-platforms", "Coding platform profiles"],
  ["POST", "/contact-messages", "Sends a visitor's message to your inbox"],
];

/** Accepts what people paste (a page URL, a trailing slash) and keeps only the origin. */
const toOrigin = (value: string): string | null => {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
};

const KeyStatus = ({ k }: { k: TenantKeyMeta }) => {
  if (k.status === "active") return <Badge variant="success">Active</Badge>;
  if (k.status === "revoked") return <Badge variant="muted">Revoked</Badge>;
  return stillValid(k) ? <Badge variant="warning">Rotated</Badge> : <Badge variant="muted">Expired</Badge>;
};

/**
 * Two steps: confirm, then show the new key once. While the key is on screen,
 * Esc, outside clicks and the close button do nothing: only "I've copied it"
 * closes it, so a stray keypress can't lose a key that is never shown again.
 */
const RotateDialog = ({
  open,
  hasActive,
  onClose,
}: {
  open: boolean;
  hasActive: boolean;
  onClose: () => void;
}) => {
  const [rotate, { isLoading, data, reset }] = useRotateOwnKeyMutation();
  const [reason, setReason] = useState("");
  const close = () => {
    reset();
    setReason("");
    onClose();
  };

  const submit = async () => {
    try {
      await rotate(reason.trim() ? { reason: reason.trim() } : {}).unwrap();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !data) close();
      }}
    >
      <DialogContent
        hideClose={Boolean(data)}
        onEscapeKeyDown={(e) => data && e.preventDefault()}
        onInteractOutside={(e) => data && e.preventDefault()}
      >
        {data ? (
          <>
            <DialogHeader>
              <DialogTitle>Copy your new key now</DialogTitle>
              <DialogDescription>
                For your security it isn&apos;t stored, so this is the only time you&apos;ll see it.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <CopyField label="Publishable key" value={data.token} secret />
              <CopyField label="As an environment variable" value={`${ENV_NAME}=${data.token}`} />
              {hasActive && (
                <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  <AlertTriangle
                    aria-hidden
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                  />
                  Your previous key keeps working for 24 hours. Update your site and redeploy before then.
                  Your allowed sites carry over to the new key.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button onClick={close}>I&apos;ve copied it</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{hasActive ? "Rotate your key?" : "Create a key?"}</DialogTitle>
              <DialogDescription>
                {hasActive
                  ? "A new key is created and shown once. Your current key keeps working for 24 hours, then stops, so your site needs the new key before then."
                  : "A new key is created and shown once. Your site needs it to show your published content."}
              </DialogDescription>
            </DialogHeader>
            <FormField
              label="Reason"
              htmlFor="rotate-reason"
              hint={
                <>
                  Optional, e.g. “moved to a new host”. Saved in your{" "}
                  <Link to="/dashboard/activity" className="underline underline-offset-2">
                    activity history
                  </Link>
                  .
                </>
              }
            >
              <Input
                id="rotate-reason"
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
            </FormField>
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button loading={isLoading} onClick={() => void submit()}>
                {hasActive ? "Rotate key" : "Create key"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

/** Origins editor for the active key. Saves as one list; empty means "any site". */
const OriginsPanel = ({ k, writable }: { k: TenantKeyMeta; writable: boolean }) => {
  const guardId = useId();
  const [save, { isLoading }] = useUpdateKeyOriginsMutation();
  const [draft, setDraft] = useState<string[]>(k.allowedOrigins);
  const [error, setError] = useState<string>();
  useEffect(() => setDraft(k.allowedOrigins), [k.allowedOrigins]);

  const dirty = draft.join("\n") !== k.allowedOrigins.join("\n");

  // Leaving the page (or closing the tab) with unsaved sites asks first, like every other form.
  useEffect(() => {
    unsavedChanges.set(guardId, dirty);
    return () => unsavedChanges.set(guardId, false);
  }, [guardId, dirty]);

  const onChange = (next: string[]) => {
    const invalid = next.find((v) => !toOrigin(v));
    setError(
      invalid
        ? `“${invalid}” is not a web address. Use the full origin, like https://example.com.`
        : undefined,
    );
    setDraft(next.map((v) => toOrigin(v) ?? v));
  };

  const submit = async () => {
    try {
      await save({ keyId: k.keyId, allowedOrigins: draft }).unwrap();
      toast.success(draft.length ? "Allowed sites saved" : "Key now works from any site");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Panel
      title="Allowed sites"
      description="Browsers may use this key only from these addresses. Leave empty to allow any site."
    >
      <fieldset disabled={!writable} className="grid gap-4">
        <FormField
          label="Site addresses"
          htmlFor="origins"
          error={error}
          hint="Include every address your site is served from, e.g. both https://example.com and https://www.example.com."
        >
          <TagInput
            id="origins"
            value={draft}
            onChange={onChange}
            max={10}
            maxLength={200}
            placeholder="https://your-site.com, then Enter"
            invalid={Boolean(error)}
          />
        </FormField>
        {!k.allowedOrigins.length && !dirty && (
          <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <AlertTriangle
              aria-hidden
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            />
            Any website can use this key right now. Add your site&apos;s address so other sites&apos; visitors
            can&apos;t load your content or send messages through it.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Moving to a new domain? Add the new address before you switch, then remove the old one.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button loading={isLoading} disabled={!dirty || Boolean(error)} onClick={() => void submit()}>
            Save sites
          </Button>
          {dirty && (
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(k.allowedOrigins);
                setError(undefined);
              }}
            >
              Undo changes
            </Button>
          )}
        </div>
      </fieldset>
    </Panel>
  );
};

/** Copyable code block (the snippet a developer pastes into the site). */
const CodeBlock = ({ code, label }: { code: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyToClipboard(code)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  };
  return (
    <div className="relative">
      <pre
        aria-label={label}
        tabIndex={0}
        className="overflow-x-auto rounded-md border bg-muted/50 p-3 pr-12 font-code text-xs leading-relaxed"
      >
        <code>{code}</code>
      </pre>
      <Button
        size="icon"
        variant="ghost"
        className="absolute right-1.5 top-1.5"
        aria-label={copied ? "Copied" : `Copy ${label}`}
        onClick={() => void copy()}
      >
        {copied ? <Check /> : <Copy />}
      </Button>
    </div>
  );
};

/** For the developer who builds the site: where to call, with what, and what comes back. */
const IntegrationPanel = () => {
  const base = publicApiBase();
  const snippet = `const API = "${base}";

export async function getPortfolio(path) {
  const res = await fetch(\`\${API}\${path}\`, {
    headers: { "X-Portfolio-Key": import.meta.env.${ENV_NAME} },
  });
  if (!res.ok) throw new Error(\`Portfolio API: \${res.status}\`);
  const { data } = await res.json();
  return data;
}

// e.g. const projects = await getPortfolio("/portfolio/projects");`;

  return (
    <Panel
      title="Integrate your site"
      description="For whoever builds your site. Every request sends your key in the X-Portfolio-Key header."
    >
      <div className="grid gap-5">
        <DetailList
          items={[
            { label: "API base URL", value: <code className="break-all font-code text-xs">{base}</code> },
            { label: "Header", value: <code className="font-code text-xs">X-Portfolio-Key: pk_…</code> },
            {
              label: "Responses",
              value: (
                <span className="text-sm">
                  JSON as <code className="font-code text-xs">{"{ data }"}</code>; lists also include{" "}
                  <code className="font-code text-xs">meta</code> (page, total).
                </span>
              ),
            },
          ]}
        />
        <TableFrame>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Method</TableHead>
                <TableHead>Path</TableHead>
                <TableHead className="hidden md:table-cell">Returns</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PUBLIC_ENDPOINTS.map(([method, path, what]) => (
                <TableRow key={`${method} ${path}`}>
                  <TableCell>
                    <Badge variant={method === "GET" ? "muted" : "info"}>{method}</Badge>
                  </TableCell>
                  <TableCell>
                    <code className="break-all font-code text-xs">{path}</code>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{what}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableFrame>
        <CodeBlock label="fetch example" code={snippet} />
        <p className="flex gap-2 text-sm text-muted-foreground">
          <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This key is public by design: anyone can read it in your site&apos;s code. It can only read what
            you&apos;ve published and send you messages.{" "}
            <strong className="font-medium">Allowed sites</strong> stop other websites from using it in
            browsers; scripts outside a browser aren&apos;t restricted, so never publish anything private.
          </span>
        </p>
      </div>
    </Panel>
  );
};

/** Client Admin: the publishable key their portfolio site uses, with rotation and origin limits. */
export const SiteConnectionPage = () => {
  const { writable, status } = useWorkspaceAccess();
  const { data: keys, isLoading, error, refetch } = useTenantKeysQuery();
  const [revoke, revokeState] = useRevokeRotatedKeyMutation();
  const [rotating, setRotating] = useState(false);
  const [revoking, setRevoking] = useState<TenantKeyMeta>();
  const [showAllHistory, setShowAllHistory] = useState(false);

  const active = keys?.find((k) => k.status === "active");
  const graceKeys = keys?.filter(stillValid) ?? [];
  const history = keys ?? [];
  const visibleHistory = showAllHistory ? history : history.slice(0, HISTORY_PREVIEW);

  const confirmRevoke = async () => {
    if (!revoking) return;
    try {
      await revoke(revoking.keyId).unwrap();
      toast.success("Previous key revoked");
      setRevoking(undefined);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Site connection"
        description="Your portfolio site reads your published content with a publishable key. It is not a password: it only identifies your workspace."
        actions={
          <Button
            variant={active ? "outline" : "default"}
            disabled={!writable}
            onClick={() => setRotating(true)}
          >
            {active ? <RefreshCw /> : <KeyRound />} {active ? "Rotate key" : "Create key"}
          </Button>
        }
      />

      {!writable && (
        <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
          Your workspace is {status ?? "unavailable"}, so key changes are disabled. Contact the platform team.
        </p>
      )}

      {graceKeys.length > 0 && (
        <p
          role="status"
          className="flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm"
        >
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            A previous key still works until {formatDateTime(graceKeys[0]!.expiresAt)}. Update your site to
            the new key before then, or revoke the old one now in the history below.
          </span>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title="Active key">
          {active ? (
            <div className="grid gap-4">
              <DetailList
                items={[
                  {
                    label: "Key",
                    value: <code className="font-code text-xs">{masked(active.keyId)}</code>,
                  },
                  { label: "Created", value: formatDateTime(active.createdAt) },
                  {
                    label: "Last used by your site",
                    value: active.lastUsedAt ? formatRelative(active.lastUsedAt) : "Not yet",
                  },
                  {
                    label: "Allowed sites",
                    value: active.allowedOrigins.length ? `${active.allowedOrigins.length}` : "Any site",
                  },
                ]}
              />
              <p className="text-xs text-muted-foreground">
                The full key was shown once, when it was created. Lost it? Rotate to get a new one.
              </p>
            </div>
          ) : (
            <PanelEmpty>
              No active key, so your site can&apos;t load your content. Create one to connect it.
            </PanelEmpty>
          )}
        </Panel>

        {active && <OriginsPanel k={active} writable={writable} />}
      </div>

      <Panel title="Connect your site" description="Do this once, and again after each rotation.">
        <ol className="grid list-decimal gap-3 pl-5 text-sm marker:text-muted-foreground">
          <li>
            On your site&apos;s host, set the environment variable{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-code text-xs">{ENV_NAME}</code> to your key.
          </li>
          <li>Rebuild and redeploy with the build cache cleared, so the new value is used.</li>
          <li>
            Open your site. &ldquo;Last used by your site&rdquo; above updates within a few minutes once it
            works.
          </li>
        </ol>
      </Panel>

      <IntegrationPanel />

      <section aria-labelledby="key-history" className="grid gap-3">
        <h2 id="key-history" className="font-semibold">
          Key history
        </h2>
        {!history.length ? (
          <TableFrame>
            <PanelEmpty>No keys yet. Your first key appears here once you create it.</PanelEmpty>
          </TableFrame>
        ) : (
          <TableFrame>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Created</TableHead>
                  <TableHead className="hidden sm:table-cell">Last used</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleHistory.map((k) => (
                  <TableRow key={k.keyId}>
                    <TableCell>
                      <code className="font-code text-xs">{masked(k.keyId)}</code>
                      {stillValid(k) && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Works until {formatDateTime(k.expiresAt)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <KeyStatus k={k} />
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {formatDateTime(k.createdAt)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {k.lastUsedAt ? formatRelative(k.lastUsedAt) : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      {stillValid(k) && writable && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setRevoking(k)}
                        >
                          Revoke now
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableFrame>
        )}
        {history.length > HISTORY_PREVIEW && (
          <Button variant="ghost" size="sm" className="w-fit" onClick={() => setShowAllHistory((v) => !v)}>
            {showAllHistory ? "Show recent keys only" : `Show all ${history.length} keys`}
          </Button>
        )}
      </section>

      <RotateDialog open={rotating} hasActive={Boolean(active)} onClose={() => setRotating(false)} />
      <ConfirmDialog
        open={Boolean(revoking)}
        onOpenChange={(o) => !o && setRevoking(undefined)}
        title="Revoke the previous key now?"
        description="Anything still using it stops loading your content immediately. Make sure your site already uses the new key."
        confirmLabel="Revoke key"
        destructive
        loading={revokeState.isLoading}
        onConfirm={() => void confirmRevoke()}
      />
    </div>
  );
};
