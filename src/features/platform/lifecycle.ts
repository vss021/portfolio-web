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
  /** Tailwind classes for the board column accent. */
  accent: string;
}

export const STAGES: Record<LeadStage, StageMeta> = {
  new_request: {
    label: "New request",
    description: "Submitted the booking form",
    badge: "info",
    accent: "bg-sky-500",
  },
  contacted: { label: "Contacted", description: "We reached out", badge: "violet", accent: "bg-violet-500" },
  demo: { label: "Demo", description: "Demo scheduled or done", badge: "warning", accent: "bg-amber-500" },
  approved: {
    label: "Approved",
    description: "Ready to provision",
    badge: "success",
    accent: "bg-emerald-500",
  },
  completed: { label: "Completed", description: "Workspace live", badge: "default", accent: "bg-primary" },
  on_hold: { label: "On hold", description: "Paused by either side", badge: "muted", accent: "bg-slate-400" },
  no_response: {
    label: "No response",
    description: "Waiting to hear back",
    badge: "muted",
    accent: "bg-slate-500",
  },
  rejected: { label: "Rejected", description: "Not a fit", badge: "destructive", accent: "bg-red-500" },
  cancelled: { label: "Cancelled", description: "Withdrawn", badge: "outline", accent: "bg-zinc-500" },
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
 * "Completed" is last and reachable only by provisioning an approved lead.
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
 * Stages a lead can move to right now. `completed` is included for approved
 * leads because provisioning completes them (handled by a dedicated dialog).
 */
export const allowedTargets = (lead: {
  stage: LeadStage;
  stageBeforePause?: LeadStage | undefined;
}): LeadStage[] => {
  const targets = [...TRANSITIONS[lead.stage]];
  if (PAUSED.includes(lead.stage) && lead.stageBeforePause) targets.unshift(lead.stageBeforePause);
  if (lead.stage === "approved") targets.unshift("completed");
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
