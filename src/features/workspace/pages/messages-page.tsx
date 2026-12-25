import { Mail, MailOpen, Trash2 } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { FilterBar, SearchInput } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useDebounce } from "@/shared/hooks/use-debounce";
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

type Filter = "all" | "unread";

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

export const MessagesPage = () => {
  const { writable } = useWorkspaceAccess();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const q = useDebounce(search);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string>();
  const [deleting, setDeleting] = useState<Message>();

  const { data, isLoading, isFetching, error, refetch } = useMessagesQuery({
    page,
    q,
    ...(filter === "unread" && { isRead: false }),
  });
  const [markRead] = useMarkMessageReadMutation();
  const [remove, removeState] = useDeleteMessageMutation();

  // A new search starts from the first page.
  useEffect(() => setPage(1), [q]);

  // Deleting (or reading, in "Unread") the last item on a page leaves the page empty: step back.
  useEffect(() => {
    if (data && !data.items.length && page > 1) setPage(Math.max(1, data.meta.totalPages));
  }, [data, page]);

  const setRead = async (message: Message, isRead: boolean) => {
    try {
      await markRead({ id: message._id, isRead }).unwrap();
    } catch (err) {
      toast.error(`Couldn't mark the message as ${isRead ? "read" : "unread"}. ${getErrorMessage(err)}`);
    }
  };

  const toggle = (message: Message) => {
    const opening = openId !== message._id;
    setOpenId(opening ? message._id : undefined);
    if (opening && !message.isRead && writable) void setRead(message, true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove(deleting._id).unwrap();
      toast.success("Message deleted");
      setDeleting(undefined);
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
          onValueChange={(v) => {
            setFilter(v as Filter);
            setPage(1);
          }}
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
      ) : !data?.items.length ? (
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
                  setFilter("all");
                }}
              >
                Show all messages
              </Button>
            )
          }
        />
      ) : (
        <TableFrame className="divide-y" fetching={isFetching}>
          {data.items.map((message) => {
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
                  onClick={() => toggle(message)}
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
      <PaginationBar meta={data?.meta} onPageChange={setPage} />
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
