export type LeadStatus = "new" | "contacted" | "follow_up" | "negotiating" | "won" | "lost";

export type FollowUpPriority = "low" | "medium" | "high";

export type InteractionType = "dm" | "call" | "comment" | "email" | "other" | "system";

export interface Lead {
  id: string;
  name: string;
  platform: string;
  handleOrLink: string;
  notes: string;
  status: LeadStatus;
  firstContactDate: string | null;
  lastContactedDate: string | null;
  nextFollowUpDate: string | null;
  followUpPriority: FollowUpPriority;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface Interaction {
  id: string;
  leadId: string;
  occurredAt: string;
  type: InteractionType;
  summary: string;
}

export interface PlannedAction {
  id: string;
  leadId: string;
  actionType: string;
  suggestedDate: string | null;
  priority: string | null;
  messageAngle: string | null;
  notes: string | null;
  source: "ai_import" | "manual";
  createdAt: string;
}

export interface LeadStore {
  leads: Lead[];
  interactions: Interaction[];
  plannedActions: PlannedAction[];
}

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  follow_up: "Follow-up",
  negotiating: "Negotiating",
  won: "Won",
  lost: "Lost",
};

export const PRIORITY_LABEL: Record<FollowUpPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const STATUSES_IN_PIPELINE: LeadStatus[] = [
  "new",
  "contacted",
  "follow_up",
  "negotiating",
  "won",
  "lost",
];
