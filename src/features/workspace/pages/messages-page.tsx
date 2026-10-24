import { Mail, MailOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { PageHeader } from "@/shared/components/page-header";
import { PaginationBar } from "@/shared/components/pagination-bar";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { type Message, useDeleteMessageMutation, useMarkMessageReadMutation, useMessagesQuery } from "../api";

type Filter = "all" | "unread";

export const MessagesPage = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string>();
  const [deleting, setDeleting] = useState<Message>();

  const { data, isLoading, error, refetch } = useMessagesQuery({
    page,
    ...(filter === "unread" && { isRead: false }),
  });
  const [markRead] = useMarkMessageReadMutation();
  const [remove, removeState] = useDeleteMessageMutation();

  const toggle = (message: Message) => {
    const opening = openId !== message._id;
    setOpenId(opening ? message._id : undefined);
    if (opening && !message.isRead) void markRead({ id: message._id, isRead: true });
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

  return (
    <div className="grid gap-6">
      <PageHeader title="Messages" description="What visitors sent through your contact form." />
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

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title={filter === "unread" ? "No unread messages" : "No messages yet"}
          description="Messages from your portfolio's contact form appear here."
        />
      ) : (
        <Card className="divide-y">
          {data.items.map((message) => {
            const open = openId === message._id;
            return (
              <div key={message._id} className={cn("p-4", !message.isRead && "bg-primary/5")}>
                <button
                  type="button"
                  onClick={() => toggle(message)}
                  className="flex w-full items-start gap-3 text-left"
                  aria-expanded={open}
                >
                  {message.isRead ? (
                    <MailOpen className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={cn("truncate", !message.isRead && "font-semibold")}>{message.subject}</p>
                      {!message.isRead && <Badge variant="info">New</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">
                      {message.senderName}
                      {!open && ` · ${message.message}`}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelative(message.createdAt)}
                  </span>
                </button>
                {open && (
                  <div className="mt-4 space-y-4 pl-7">
                    <p className="whitespace-pre-line text-sm">{message.message}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatDateTime(message.createdAt)}</span>
                      {message.senderEmail && (
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={`mailto:${message.senderEmail}?subject=Re: ${encodeURIComponent(message.subject)}`}
                          >
                            Reply to {message.senderEmail}
                          </a>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void markRead({ id: message._id, isRead: false })}
                      >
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
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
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
