export type LeadStatus =
  | "lead_found"
  | "qualified"
  | "contacted"
  | "replied"
  | "interested"
  | "offer_sent"
  | "negotiating"
  | "deal_accepted"
  | "in_production"
  | "launched"
  | "scaling";

export type FollowUpPriority = "low" | "medium" | "high";

export type InteractionType = "dm" | "call" | "comment" | "email" | "other" | "system";

export type ProductType = "PDF" | "Notion" | "Prompt Pack";

export type ProductStatus = "Idea" | "Blueprint" | "Draft" | "Review" | "Final" | "Launch";

export type JsonRecord = Record<string, unknown>;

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
  statusTimestamps: Partial<Record<LeadStatus, string>>;
  statusNotes: Partial<Record<LeadStatus, string>>;
  nextActionSuggestion: string | null;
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

export interface ProductRevision {
  id: string;
  status: ProductStatus;
  note: string;
  createdAt: string;
}

export interface Product {
  id: string;
  creatorId: string;
  name: string;
  type: ProductType;
  audience: string;
  corePromise: string;
  transformation: string;
  pricing: string;
  status: ProductStatus;
  blueprintJson: JsonRecord;
  contentJson: JsonRecord;
  assetsJson: JsonRecord;
  statusTimestamps: Partial<Record<ProductStatus, string>>;
  statusNotes: Partial<Record<ProductStatus, string>>;
  revisionHistory: ProductRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductRevenue {
  id: string;
  productId: string;
  creatorName: string;
  price: number;
  unitsSold: number;
  revenue: number;
  yourCut: number;
  date: string;
}

export interface LeadStore {
  leads: Lead[];
  interactions: Interaction[];
  plannedActions: PlannedAction[];
  products: Product[];
  productRevenue: ProductRevenue[];
}

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  lead_found: "Lead Found",
  qualified: "Qualified",
  contacted: "Contacted",
  replied: "Replied",
  interested: "Interested",
  offer_sent: "Offer Sent",
  negotiating: "Negotiating",
  deal_accepted: "Deal Accepted",
  in_production: "In Production",
  launched: "Launched",
  scaling: "Scaling",
};

export const PRIORITY_LABEL: Record<FollowUpPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const STATUSES_IN_PIPELINE: LeadStatus[] = [
  "lead_found",
  "qualified",
  "contacted",
  "replied",
  "interested",
  "offer_sent",
  "negotiating",
  "deal_accepted",
  "in_production",
  "launched",
  "scaling",
];

export const PRODUCT_STATUS_FLOW: ProductStatus[] = [
  "Idea",
  "Blueprint",
  "Draft",
  "Review",
  "Final",
  "Launch",
];

export const PRODUCT_TYPES: ProductType[] = ["PDF", "Notion", "Prompt Pack"];

export function normalizeLeadStatus(status: string): LeadStatus {
  const legacy: Record<string, LeadStatus> = {
    new: "lead_found",
    follow_up: "replied",
    won: "deal_accepted",
    lost: "lead_found",
  };
  const next = legacy[status] ?? status;
  return STATUSES_IN_PIPELINE.includes(next as LeadStatus) ? (next as LeadStatus) : "lead_found";
}
