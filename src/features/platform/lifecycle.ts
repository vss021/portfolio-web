import type { BadgeVariant } from "@/shared/ui/badge";

/**
 * Mirrors backend/src/modules/leads/lead.policy.ts. Used to show only valid
 * moves and to collect the data each stage requires; the API re-validates.
 */
export type LeadStage =
  | "new_request"
  | "contacted"
  | "demo"
  | "approved"
  | "completed"
  | "on_hold"
  | "no_response"
  | "rejected"
  | "cancelled";

export type DemoStatus = "scheduled" | "completed" | "no_show" | "cancelled";

export interface StageMeta {
  label: string;
  description: string;
  badge: BadgeVariant;
  /** Board column accent: the same status token as the badge (see design guidelines §7.7). */
  accent: string;
}

export const STAGES: Record<LeadStage, StageMeta> = {
  new_request: {
    label: "New request",
    description: "Submitted the booking form",
    badge: "info",
    accent: "bg-info",
  },
  contacted: { label: "Contacted", description: "We reached out", badge: "progress", accent: "bg-progress" },
  demo: { label: "Demo", description: "Demo scheduled or done", badge: "warning", accent: "bg-warning" },
  approved: {
    label: "Approved",
    description: "Waiting for the client to accept",
    // Approval isn't the outcome (acceptance is), so it reads "in motion", not green.
    badge: "progress",
    accent: "bg-progress",
  },
  completed: {
    label: "Completed",
    description: "Client accepted; workspace created",
    badge: "success",
    accent: "bg-success",
  },
  on_hold: {
    label: "On hold",
    description: "Paused by either side",
    badge: "muted",
    accent: "bg-muted-foreground/60",
  },
  no_response: {
    label: "No response",
    description: "Waiting to hear back",
    badge: "muted",
    accent: "bg-muted-foreground",
  },
  rejected: { label: "Rejected", description: "Not a fit", badge: "danger", accent: "bg-danger" },
  cancelled: { label: "Cancelled", description: "Withdrawn", badge: "outline", accent: "bg-border" },
};

/** Every stage, in lifecycle order (table filters, menus). */
export const STAGE_ORDER: LeadStage[] = [
  "new_request",
  "contacted",
  "demo",
  "approved",
  "completed",
  "on_hold",
  "no_response",
  "rejected",
  "cancelled",
];

/**
 * Kanban columns: the onboarding pipeline only. Paused and closed leads
 * (on hold, no response, rejected, cancelled) live in the table view.
 * "Completed" is last and filled only by the client accepting their invitation.
 */
export const BOARD_STAGES: LeadStage[] = ["new_request", "contacted", "demo", "approved", "completed"];

const EXITS: LeadStage[] = ["on_hold", "no_response", "rejected", "cancelled"];
export const PAUSED: LeadStage[] = ["on_hold", "no_response"];

const TRANSITIONS: Record<LeadStage, LeadStage[]> = {
  new_request: ["contacted", ...EXITS],
  contacted: ["demo", ...EXITS],
  demo: ["approved", ...EXITS],
  approved: ["on_hold", "cancelled"],
  on_hold: ["rejected", "cancelled"],
  no_response: ["rejected", "cancelled"],
  completed: [],
  rejected: [],
  cancelled: [],
};

/**
 * Stages a lead can move to right now. Never `completed`: a lead completes
 * only when the client accepts the invitation emailed on approval.
 */
export const allowedTargets = (lead: {
  stage: LeadStage;
  stageBeforePause?: LeadStage | undefined;
}): LeadStage[] => {
  const targets = [...TRANSITIONS[lead.stage]];
  if (PAUSED.includes(lead.stage) && lead.stageBeforePause) targets.unshift(lead.stageBeforePause);
  return targets;
};

export const isResume = (
  lead: { stage: LeadStage; stageBeforePause?: LeadStage | undefined },
  to: LeadStage,
) => PAUSED.includes(lead.stage) && lead.stageBeforePause === to;

/** What the stage dialog must collect before moving to `to`. */
export const requirementsFor = (to: LeadStage) => ({
  reason: EXITS.includes(to),
  contactNote: to === "contacted",
  demoSchedule: to === "demo",
  demoCompleted: to === "approved",
});

export const DEMO_STATUS_LABEL: Record<DemoStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  no_show: "No-show",
  cancelled: "Cancelled",
};

/** Narrows an untrusted string (URL param) to a stage; anything else is "no filter". */
export const parseStage = (value: string | null | undefined): LeadStage | undefined =>
  value && (STAGE_ORDER as string[]).includes(value) ? (value as LeadStage) : undefined;
