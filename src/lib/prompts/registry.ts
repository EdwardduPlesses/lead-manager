import type { Interaction, Lead, LeadStore } from "@/lib/leads/types";
import { LEAD_STATUS_LABEL, PRIORITY_LABEL } from "@/lib/leads/types";

export type PromptId =
  | "lead.what_next"
  | "lead.first_dm"
  | "lead.follow_up"
  | "lead.reengage"
  | "lead.objection"
  | "lead.summarize"
  | "weekly.build_plan"
  | "weekly.prioritize"
  | "weekly.going_cold"
  | "weekly.daily_schedule"
  | "pipeline.improve"
  | "pipeline.stuck"
  | "pipeline.next_actions";

export type PromptContextLead = {
  kind: "lead";
  lead: Lead;
  interactions: Interaction[];
};

export type PromptContextWeekly = {
  kind: "weekly";
  store: LeadStore;
  todayIso: string;
};

export type PromptContextPipeline = {
  kind: "pipeline";
  store: LeadStore;
  todayIso: string;
};

export type PromptContext = PromptContextLead | PromptContextWeekly | PromptContextPipeline;

const STUB =
  "[Template stub: replace with copy from Operance 47-prompt documentation. Stable PromptId is preserved for the UI.]";

function leadSummary(lead: Lead): string {
  return [
    `Name: ${lead.name}`,
    `Platform: ${lead.platform}`,
    `Handle / link: ${lead.handleOrLink}`,
    `Status: ${LEAD_STATUS_LABEL[lead.status]}`,
    `First contact: ${lead.firstContactDate ?? "—"}`,
    `Last contacted: ${lead.lastContactedDate ?? "—"}`,
    `Next follow-up: ${lead.nextFollowUpDate ?? "—"}`,
    `Priority: ${PRIORITY_LABEL[lead.followUpPriority]}`,
    `Timezone (planning): ${lead.timezone}`,
    `Notes:\n${lead.notes || "—"}`,
  ].join("\n");
}

function timelineBlock(interactions: Interaction[]): string {
  if (!interactions.length) return "No logged interactions yet.";
  return interactions
    .slice(0, 12)
    .map((i) => `- ${i.occurredAt.slice(0, 10)} [${i.type}] ${i.summary}`)
    .join("\n");
}

function rosterBlock(leads: Lead[]): string {
  if (!leads.length) return "No leads in the list.";
  return leads
    .map(
      (l) =>
        `- ${l.name} | ${LEAD_STATUS_LABEL[l.status]} | next: ${l.nextFollowUpDate ?? "—"} | pri: ${PRIORITY_LABEL[l.followUpPriority]}`,
    )
    .join("\n");
}

export function buildPrompt(id: PromptId, ctx: PromptContext): string {
  if (ctx.kind === "lead") {
    const { lead, interactions } = ctx;
    const base = `You are helping a solopreneur with outreach.\n\n--- Lead context ---\n${leadSummary(lead)}\n\n--- Recent interactions ---\n${timelineBlock(interactions)}\n\n--- Task ---\n`;
    switch (id) {
      case "lead.what_next":
        return `${base}What should I say or do next with this lead? Suggest one concrete next step and a short message angle.\n\n${STUB}`;
      case "lead.first_dm":
        return `${base}Draft a concise first DM for this channel and context. Sound human, not salesy.\n\n${STUB}`;
      case "lead.follow_up":
        return `${base}Draft a polite follow-up after no reply. Reference timing without guilt-tripping.\n\n${STUB}`;
      case "lead.reengage":
        return `${base}This lead has gone quiet. Propose a re-engagement message that references prior context.\n\n${STUB}`;
      case "lead.objection":
        return `${base}Help me handle likely objections for this lead (price, timing, fit). Give scripts and tone guidance.\n\n${STUB}`;
      case "lead.summarize":
        return `${base}Summarize this lead in 5 bullets for my notes: who they are, where we are, risks, opportunity, next step.\n\n${STUB}`;
      default:
        return `${base}\n${STUB}`;
    }
  }

  if (ctx.kind === "weekly") {
    const { store, todayIso } = ctx;
    const roster = rosterBlock(store.leads);
    const header = `Today (local calendar): ${todayIso}\n\n--- Pipeline roster ---\n${roster}\n\n`;
    switch (id) {
      case "weekly.build_plan":
        return `${header}Build my follow-up plan for this week. Group by day. Note who is overdue.\n\nOptionally end with CSV rows: lead_name, action_type, suggested_date, priority, message_angle, notes\n\n${STUB}`;
      case "weekly.prioritize":
        return `${header}Prioritize my leads for the next 7 days. Explain top 5 and what to deprioritize.\n\n${STUB}`;
      case "weekly.going_cold":
        return `${header}Which leads are going cold? Define "cold" and list candidates with revival angles.\n\n${STUB}`;
      case "weekly.daily_schedule":
        return `${header}Create a realistic daily outreach schedule for Mon–Fri with time blocks and batching tips.\n\n${STUB}`;
      default:
        return `${header}\n${STUB}`;
    }
  }

  const { store, todayIso } = ctx;
  const roster = rosterBlock(store.leads);
  const header = `Today (local calendar): ${todayIso}\n\n${roster}\n\n`;
  switch (id) {
    case "pipeline.improve":
      return `${header}Review my pipeline health. Where are bottlenecks and what process change would help?\n\n${STUB}`;
    case "pipeline.stuck":
      return `${header}Find stuck leads (e.g. long time in follow-up negotiation, or overdue next steps). List them with hypotheses.\n\n${STUB}`;
    case "pipeline.next_actions":
      return `${header}Suggest next best actions across the pipeline (not just one lead). Sequence for impact.\n\n${STUB}`;
    default:
      return `${header}\n${STUB}`;
  }
}

export const PROMPT_LABEL: Record<PromptId, string> = {
  "lead.what_next": "What should I say next?",
  "lead.first_dm": "Write a first DM",
  "lead.follow_up": "Write a follow-up",
  "lead.reengage": "Re-engage this lead",
  "lead.objection": "Handle objection",
  "lead.summarize": "Summarize lead context",
  "weekly.build_plan": "Build my follow-up plan for this week",
  "weekly.prioritize": "Prioritize my leads",
  "weekly.going_cold": "Which leads are going cold?",
  "weekly.daily_schedule": "Create a daily outreach schedule",
  "pipeline.improve": "Improve my pipeline",
  "pipeline.stuck": "Find stuck leads",
  "pipeline.next_actions": "Suggest next best actions",
};
