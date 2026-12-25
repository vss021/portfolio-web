import { Mail, MailOpen, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { FilterBar, SearchInput } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useListParams } from "@/shared/hooks/use-list-params";
import { formatDateTime, formatRelative, plural } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import {
  type Message,
  useDeleteMessageMutation,
  useMarkMessageReadMutation,
  useMessagesQuery,
  useUpdateTenantSettingsMutation,
  useWorkspaceTenantQuery,
} from "../api";
import { ReadOnlyNote } from "../components/workspace-access";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

const SORTS = ["-createdAt"] as const;

/** Turns the public contact form on or off (the site hides the form when off). */
const ContactFormToggle = ({ writable }: { writable: boolean }) => {
  const id = useId();
  const { data: tenant, isLoading } = useWorkspaceTenantQuery();
  const [save, { isLoading: saving }] = useUpdateTenantSettingsMutation();
  const enabled = tenant?.settings?.contactFormEnabled !== false;

  const toggle = async (next: boolean) => {
    try {
      await save({ contactFormEnabled: next }).unwrap();
      toast.success(next ? "Your site accepts messages again" : "Contact form turned off on your site");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-md border px-3 py-2">
      <Switch
        id={id}
        checked={enabled}
        disabled={!writable || isLoading || saving}
        onCheckedChange={(next) => void toggle(next)}
      />
      <Label htmlFor={id} className="text-sm font-normal">
        Accept messages from your site
      </Label>
    </div>
  );
};

/**
 * The messages to list. Opening one marks it read, which drops it from
 * "Unread" on the next load; it stays in its place here until it is closed.
 */
const useVisibleMessages = (
  loaded: Message[] | undefined,
  /** False while `loaded` still belongs to the previous filter, search or page. */
  current: boolean,
  openId: string | undefined,
  view: string,
) => {
  const [held, setHeld] = useState<{ message: Message; index: number; view: string }>();
  const index = loaded?.findIndex((m) => m._id === openId) ?? -1;
  const message = loaded?.[index];

  useEffect(() => {
    if (message && current) setHeld({ message, index, view });
  }, [message, current, index, view]);

  return useMemo(() => {
    if (!loaded || message || !held || held.message._id !== openId || held.view !== view)
      return { items: loaded ?? [], holding: false };
    return {
      items: [...loaded.slice(0, held.index), { ...held.message, isRead: true }, ...loaded.slice(held.index)],
      holding: true,
    };
  }, [loaded, message, held, openId, view]);
};

/** Filter, search, page and the open message live in the URL (the overview links to a message). */
export const MessagesPage = () => {
  const { writable } = useWorkspaceAccess();
  const { params, update, search, setSearch, q, page } = useListParams({ sorts: SORTS });
  const filter = params.get("filter") === "unread" ? "unread" : "all";
  const openId = params.get("message") ?? undefined;
  const setPage = (p: number) => update({ page: p > 1 ? String(p) : undefined, message: undefined });
  const [deleting, setDeleting] = useState<Message>();

  const { data, currentData, isLoading, isFetching, error, refetch } = useMessagesQuery({
    page,
    q,
    ...(filter === "unread" && { isRead: false }),
  });
  const [markRead] = useMarkMessageReadMutation();
  const [remove, removeState] = useDeleteMessageMutation();

  const { items, holding } = useVisibleMessages(
    data?.items,
    Boolean(currentData),
    openId,
    `${filter}|${q}|${page}`,
  );

  const setRead = async (message: Message, isRead: boolean) => {
    try {
      await markRead({ id: message._id, isRead }).unwrap();
    } catch (err) {
      toast.error(`Couldn't mark the message as ${isRead ? "read" : "unread"}. ${getErrorMessage(err)}`);
    }
  };

  // Opening a message (by click or by link) reads it, once: "Mark unread" must stick while it is open.
  const readOnce = useRef<string>();
  const openMessage = items.find((m) => m._id === openId);
  useEffect(() => {
    if (!openId) readOnce.current = undefined;
    if (!openMessage || !writable || readOnce.current === openId) return;
    readOnce.current = openId;
    if (!openMessage.isRead) void setRead(openMessage, true);
  });

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting._id).unwrap();
      toast.success("Message deleted");
      setDeleting(undefined);
      if (deleting._id === openId) update({ message: undefined });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const filtered = Boolean(q) || filter === "unread";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Messages"
        description="What visitors sent through your contact form."
        actions={<ContactFormToggle writable={writable} />}
      />
      <ReadOnlyNote />
      <FilterBar count={data && plural(data.meta.total, filter === "unread" ? "unread message" : "message")}>
        <Tabs
          value={filter}
          onValueChange={(v) =>
            update({ filter: v === "unread" ? v : undefined, page: undefined, message: undefined })
          }
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread</TabsTrigger>
          </TabsList>
        </Tabs>
        <SearchInput
          value={search}
          onChange={setSearch}
          label="Search messages"
          placeholder="Search sender or subject…"
        />
      </FilterBar>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !items.length ? (
        <EmptyState
          title={q ? "No matching messages" : filter === "unread" ? "No unread messages" : "No messages yet"}
          description={
            q
              ? "Try another word, or clear the search."
              : filter === "unread"
                ? "You've read everything. Switch to All to see past messages."
                : "Messages from your portfolio's contact form appear here."
          }
          action={
            filtered && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  update({ q: undefined, filter: undefined, page: undefined, message: undefined });
                }}
              >
                Show all messages
              </Button>
            )
          }
        />
      ) : (
        <TableFrame className="divide-y" fetching={isFetching}>
          {items.map((message) => {
            const open = openId === message._id;
            return (
              <div
                key={message._id}
                className={cn(
                  "relative",
                  !message.isRead &&
                    "before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
                )}
              >
                <button
                  type="button"
                  onClick={() => update({ message: open ? undefined : message._id })}
                  className="flex w-full items-start gap-3 px-[var(--card-pad)] py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  aria-expanded={open}
                >
                  {message.isRead ? (
                    <MailOpen aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={cn("truncate", message.isRead ? "font-medium" : "font-semibold")}>
                        {message.subject}
                      </p>
                      {!message.isRead && <Badge variant="info">New</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {message.senderName}
                      {!open && ` · ${message.message}`}
                    </p>
                  </div>
                  <span className="shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
                    {formatRelative(message.createdAt)}
                  </span>
                </button>
                {open && (
                  <div className="space-y-4 px-[var(--card-pad)] pb-4 pl-[calc(var(--card-pad)+1.75rem)]">
                    <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed">
                      {message.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatDateTime(message.createdAt)}</span>
                      {message.senderEmail ? (
                        <Button asChild size="sm">
                          <a
                            href={`mailto:${message.senderEmail}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                          >
                            Reply to {message.senderEmail}
                          </a>
                        </Button>
                      ) : (
                        <span>No email given, so there&apos;s no way to reply.</span>
                      )}
                      {writable && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => void setRead(message, false)}>
                            Mark unread
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive"
                            onClick={() => setDeleting(message)}
                          >
                            <Trash2 /> Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </TableFrame>
      )}
      {/* The bar steps back from a page that ran out; not while its last message is still being read. */}
      {!(holding && data && data.meta.page > data.meta.totalPages) && (
        <PaginationBar meta={data?.meta} onPageChange={setPage} />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(undefined)}
        title="Delete this message?"
        description={
          deleting ? `"${deleting.subject}" from ${deleting.senderName} will be removed permanently.` : ""
        }
        confirmLabel="Delete"
        destructive
        loading={removeState.isLoading}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
};
