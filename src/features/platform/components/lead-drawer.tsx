import { CalendarClock, ChevronDown, History, StickyNote } from "lucide-react";
import { type ReactNode, useState } from "react";

import { DetailPanel } from "@/shared/components/detail-panel";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { formatDateTime, formatRelative } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { type Lead, useLeadQuery } from "../api";
import { allowedTargets, DEMO_STATUS_LABEL, isResume, type LeadStage, PAUSED, STAGES } from "../lifecycle";
import { StageBadge } from "./badges";
import { type DemoAction, DemoDialog } from "./demo-dialog";
import { InvitationStatus } from "./invitation-status";
import { ActivityTab, NotesTab } from "./lead-timeline";

interface LeadDrawerProps {
  leadId: string | undefined;
  onClose: () => void;
  onMove: (lead: Lead, to: LeadStage) => void;
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[120px_1fr] gap-2 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className="min-w-0 break-words">{children ?? "—"}</span>
  </div>
);

const Count = ({ n }: { n: number }) => (
  <span className="ml-1 rounded-full bg-muted px-1.5 text-xs font-semibold tabular-nums text-muted-foreground">
    {n}
  </span>
);

/** Lead details (right-side panel, back arrow): request, demo, actions, notes and full activity history. */
export const LeadDrawer = ({ leadId, onClose, onMove }: LeadDrawerProps) => {
  const query = useLeadQuery(leadId ?? "", { skip: !leadId });
  const { error, refetch } = query;
  // `data` still holds the previously opened lead while the next one loads, and the actions here
  // must never target the wrong lead. It is only used while the panel slides shut.
  const lead = leadId ? query.currentData : query.data;
  const targets = lead ? allowedTargets(lead) : [];
  const [demoAction, setDemoAction] = useState<DemoAction>();
  // The demo can be managed while the lead is in Demo (before approval).
  const canManageDemo = lead?.stage === "demo";
  // A reason belongs to the stage it was given for: a paused or closed lead.
  const showReason =
    lead?.closedReason &&
    (PAUSED.includes(lead.stage) || lead.stage === "rejected" || lead.stage === "cancelled");

  return (
    <DetailPanel
      open={Boolean(leadId)}
      onBack={onClose}
      backLabel="Back to onboarding"
      title={lead?.name ?? "Lead details"}
      description={lead && [lead.portfolioName, lead.profession].filter(Boolean).join(" · ")}
    >
      {!lead ? (
        error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <LoadingState />
        )
      ) : (
        <div className="grid gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <StageBadge stage={lead.stage} />
            {lead.flags.includes("possible_duplicate") && <Badge variant="outline">Possible duplicate</Badge>}
          </div>

          {lead.stage === "approved" && <InvitationStatus lead={lead} />}

          {targets.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {targets.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant={lead.stage === "approved" ? "outline" : "default"}>
                      Move to <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>Allowed next stages</DropdownMenuLabel>
                    {targets.map((to) => (
                      <DropdownMenuItem key={to} onSelect={() => onMove(lead, to)}>
                        {isResume(lead, to) ? `Resume → ${STAGES[to].label}` : STAGES[to].label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )}

          <section className="grid gap-2">
            <h3 className="text-sm font-semibold">Request</h3>
            <Detail label="Email">{lead.email}</Detail>
            <Detail label="Phone">{lead.phone}</Detail>
            <Detail label="Preferred demo">
              {lead.preferredDemoAt
                ? `${formatDateTime(lead.preferredDemoAt)} (${lead.timezone ?? "?"})`
                : undefined}
            </Detail>
            <Detail label="Message">
              {lead.message && <span className="whitespace-pre-line">{lead.message}</span>}
            </Detail>
            <Detail label="Requested">{formatDateTime(lead.createdAt)}</Detail>
            <Detail label="Consent">v{lead.consentVersion}</Detail>
          </section>

          {(lead.demo?.scheduledAt ?? lead.demo?.status) && (
            <section className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Demo</h3>
                {canManageDemo && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <CalendarClock /> Manage demo <ChevronDown />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setDemoAction("schedule")}>
                        Reschedule or change link
                      </DropdownMenuItem>
                      {lead.demo?.status !== "completed" && (
                        <DropdownMenuItem onSelect={() => setDemoAction("completed")}>
                          Mark completed
                        </DropdownMenuItem>
                      )}
                      {lead.demo?.status !== "no_show" && (
                        <DropdownMenuItem onSelect={() => setDemoAction("no_show")}>
                          Mark no-show
                        </DropdownMenuItem>
                      )}
                      {lead.demo?.status !== "cancelled" && (
                        <DropdownMenuItem onSelect={() => setDemoAction("cancelled")}>
                          Cancel demo
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              <Detail label="Status">{lead.demo?.status && DEMO_STATUS_LABEL[lead.demo.status]}</Detail>
              <Detail label="When">{lead.demo?.scheduledAt && formatDateTime(lead.demo.scheduledAt)}</Detail>
              <Detail label="Meeting">
                {lead.demo?.meetingUrl && (
                  <a href={lead.demo.meetingUrl} target="_blank" rel="noreferrer" className="underline">
                    Join link
                  </a>
                )}
              </Detail>
              <Detail label="Outcome">{lead.demo?.outcome}</Detail>
            </section>
          )}

          {showReason && (
            <section className="rounded-md border bg-muted/40 p-3 text-sm">
              <span className="font-medium">Reason: </span>
              {lead.closedReason}
            </section>
          )}

          {lead.tenantId && (
            <section className="rounded-md border border-success/40 bg-success-subtle p-3 text-sm">
              The client accepted the invitation{" "}
              {formatRelative(lead.invitation?.acceptedAt ?? lead.provisionedAt)} and their workspace was
              created. Manage it on the Tenants page.
            </section>
          )}

          <Tabs defaultValue="activity" className="grid gap-4">
            <TabsList className="grid w-full grid-cols-2 sm:w-80">
              <TabsTrigger value="activity">
                <History /> Activity
                <Count n={lead.activities?.length ?? 0} />
              </TabsTrigger>
              <TabsTrigger value="notes">
                <StickyNote /> Notes
                <Count n={lead.notes?.length ?? 0} />
              </TabsTrigger>
            </TabsList>
            {/* Both stay mounted so switching tabs never drops text being written. */}
            <TabsContent value="activity" forceMount className="mt-0 data-[state=inactive]:hidden">
              <ActivityTab lead={lead} />
            </TabsContent>
            <TabsContent value="notes" forceMount className="mt-0 data-[state=inactive]:hidden">
              <NotesTab lead={lead} />
            </TabsContent>
          </Tabs>
        </div>
      )}
      {lead && demoAction && (
        <DemoDialog
          key={`${lead._id}-${demoAction}`}
          lead={lead}
          action={demoAction}
          onClose={() => setDemoAction(undefined)}
        />
      )}
    </DetailPanel>
  );
};
